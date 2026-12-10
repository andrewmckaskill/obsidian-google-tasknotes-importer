# Obsidian Google TaskNotes Importer

Import your Google Tasks into Obsidian using TaskNotes style.

This is a fork of the original (obsidian-google-tasks)[https://github.com/YukiGasai/obsidian-google-tasks] plugin by YukiGasai, with various changes added from other forks.

## Features

-   Import tasks from Google tasks
-   Includes reference to original google task
-   Includes link to associated email (so you can use the "add to tasks" feature of gmail)
-   Auto Import in background

> Working with specific time is not supported by the Google API :(

## Installation

-   Release install
    -   Download google-tasknotes-importer from the latest [release](https://github.com/andrewmckaskill/obsidian-google-tasknotes-importer/releases/)
    -   Extract zip into `.obsidian/plugins` folder
-   Manual Install
    -   Run `npm run build`
    -   Create a `.obsidian/plugins/google-tasknotes-importer` folder
    -   Copy main.js & manifest.json into folder
-   Restart Obsidian
-   Activate inside the obsidian settings page
-   [Create Google Cloud Project](https://console.cloud.google.com/projectcreate?)
-   [Activate Google Tasks API](https://console.cloud.google.com/marketplace/product/google/tasks.googleapis.com?q=search&referrer=search&project=iron-core-327018)
-   [Configure OAUTH screen](https://console.cloud.google.com/apis/credentials/consent?)
    -   Select Extern
    -   Fill necessary inputs
    -   Add your email as tester if using "@gmail" add gmail and googlemail
-   [Add API Token](https://console.cloud.google.com/apis/credentials)
-   [Add OAUTH client](https://console.cloud.google.com/apis/credentials/oauthclient)
    -   select Webclient
    -   add `http://127.0.0.1:42813` as Javascript origin
    -   add `http://127.0.0.1:42813/callback` as redirect URI
-   add the keys into the fields under the plugin settings
-   Press Login

### Using the plugin on Mobile (work around)

-   Login on a desktop device
-   Use the `Copy Google Refresh Token to Clipboard` command on that device
-   Install the plugin on the phone
-   Instead of `Login` paste the token from the desktop device into the Refresh token field on the phone

## How to use in a separate vault

If you want to use this functionality in a vault other than the one where this plugin is installed, you have a few options:

### 1. The Automation Way (GitHub Actions)
If your Obsidian vault is a Git repository (e.g., you use the **Obsidian Git** plugin), you can set up your own GitHub Action to sync tasks automatically.

1.  **Copy the workflow:** Add the `.github/workflows/sync-tasks.yml` file from this repository to your vault's repository.
2.  **Configure Secrets:** In your GitHub repository settings, add the following secrets:
    *   `GOOGLE_REFRESH_TOKEN`
    *   `GOOGLE_CLIENT_ID`
    *   `GOOGLE_CLIENT_SECRET`
    *   `GOOGLE_IMPORT_TASK_LIST_ID`
3.  **Sync:** The action will run on a schedule, fetch your tasks, and commit the new TaskNote files directly into your vault.

### 2. The Plugin Way (Easiest)
Simply install the plugin directly into your other Obsidian vault.

1.  Install the plugin as described in the [Installation](#installation) section.
2.  Enter your Google API credentials in the plugin settings.
3.  The plugin will handle everything locally within that vault.

### 3. The CLI Way (For advanced users)
You can use the included CLI tool to run imports manually or via custom scripts.

1.  **Build the CLI:** Run `npm install` followed by `npm run build:cli`.
2.  **Run the import:** Use the following environment variables to run the tool:
    ```bash
    export GOOGLE_REFRESH_TOKEN="your_token"
    export GOOGLE_CLIENT_ID="your_id"
    export GOOGLE_CLIENT_SECRET="your_secret"
    export GOOGLE_IMPORT_TASK_LIST_ID="your_list_id"
    export IMPORT_DIR="/path/to/your/obsidian/vault"

    node dist/run-import.js
    ```

## Usage

### Commands

#### Import Tasks

Will create a new TaskNotes task for each un-completed task.

### Custom Properties

To store a link to the original email (for gmail originated tasks) or the google task, you need to create a custom user property in TaskNotes.

1. Open the TaskNotes plugin settings, and go to the "Task Properties" tab
2. At the bottom, add new custom user fields. (See example configuration below.)
3. If you want to display the link on the task card, go to the "Appearance & UI" tab
    - Click the "Configure" button to change the default fields
    - Scroll to the bottom and tick on your new custom fields

#### Default Property Settings

These are the settings you should use to start with. Feel free to change the names, but the types must stay the same or the import won't work.

    Display Name: Links
    Property Key: links
    Type: list
        
    Display Name: Google Task
    Property Key: google-task-id
    Type: string

If you change the property key of the field you will need to change the associated setting in the Google TaskNotes Importer settings page.

If the property you entered doesn't exist, TaskNotes will create the TaskNote fine, but it won't populate that field.

## Build & Release

- Update the version in package.json
- Run `npm run version` and commit the change
- Push the change to the repo
- Create a new tag with the version number

The `release` github action will run automatically, create a release, build the file, and upload the new package.

