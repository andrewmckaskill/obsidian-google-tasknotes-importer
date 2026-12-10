export function createNotice(
	showNotice: boolean,
	text: string,
	isUserAction = true
) {
	if (showNotice && isUserAction) {
		// This is a placeholder for the Obsidian plugin's Notice.
		// In the CLI, we'll just log to console.
		console.log(text);
	}
}
