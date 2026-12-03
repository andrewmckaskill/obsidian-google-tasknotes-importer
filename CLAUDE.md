# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Build Commands

- Build for development: `npm run dev` (runs `esbuild.config.mjs`)
- Build for production: `npm run build` (runs `esbuild.config.mjs production`)
- Bump version: `npm run version`

## Architecture

This is an Obsidian plugin that imports Google Tasks into Obsidian using TaskNotes style.

### Core Components

- `src/GoogleTasksPlugin.ts`: The main entry point and plugin class. Handles command registration, settings loading, and initializes core components.
- `src/googleApi/`: Contains logic for interacting with the Google Tasks API.
    - `GoogleAuth.ts`: Handles OAuth authentication.
    - `ListAllTasks.ts`, `GoogleCompleteTask.ts`: Specific API operations.
- `src/helper/`: Core business logic.
    - `AutoImporter.ts`: Manages the background auto-import feature.
    - `ImportTasks.ts`: Logic for the task import process.
    - `TaskNotesBridge.ts`: Acts as a bridge between Google Tasks and Obsidian's TaskNotes.
    - `TaskToTaskNote.ts`: Converts Google Tasks to TaskNotes format.
- `src/view/`: UI components.
    - `GoogleTasksSettingTab.ts`: The settings view for the plugin.

### Data Flow

1. The plugin authenticates with Google via OAuth.
2. It fetches tasks from Google Tasks API using `src/googleApi/`.
3. The `ImportTasks.ts` helper processes the fetched tasks.
4. Tasks are converted to TaskNotes format via `TaskToTaskNote.ts`.
5. `TaskNotesBridge.ts` uses the Obsidian API to create/update task notes.
6. The `AutoImporter.ts` can trigger this process periodically in the background.

### Key Settings

The plugin relies on several settings stored in `DEFAULT_SETTINGS` in `src/GoogleTasksPlugin.ts`, including:
- `googleRefreshToken`, `googleClientId`, `googleClientSecret` for authentication.
- `importTaskList` for the specific Google Task list to monitor.
- `autoImport` and `autoImportInterval` for background synchronization.
- `linksProperty` and `googleTaskIdProperty` for mapping TaskNotes custom properties.
