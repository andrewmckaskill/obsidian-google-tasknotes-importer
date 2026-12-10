import { DateTime } from "luxon";
import type {
		Task,
		TaskList,
		TaskListResponse,
		TaskResponse,
	} from "../helper/types";

export async function getOneTaskById(
	getAuthToken: () => Promise<string | undefined>,
	taskListIds: string[],
	taskId: string
): Promise<Task | undefined> {
	for (const taskIdOfList of taskListIds) {
		try {
			const requestHeaders: HeadersInit = new Headers();
			requestHeaders.append(
				"Authorization",
				"Bearer " + (await getAuthToken())
			);
			requestHeaders.append("Content-Type", "application/json");

			const response = await fetch(
				`https://tasks.googleapis.com/tasks/v1/lists/${taskIdOfList}/tasks/${taskId}`,
				{
					method: "GET",
					headers: requestHeaders,
				}
			);
			if (response.status == 200) {
				const task: Task = await response.json();
				if (task.due) {
					task.due = DateTime.fromISO(task.due).plus({ hours: 12 }).toISO();
				}
				return task;
			}
		} catch (error) {
			console.error(error);
		}
	}
	return undefined;
}

export async function getAllTaskLists(
	getAuthToken: () => Promise<string | undefined>
): Promise<TaskList[]> {
	const requestHeaders: HeadersInit = new Headers();
	requestHeaders.append(
		"Authorization",
		"Bearer " + (await getAuthToken())
	);
	requestHeaders.append("Content-Type", "application/json");

	try {
		const response = await fetch(
			`https://tasks.googleapis.com/tasks/v1/users/@me/lists`,
			{
				method: "GET",
				headers: requestHeaders,
				redirect: "follow",
			}
		);

		if (response.status !== 200) {
			const errorBody = await response.text();
			console.error("Google Tasks API error:", response.status, errorBody);
			return [];
		}

		const allTaskListsData: TaskListResponse = await response.json();

		return allTaskListsData.items ?? [];
	} catch (error) {
		console.error(error);
		return [];
	}
}

export async function getAllTasksFromList(
	getAuthToken: () => Promise<string | undefined>,
	taskListId: string,
	startDate: DateTime | null = null,
	endDate: DateTime | null = null,
	completed = false
): Promise<Task[]> {
	try {
		let resultTaskList: Task[] = [];
		let allTasksData: TaskResponse | undefined = undefined;

		do {
			let url = `https://tasks.googleapis.com/tasks/v1/lists/${taskListId}/tasks?`;
			url += "maxResults=100";
			url += `&showCompleted=${completed}`;
			url += "&showAssigned=true";
			url += "&showDeleted=false";
			console.log("URL", url)

			if (startDate && startDate.isValid) {
				url += `&dueMin=${startDate.startOf('day').toISO()}`;
			}

			if (endDate && endDate.isValid && endDate.endOf('day').isAfter(startDate, "hour")) {
				url += `&dueMax=${endDate.endOf('day').toISO()}`;
			}

			if (allTasksData?.nextPageToken) {
				url += `&pageToken=${allTasksData.nextPageToken}`;
			}

			const requestHeaders: HeadersInit = new Headers();
			requestHeaders.append(
				"Authorization",
				"Bearer " + (await getAuthToken())
			);
			requestHeaders.append("Content-Type", "application/json");

			const response = await fetch(url, {
				'method': 'GET',
				'headers': requestHeaders,
			});

			allTasksData = await response.json();

			if (allTasksData?.items?.length) {
				resultTaskList = [...resultTaskList, ...allTasksData.items];
			}

		} while (allTasksData?.nextPageToken);

		resultTaskList.forEach((task: Task) => {
			if (task.due) {
				task.due = DateTime.fromISO(task.due).plus({ hours: 12 }).toISO();
			}
			task.children = resultTaskList.filter((foundTask: Task) => foundTask.parent == task.id)
			if (task.children.length) {
				task.children.sort((a: Task, b: Task) => parseInt(a.position) - parseInt(b.position))
			}
		});

		resultTaskList = resultTaskList.filter(tasks => !tasks.parent);

		return resultTaskList;
	} catch (error) {
		console.error(error);
		return [];
	}
}

export async function getAllTasks(
	getAuthToken: () => Promise<string | undefined>,
	startDate: DateTime | null = null,
	endDate: DateTime | null = null
): Promise<Task[]> {
	let resultTasks: Task[] = [];
	const taskLists = await getAllTaskLists(getAuthToken);

	for (let i = 0; i < taskLists.length; i++) {
		const tasks: Task[] = await getAllTasksFromList(
			getAuthToken,
			taskLists[i].id,
			startDate,
			endDate,
			false
		);

		tasks.forEach((task) => {
			task.taskListName = taskLists[i].title;
		});

		resultTasks = [...resultTasks, ...tasks];
	}

	return resultTasks;
}

export async function getAllUncompletedTasksOrderdByDue(
	getAuthToken: () => Promise<string | undefined>,
	startDate: DateTime | null = null,
	endDate: DateTime | null = null
): Promise<Task[]> {
	let tasks: Task[] = await getAllTasks(getAuthToken, startDate, endDate);

	tasks = tasks.filter((task) => !task.completed);

	const unTimedTasks = tasks.filter((task) => !task.due);
	tasks = tasks.filter((task) => task.due);

	tasks = tasks.sort((taskA, taskB) => {
		return new Date(taskA.due).valueOf() - new Date(taskB.due).valueOf();
	});

	return [...tasks, ...unTimedTasks];
}

export const groupBy = function groupByArray(
	taskList: Task[]
): Map<string, Task[]> {
	const resultMap = new Map<string, Task[]>();

	taskList.forEach((task) => {
		const key = task.due || "No due date";
		const existing = resultMap.get(key);
		if (existing) {
			existing.push(task);
		} else {
			resultMap.set(key, [task]);
		}
	});

	return resultMap;
};

export async function getAllUncompletedTasksGroupedByDue(
	getAuthToken: () => Promise<string | undefined>,
	startDate: DateTime | null = null,
	endDate: DateTime | null = null
): Promise<Map<string, Task[]>> {
	let tasks = await getAllTasks(getAuthToken, startDate, endDate);

	tasks = tasks.filter((task) => !task.completed);

	const unTimedTasks = tasks.filter((task) => !task.due);
	tasks = tasks.filter((task) => task.due);

	tasks = tasks.sort((taskA, taskB) => {
		return new Date(taskA.due).valueOf() - new Date(taskB.due).valueOf();
	});

	const resultMap = groupBy(tasks);

	resultMap.set("No due date", unTimedTasks);
	return resultMap;
}

export async function getAllCompletedTasksGroupedByDue(
	getAuthToken: () => Promise<string | undefined>,
	startDate: DateTime | null = null,
	endDate: DateTime | null = null
): Promise<Map<string, Task[]>> {
	let tasks = await getAllTasks(getAuthToken, startDate, endDate);

	tasks = tasks.filter((task) => task.completed);

	const unTimedTasks = tasks.filter((task) => !task.due);
	tasks = tasks.filter((task) => task.due);

	tasks = tasks.sort((taskA, taskB) => {
		return new Date(taskA.due).valueOf() - new Date(taskB.due).valueOf();
	});

	const resultMap = groupBy(tasks);

	resultMap.set("No due date", unTimedTasks);
	return resultMap;
}
