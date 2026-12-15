import { Plugin, Notice, } from "obsidian";
import { type GoogleTasksSettings } from "./helper/types";
import {
	GoogleTasksSettingTab,
	settingsAreCompleteAndLoggedIn,
} from "./view/GoogleTasksSettingTab";
import { TaskNotesBridge } from "./helper/TaskNotesBridge";
import { importTasks } from "./helper/ImportTasks";
import { AutoImporter } from "./helper/AutoImporter";
import { getGoogleAuthTokenForPlugin } from "./googleApi/GoogleAuth";
import { getAllTaskLists } from "./googleApi/ListAllTasks";
import { ITaskSink } from "./helper/types";

const DEFAULT_SETTINGS: GoogleTasksSettings = {
	googleClientId: "",
	googleClientSecret: "",
	googleRefreshTokenSecretName: "google-tasknotes-importer-refresh-token",
	importTaskList: "@default",
	completeOnImport: true,
	autoImport: false,
	autoImportInterval: 300,
	showNotice: true,
	linksProperty: "links",
	googleTaskIdProperty: "google-task-id"
};

export default class GoogleTasks extends Plugin {
	settings!: GoogleTasksSettings;
	plugin!: GoogleTasks;
	taskNotes!: TaskNotesBridge;
	autoImporter!: AutoImporter;

	async onload() {
		await this.loadSettings();
		this.plugin = this;
		this.taskNotes = new TaskNotesBridge(this.app);
		this.autoImporter = new AutoImporter(this)

		this.app.workspace.onLayoutReady(() => {
			if (settingsAreCompleteAndLoggedIn(this, false) &&
				this.settings.autoImport) {
				this.autoImporter.start();
			}
		});

		this.addCommand({
			id: "import-tasks",
			name: "Import Tasks",

			callback: async () => {
				if (!settingsAreCompleteAndLoggedIn(this, true))
					return;

				const taskListIds = (await getAllTaskLists(this.getAuthTokenWrapper())).map(l => l.id);
				await importTasks(
					this.settings,
					this.getTaskNotesSink(),
					this.getAuthTokenWrapper,
					taskListIds,
					this.settings.showNotice
				);
			},
		});

		this.addCommand({
			id: "copy-google-refresh-token",
			name: "Copy Google Refresh Token to Clipboard",

			callback: () => {

				const token = this.app.secretStorage.getSecret(this.settings.googleRefreshTokenSecretName);
				if (!token) {
					new Notice("No Refresh Token. Please Login.")
					return;
				}

				navigator.clipboard.writeText(token).then(() => {
					new Notice("Token copied")
				}, () => {
					new Notice("Could not copy token")
				});

			},
		});

		this.addSettingTab(new GoogleTasksSettingTab(this.app, this));
	}

	async onunload() {
		this.autoImporter.stop()
	}

	async loadSettings() {
		this.settings = Object.assign(
			{},
			DEFAULT_SETTINGS,
			await this.loadData()
		);
	}

	async saveSettings() {
		await this.saveData(this.settings);
	}

	private getAuthTokenWrapper = () => getGoogleAuthTokenForPlugin(this);

	private getTaskNotesSink(): ITaskSink {
		return {
			saveTask: async (note, context) => {
				await this.taskNotes.createTask(note, context);
			}
		};
	}
}
