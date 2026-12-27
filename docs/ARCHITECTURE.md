# Architecture and state contracts

## Baseline and proposed structure

The application uses the root app/ directory, components/ui/, components/workspace/, components/scenes/, hooks/, lib/timer/, lib/scenes/, lib/audio/, lib/tasks/, lib/notes/, lib/music/, lib/workspaces/, lib/windows/, lib/history/ and lib/storage/. Keep those paths. Add features only as their milestones begin.

| Proposed owner        | Responsibility                                            |
| --------------------- | --------------------------------------------------------- |
| app/page.tsx          | Compose the workspace and initial fallback                |
| components/workspace/ | Dock, windows, panel visibility and accessible controls   |
| lib/timer/            | Pure transitions, duration validation and derived time    |
| hooks/                | Browser lifecycle, display refresh, commands, notifications |
| lib/tasks/            | Task commands, order, suggestions and validation          |
| lib/notes/            | Note commands, conflicts and the autosaved draft          |
| lib/storage/          | Validation, transactions, tab coordination and backup     |
| components/scenes/    | Scene rendering and weather lifecycle                     |
| lib/scenes/           | Scene catalog, crossfade steps and particle positions     |
| lib/audio/            | Sound catalog, audio engine and mixes                     |
| lib/music/            | Links, what each source can do, radio and file player     |
| lib/workspaces/       | Workspaces, their settings, names and examples            |
| lib/windows/          | Open windows, their order and places                      |
| lib/history/          | Local days and weeks, totals of completed sessions        |

Keep server-rendered markup deterministic. Read browser state after hydration, show a neutral loading state and prevent default settings from overwriting stored values before loading finishes. Start with a reducer and narrow subscriptions. Introduce Zustand only when shared consumers justify it. Never rerender the entire scene on each timer tick.

## Timer contract

Use integer milliseconds internally. Model interval kind separately from status. Store a stable interval ID, kind, duration, workspace ID, optional task ID and timestamps. Snapshot the task and duration when starting.

| State             | Event                | Result                                                                |
| ----------------- | -------------------- | --------------------------------------------------------------------- |
| idle              | start                | Create an ID and set deadline to now + duration                       |
| running           | pause before expiry  | Store deadline minus now and clear deadline                           |
| paused            | resume               | Reuse ID and set deadline to now + remaining                          |
| running           | now reaches deadline | Finalize once at the deadline and enter completed                     |
| running or paused | confirmed reset      | Return to idle with no completion                                     |
| completed focus   | start break          | Use a long break after every fourth completed focus in that workspace |
| completed break   | start focus          | Create a fresh focus interval                                         |

Reconcile expiry before processing any command. Ignore invalid transitions. Compute displayed seconds with `Math.ceil(Math.max(0, deadlineMs - nowMs) / 1000)`. A callback only refreshes the display. Reconcile on mount, visibility change and return from sleep. If many intervals could have elapsed, credit only the one actually started. Paused time never counts. A manual system clock change can affect wall-clock deadlines. Document that limitation.

The reducer in lib/timer/timer.ts returns the new state and, once per completed focus session, a credit to record. Commands other than a start name the interval they were meant for, and a command for another interval is ignored. Also:

- Skipping a break and ending it early both return to idle. Neither gives credit or asks for confirmation.
- The count of completed focus sessions is kept for each workspace and continues across days, resets and skipped breaks.
- A session can get its task later, with `set-task`. If it has already been completed, the credit is issued again and replaces the record with the same interval ID.
- Focus can last 5 to 180 minutes, a long break 5 to 60 minutes, both in steps of 5. A short break lasts 1 to 30 minutes.
- Only the components that show the time rerender each second. A small worker reports the end of an interval, because browsers delay timers of hidden pages by up to a minute. It loads with the page, so a session needs no network.

## Scenes and weather

- lib/scenes/catalog.ts lists the scenes with their files, rights and fallback colors. The first one is the default. The images are in public/scenes/, and next/image serves the size a window needs.
- The scene is requested once settings have loaded, so only the chosen one downloads. The small pictures wait until the Scene window opens.
- lib/scenes/layers.ts decides which images are on the screen. The old scene stays until the new one has loaded and faded in, or for good if loading fails.
- Rain and snow are drawn on one canvas. Positions depend only on the time that has passed, so a new intensity moves nothing. At most 900 particles are drawn. Frames stop in a hidden tab, and with reduced motion one still picture is drawn.
- Neither the image nor the canvas rerenders when the timer ticks.

## Sounds

