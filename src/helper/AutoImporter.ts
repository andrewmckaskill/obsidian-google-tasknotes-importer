import GoogleTasks from "../GoogleTasksPlugin";
import { importTasks } from "./ImportTasks";
import { settingsAreCompleteAndLoggedIn } from "../view/GoogleTasksSettingTab";
import { PLUGIN_ID } from "./types";
import { getAllTaskLists } from "../googleApi/ListAllTasks";

export class AutoImporter {
	plugin: GoogleTasks;
	intervalId?: number;

	constructor(plugin: GoogleTasks) {
		this.plugin = plugin;
	}

	start() {
		console.log(`${PLUGIN_ID}: checking auto-import`)
		if (!this.plugin.settings.autoImport ||
			this.plugin.settings.autoImportInterval == 0 ||
			this.intervalId
		)
			return

		console.log(`${PLUGIN_ID}: starting auto-import`)
		this.intervalId = window.setInterval(
			() => {
				this.runImport()
			},
			this.plugin.settings.autoImportInterval * 1000)
	}

	stop() {
		console.log(`${PLUGIN_ID}: stopping auto-import`)
		if (this.intervalId) {
			window.clearInterval(this.intervalId)
			this.intervalId = undefined
		}
	}

	refresh() {
		this.stop()
		this.start()
	}

	async runImport() {
		console.log(`${PLUGIN_ID}: auto-import running`)
		if (!settingsAreCompleteAndLoggedIn(this.plugin, true)) {
			console.log(`${PLUGIN_ID}: auto-import cannot run`)
			return;
		}

		const taskListIds = (await getAllTaskLists(this.plugin.getAuthTokenWrapper())).map(l => l.id);
		await importTasks(
			this.plugin.settings,
			this.getTaskNotesSink(),
			this.plugin.getAuthTokenWrapper,
			taskListIds,
			this.plugin.settings.showNotice
		);
	}

	private getTaskNotesSink() {
		return {
			saveTask: async (note, context) => {
				await this.plugin.taskNotes.createTask(note, context);
			}
		};
	}
}
