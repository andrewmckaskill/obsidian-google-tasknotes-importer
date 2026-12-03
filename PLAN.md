# Plan: Convert Obsidian Plugin to GitHub Action

## Context
The user wants to transform the existing Obsidian plugin (which imports Google Tasks into Obsidian as TaskNotes) into a standalone GitHub Action. This action will run on a schedule or on-demand to sync Google Tasks into an Obsidian vault hosted in a GitHub repository.

## Goal
Create a Node.js-based CLI tool and a corresponding GitHub Action that:
1. Authenticates with Google Tasks API using environment variables (secrets).
2. Fetches tasks from Google Tasks.
3. Converts them to TaskNotes format.
4. Writes the resulting files directly to the filesystem in the GitHub workspace.
5. Can be triggered by a GitHub Action workflow (scheduled or manual).

## Technical Approach

### 1. Decouple Core Logic from Obsidian API (Refactor)
The current implementation is tightly coupled to the `Plugin` class and the `app` object. I will refactor the core logic to be "environment agnostic."

- **Settings Abstraction**: Refactor functions in `src/googleApi/` and `src/helper/` to accept a plain `GoogleTasksSettings` object instead of the `plugin` instance.
- **Authentication Abstraction**: Modify `getGoogleAuthToken` and other API calls to use credentials provided in the settings object rather than retrieving them from the `plugin`.
- **Replace Obsidian `moment`**: Replace usage of `moment` from the `obsidian` package with a standard, lightweight date library (like `luxon` or `date-fns`) or native `Date` objects to ensure compatibility with a standard Node.js runtime.
- **Introduce a `TaskSink` Interface**: 
    - Define an interface (e.g., `ITaskSink`) with a method like `saveTask(note: Record<string, unknown>): Promise<void>`.
    - **Implementation A (Plugin)**: Create a `TaskNotesSink` that implements `ITaskSink` by calling `TaskNotesBridge.createTask`.
    - **Implementation B (CLI)**: Create a `FileSystemSink` that implements `ITaskSink` by writing Markdown files to the disk using the Node.js `fs` module.

### 2. Create a CLI Entry Point
- Develop a new script (e.g., `bin/run-import.ts`) that:
    - Loads configuration from `process.env`.
    - Initializes the Google API client using the provided credentials.
    - Orchestrates the fetch-convert-save cycle using the `FileSystemSink`.

### 3. Implement GitHub Action Workflow
- Create a `.github/workflows/sync-tasks.yml` file.
- The job will:
    - Checkout the repository.
    - Set up Node.js.
    - Install dependencies.
    - Run the new CLI script using the provided secrets.
    - Commit and push the newly created/updated task files back to the repository.

## Critical Files to Modify/Create
- `src/googleApi/GoogleAuth.ts`: To accept credentials directly.
- `src/googleApi/ListAllTasks.ts`: To accept settings/credentials and remove `moment` from `obsidian`.
- `src/helper/ImportTasks.ts`: To accept settings and a `TaskSink`.
- `src/helper/TaskToTaskNote.ts`: To remove `moment` from `obsidian`.
- `src/GoogleTasksPlugin.ts`: To use the `TaskNotesSink`.
- `bin/run-import.ts` (New): The CLI entry point.
- `.github/workflows/sync-tasks.yml` (New): The GitHub Action workflow.

## Verification Plan
- **Local CLI Test**: Run the new CLI script locally with dummy environment variables and verify that files are created in the local directory.
- **Workflow Test**: Trigger the GitHub Action manually via `workflow_dispatch` and verify that files are committed to the repo.