- lib/audio/catalog.ts lists the sounds with their files, loop points and rights. The files are in public/sounds/. Each recording continues past both loop points, because decoders may shift an MP3 slightly.
- lib/audio/engine.ts owns one audio graph per page, with a gain for each sound and one for the volume and mute. hooks/use-sounds.ts keeps it above the windows, so closing one does not interrupt playback.
- The graph is created by the first Play. Before it nothing plays and nothing is requested. A sound that is off is not requested until it is turned up.
- Playing and mute belong to the page and are not saved. A reload is silent, and Play brings back the saved levels.
- A sound that did not load waits for Try again or the next Play. The others continue.
- When another tab starts to play, this one stops. A tab that becomes read-only stops too, because it has no controls.
- The decoded recordings take up to 56 MB of memory while the page is open.
- lib/audio/mix.ts holds the rules for levels and mixes. A mix is identified by its name, ignoring case, and saving under an existing name replaces it.

## Music

- lib/music/link.ts turns pasted text into a kind and one canonical address, or refuses it. YouTube and Spotify addresses are rebuilt from checked IDs, so nothing else from the text reaches a frame.
- lib/music/music.ts holds the shared list of links and `CAPABILITIES`, which says what each source can do and when its player has to pause.
- hooks/use-music.ts sits above the windows and lets one source play at a time. If the chosen link changes, in this tab or another, playing music follows it. A provider never connects that way: its player waits for a press.
- lib/music/player.ts plays stations and files with one audio element. It is created by the first play. Stop removes the address, which also closes the connection.
- lib/music/stream.ts reads a live MP3 station and passes it on through Media Source, because Edge 159 otherwise needs about 50 seconds to start one. What was heard more than 30 to 60 seconds ago is dropped. If the station forbids cross-origin reading, sends another format or sends a file, the audio element gets the address itself.
- A station has failed if no data comes for 15 seconds, or if there is no sound after 90 seconds. A file that does not play is skipped, and after a full round without sound playback fails.
- Files are kept in memory until the page closes. Only the current one has an object URL.
- lib/music/embed.ts holds the one YouTube or Spotify player. It knows why the player is out of sight (window, scroll, menu, tab) and pauses it then. It also pauses a player that a media key starts out of sight. Nothing continues by itself.
- lib/music/youtube.ts and spotify.ts load the official scripts on the first press. Spotify reports no errors, so silence for 15 seconds counts as one. In a playlist, YouTube videos that do not play are skipped.
- The element for the frame stays mounted in the Sounds window in every mode. Moving it would load the player again.
- lib/music/names.ts asks YouTube or Spotify for the name of a new link. Until the answer the link has a general name.
- The last tab that starts music plays alone, as with sounds. The two kinds use separate channels.

## Tasks and notes

- lib/tasks/tasks.ts holds tasks as commands: add, rename, move, send, archive, restore and delete. Each task has a column and an order inside it. Only an archived task can be deleted.
- `move` names the card to stand before, not a position, so it still makes sense if another tab changed the column. `send` puts a card at the top of a column.
- Start with new text creates the task and the session in one transaction. If an open task has the same title, that one is used. Text that has not become a task is a draft in the settings.
- The suggestions in the timer use Base UI Autocomplete without its Popup part, because Popup hides Start and the rest of the page from screen readers.
- Archiving or deleting a task leaves the completed sessions and their task ID.
- lib/notes/draft.ts saves the open note 600 ms after the last change, and at once when the note is left or the page is hidden. If the text is not saved, the browser asks before closing the tab.
- A note is saved together with the text it started from. If the saved text is different by then, another tab changed it, and that version becomes a separate note. A blank note is not kept.
- Neither the board nor a note changes when the timer ticks.

## Workspaces

- lib/workspaces/workspaces.ts describes a workspace: name, timer lengths, the chosen task or typed text, scene, weather, sound levels and open windows. lib/workspaces/settings.ts puts them beside what all workspaces share: the open workspace, notifications, volume and saved mixes.
- All of this is one settings record, so opening, creating and deleting are atomic. Workspaces are created, renamed and deleted with commands. Everything else is a patch that names its workspace, so a late change cannot land in the workspace opened since. Changes for a workspace that another tab has deleted are dropped.
- Everything from before workspaces belongs to the workspace with the ID `default`, named Home.
- Tasks, notes, sessions and the session count carry a workspace ID. The order of tasks is separate for each workspace.
- The active session belongs to the workspace where it was started, and opening another one does not change it. The hook in hooks/use-timer.ts gives the windows the open workspace, and the timer the owner of the session.
- Deleting a workspace removes its tasks, notes and count in the same transaction. Completed sessions stay. The last workspace and the owner of a running or paused session are refused inside that transaction too.
- A mix is shown as chosen only while it exists and has the same levels as the workspace. A scene that has left the catalog shows the default.
- The open windows are React state, copied to the workspace when they change and read when a workspace opens or the page loads.

## Windows

