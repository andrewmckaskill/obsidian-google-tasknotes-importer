import fs from "fs/promises";
import path from "path";
import yaml from "js-yaml";
import { ITaskSink } from "../helper/types";

export class FileSystemSink implements ITaskSink {
	constructor(private readonly baseDir: string) {}

	async saveTask(note: Record<string, unknown>, context?: any): Promise<void> {
		// Use the title as the filename, cleaned up.
		const title = note.title as string;
		if (!title) {
			throw new Error("Task note must have a title");
		}

		// Sanitize filename
		const filename = `${title.replace(/[/\\?%*:|"<>]/g, '-')}.md`;
		const filePath = path.join(this.baseDir, filename);

		// Construct the content.
		// We'll put all properties in the YAML frontmatter.
		// We remove 'title' from properties if it's already the filename,
		// or keep it if we want it in the frontmatter.

		const frontmatter = { ...note };
		// Remove internal/metadata fields that don't belong in frontmatter if necessary.
		// In this case, we just include everything provided.

		const content = `---\n${yaml.dump(frontmatter, { noRefs: true })}---\n`;

		try {
			await fs.writeFile(filePath, content, "utf8");
			console.log(`Saved task: ${filename}`);
		} catch (error) {
			console.error(`Failed to save task ${filename}:`, error);
			throw error;
		}
	}
}
