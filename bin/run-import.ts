import * as dotenv from "dotenv";
import { importTasks } from "../src/helper/ImportTasks";
import { FileSystemSink } from "../src/helper/FileSystemSink";
import { getAllTaskLists } from "../src/googleApi/ListAllTasks";
import { refreshAccessToken } from "../src/googleApi/AuthCore";
import type { GoogleTasksSettings } from "../src/helper/types";

dotenv.config();

async function main() {
	console.log("Starting Google Tasks import via CLI...");

	const settings: GoogleTasksSettings = {
		googleClientId: process.env.GOOGLE_CLIENT_ID || "",
		googleClientSecret: process.env.GOOGLE_CLIENT_SECRET || "",
		importTaskList: process.env.GOOGLE_IMPORT_TASK_LIST_ID || "",
		completeOnImport: process.env.COMPLETE_ON_IMPORT === "true",
		autoImport: false, // Not used in CLI
		autoImportInterval: 0,
		showNotice: false,
		linksProperty: process.env.LINKS_PROPERTY || "links",
		googleTaskIdProperty: process.env.GOOGLE_TASK_ID_PROPERTY || "google-task-id",
	};
	const refreshToken = process.env.GOOGLE_REFRESH_TOKEN || "";
	const baseDir = process.env.IMPORT_DIR || ".";

	if (baseDir == ".") {
		console.warn("Import directory is set to the default of '.' - Change it using IMPORT_DIR environment variable.")
	}

	if (!refreshToken || !settings.googleClientId || !settings.googleClientSecret || !settings.importTaskList) {
		console.error("Missing required environment variables. Please check GOOGLE_REFRESH_TOKEN, GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, and GOOGLE_IMPORT_TASK_LIST_ID.");
		process.exit(1);
	}

	const getAuthToken = async (): Promise<string | undefined> => {
		const result = await refreshAccessToken(
			refreshToken,
			settings.googleClientId,
			settings.googleClientSecret
		);
		if (!result) {
			console.error("Failed to refresh access token.");
			return undefined;
		}
		return result.accessToken;
	};

	const sink = new FileSystemSink(baseDir);

	try {
		const taskListIds = (await getAllTaskLists(getAuthToken)).map(l => l.id);
		await importTasks(
			settings,
			sink,
			getAuthToken,
			taskListIds,
			false
		);
		console.log("Import completed successfully.");
	} catch (error) {
		console.error("Import failed:", error);
		process.exit(1);
	}
}

main();