- lib/windows/windows.ts holds the open windows from back to front, their places and whether the timer is collapsed. A hidden timer is missing from the list. A place says whether a person chose it or Flow found it.
- lib/windows/geometry.ts is pure. A place is a distance from the nearest edges. `fit` keeps a window on the screen and off the dock and notices, and `findFree` looks for a place that covers no other window.
- Usual places stay in the CSS. hooks/use-windows.ts measures them and writes other places directly to the elements, so nothing rerenders during a drag. The place is saved once, when the drag ends.
- A place that does not fit is corrected on the screen only. The saved one returns when there is room again.
- The order is z-index. Elements never change their place in the DOM, because that would load a player again. A window with a YouTube or Spotify player is always in front.
- The `movable` variant in app/globals.css and the media query in components/workspace/workspace.tsx have to name the same size. In smaller layouts the front tool shows alone, and the saved list stays until the person opens or closes something.
- What a page shows can differ from what the workspace remembers: a phone opens no tools by itself, and a session shows a hidden timer.

## History

- lib/history/calendar.ts turns an instant into a local day such as 2026-12-27 and finds the first day of its week. Only the first step needs a time zone. Days are then counted without a clock, because a local day can last 23 or 25 hours.
- The time zone and the first day of the week are arguments. The device supplies the time zone.
- lib/history/totals.ts adds up records by day, week, task and workspace. Nothing is saved. An interval ID counts once, and the later record wins, because a session can get its task after it ends.
- Totals never look up a task or a workspace, so sessions of deleted ones stay in them.
- The interface cannot read completed sessions yet. They stay in storage and in the backup, and are not part of `FlowData`. M8.2 has to add this.

## Backup

- lib/storage/backup.ts writes one JSON file with format version 2: settings, tasks, notes and completed sessions. It is not encrypted. The active session is not included.
- A file is read in full before anything changes. One invalid record rejects the whole file. A file from a newer Flow gets its own message. Version 1 has one session count and no workspaces, and is restored into Home. The limit is 50 MB.
- Restoring writes a new database and switches to it only after success. The old database stays, as with Start fresh. On failure the new one is deleted.
- Restoring is refused during a session, and backup is not available while saving does not work. Other tabs switch to the restored data by themselves.

## Persistence

lib/storage/repository.ts keeps one IndexedDB database with the stores settings, timer, completions, tasks and notes. The database is at version 2, which added the last two. Each record holds a schema version and is validated when read. Settings are at version 7. Version 2 added the scene and the weather, version 3 the sounds, version 4 the chosen task, version 5 workspaces, version 6 music links with the one that each workspace has chosen, and version 7 several open windows with their order and places. The timer is at version 2, which counts sessions for each workspace. An intention from an older version becomes a task in In Progress and stays chosen. Older versions are migrated on reading and written back with the next change. The other records are at version 1. An older Flow reports newer settings as unreadable and leaves them alone. lib/storage/flow-store.ts keeps one tab in step with it.

- **Several tabs.** Every change is applied to the saved data inside one transaction, which can cover a timer command, a workspace, a task, a note and settings together, so all tabs can control the timer. BroadcastChannel tells the others to read again.
- **Storage fails.** The tab continues in memory and warns. Web Locks make sure that only one such tab controls the timer, and the others show it read-only. Try again saves what happened meanwhile. Without Web Locks, for example on plain HTTP, such tabs are independent.
- **Data cannot be read.** Nothing is overwritten. Start fresh creates a new database and stores its name in localStorage under flow:database. The old database stays as it is.

The rules below also apply to later milestones.

Prefer IndexedDB for records that must change atomically. Keep one active interval per browser origin across workspaces. A transaction reads the latest revision, verifies ID and status, writes a completion keyed by interval ID and updates active state. Broadcast changes after commit. Other tabs refresh from storage. A stale action must not resurrect a completed session.

- Settings store schema version, open workspace, volume, mixes, notifications and the list of workspaces with their own settings. The scene is an ID. If it has left the catalog, the default is shown and the saved ID stays.
- A completed focus record includes interval ID, workspace ID, optional task ID, duration and completion timestamp. Derive totals from records.
- A workspace owns task and note IDs. A preset contains presentation choices and duration defaults only. Never copy private records when sharing a preset.
- Store instants in UTC. Group history in the selected display timezone, initially the device timezone. Use the actual deadline when recovering a late completion.
- Validate backups and persisted values before use. Migrate incrementally in a transaction. On unknown versions, preserve data and offer read-only recovery. On storage failure, show an unsaved warning and keep usable in-memory state.

## Media lifecycle

Mount the audio owner above individual panels so closing controls does not restart ambient playback. Maintain one graph per active document. Dispose listeners, object URLs, animation frames and audio nodes on teardown. Keep official third-party players isolated from the ambient graph. Release inactive providers. Render a static scene when motion is disabled.
