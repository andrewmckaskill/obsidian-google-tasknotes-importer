import type { Task } from "../helper/types";
import { getOneTaskById } from "./ListAllTasks";
import { createNotice } from "../helper/NoticeHelper";

export async function GoogleCompleteTask(
	getAuthToken: () => Promise<string | undefined>,
	task: Task,
	taskListIds: string[],
	showNotice: boolean
): Promise<boolean> {

	if (task.children) {
		for (const subTask of task.children) {
			await GoogleCompleteTask(getAuthToken, subTask, taskListIds, showNotice);
		}
	}

	const requestHeaders: HeadersInit = new Headers();
	requestHeaders.append(
		"Authorization",
		"Bearer " + (await getAuthToken())
	);
	requestHeaders.append("Content-Type", "application/json");

	task.status = "completed";
	task.completed = new Date().toISOString();
	task.taskListName = undefined;

	try {
		const response = await fetch(task.selfLink,
			{
				method: "PUT",
				headers: requestHeaders,
				body: JSON.stringify(task),
			}
		);
		await response.json();
	} catch (error) {
		createNotice(showNotice, "Could not complete task");
		return false;
	}
	return true;
}

export async function GoogleCompleteTaskById(
	getAuthToken: () => Promise<string | undefined>,
	taskListIds: string[],
	taskId: string,
	showNotice: boolean
): Promise<boolean> {
	const task = await getOneTaskById(getAuthToken, taskListIds, taskId);
	if (!task) return false;
	return await GoogleCompleteTask(getAuthToken, task, taskListIds, showNotice);
}

export async function GoogleUnCompleteTask(
	getAuthToken: () => Promise<string | undefined>,
	task: Task,
	taskListIds: string[],
	showNotice: boolean
): Promise<boolean> {

	const requestHeaders: HeadersInit = new Headers();
	requestHeaders.append(
		"Authorization",
		"Bearer " + (await getAuthToken())
	);
	requestHeaders.append("Content-Type", "application/json");

	task.status = "needsAction";
	task.completed = undefined;
	task.taskListName = undefined;

	try {
		const response = await fetch(task.selfLink,
			{
				method: "PUT",
				headers: requestHeaders,
				body: JSON.stringify(task),
			}
		);
		await response.json();
	} catch (error) {
		createNotice(showNotice, "Could not complete task");
		return false;
	}

	if (task.children) {
		for (const subTask of task.children) {
			await GoogleUnCompleteTask(getAuthToken, subTask, taskListIds, showNotice);
		}
	}

	return true;
}

export async function GoogleUnCompleteTaskById(
	getAuthToken: () => Promise<string | undefined>,
	taskListIds: string[],
	taskId: string,
	showNotice: boolean
): Promise<boolean> {
	const task = await getOneTaskById(getAuthToken, taskListIds, taskId);
	if (!task) return false;
	return await GoogleUnCompleteTask(getAuthToken, task, taskListIds, showNotice);
}
