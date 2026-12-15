export const PLUGIN_ID = "google-tasknotes-importer"

export interface GoogleTasksSettings {
		googleClientId: string;
		googleClientSecret: string;
		importTaskList: string;
		completeOnImport: boolean;
		autoImport: boolean;
		autoImportInterval: number;
		showNotice: boolean;
		linksProperty: string;
		googleTaskIdProperty: string;
		googleRefreshTokenSecretName: string;
	}

export interface TaskList {
		kind: string;
		id: string;
		etag: string;
		title: string;
		updated: string;
		selfLink: string;
	}

export interface Task {
		kind: string;
		id: string;
		etag: string;
		title: string;
		updated: string;
		selfLink: string;
		webViewLink: string;
		parent?: string;
		position: string;
		notes: string;
		status: string;
		due: string;
		completed?: string;
		deleted: boolean;
		hidden: boolean;
		links: [
			{
				type: string;
				description: string;
				link: string;
			}
		];
		taskListName?: string;
		children?: Task[];
	}

export interface TaskListResponse {
		kind: string;
		etag: string;
		items: TaskList[];
	}

export interface TaskResponse {
		kind: string;
		etag: string;
		nextPageToken?: string;
		items: Task[];
	}

export interface TaskInput {
		title: string;
		details: string;
		taskListId: string;
		due: string;
	}

export interface TaskNotesMutationContext {
		source?: string;
		correlationId?: string;
		reason?: string;
	}

export interface TaskNotesRuntimeApi {
		apiVersion: number;

		tasks: {
			create(input: Record<string, unknown>, context?: TaskNotesMutationContext): Promise<Record<string, unknown>>;

		};

		extensions?: {
			register<TApi>(extension: {
				id: string;
				namespace: string;
				displayName?: string;
				version?: string;
				capabilities?: readonly string[];
				api: TApi;
			}): { unregister(): void };
		};
	}

export interface ITaskSink {
	saveTask(note: Record<string, unknown>, context?: TaskNotesMutationContext): Promise<void>;
}
