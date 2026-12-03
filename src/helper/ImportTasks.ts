import { randomUUID } from "crypto"
import { GoogleCompleteTask } from "../googleApi/GoogleCompleteTask"
import { getAllTasksFromList } from "../googleApi/ListAllTasks"
import { taskToTaskNote } from "./TaskToTaskNote"
import { PLUGIN_ID, GoogleTasksSettings, ITaskSink } from "./types"
import { createNotice } from "./NoticeHelper"
import { DateTime } from "luxon"

export async function importTasks(
	settings: GoogleTasksSettings,
	sink: ITaskSink,
	getAuthToken: () => Promise<string | undefined>,
	taskListIds: string[],
	showNotice: boolean = true
) {
	const tasks = await getAllTasksFromList(getAuthToken, settings.importTaskList, null, null, false)
	const notes: Record<string, unknown>[] = tasks.map((task) => {
		return taskToTaskNote(settings, task)
	})


	for (let index = 0; index < notes.length; index++) {
		const note = notes[index];
		await sink.saveTask(note, {
			source: PLUGIN_ID,
			correlationId: randomUUID()
		})
	}

	if (settings.completeOnImport) {
		for (const task of tasks) {
			console.log(`${PLUGIN_ID}: completing task ${task.id}: ${task.title}`)
			await GoogleCompleteTask(getAuthToken, task, taskListIds, false);
		}
	}
	else {
		console.log(`${PLUGIN_ID}: skipping delete`)
	}

	if (notes.length == 0) {
		createNotice(showNotice, "No tasks to import")
		return;
	}
	else {
		createNotice(showNotice, `${notes.length} tasks imported`)
		return;
	}
}
