# Architecture and state contracts

## Baseline and proposed structure

The baseline uses the root app/ directory, components/ui/, components/theme-provider.tsx, hooks/ and lib/. Keep those paths. Add features only as their milestones begin.

| Proposed owner        | Responsibility                                            |
| --------------------- | --------------------------------------------------------- |
| app/page.tsx          | Compose the workspace and initial fallback                |
| components/workspace/ | Dock, intention, panel visibility and accessible controls |
| lib/timer/            | Pure transitions, duration validation and derived time    |
| hooks/use-timer.ts    | Browser lifecycle, display refresh and user commands      |
| lib/storage/          | Schema validation, migrations, transactions and backup    |
| components/scenes/    | Scene rendering and weather lifecycle                     |
| lib/audio/            | Audio graph and source adapters                           |
| lib/workspaces/       | Selection, ownership and preset application               |

Keep server-rendered markup deterministic. Read browser state after hydration, show a neutral loading state and prevent default settings from overwriting stored values before loading finishes. Start with a reducer and narrow subscriptions. Introduce Zustand only when shared consumers justify it. Never rerender the entire scene on each timer tick.

## Timer contract

Use integer milliseconds internally. Model interval kind separately from status. Store a stable interval ID, kind, duration, workspace ID, optional task ID and timestamps. Snapshot the task and duration when starting. Before M6, use a stable default workspace ID.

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

## Persistence

Prefer IndexedDB for records that must change atomically. Keep one active interval per browser origin across workspaces. A transaction reads the latest revision, verifies ID and status, writes a completion keyed by interval ID and updates active state. Broadcast changes after commit. Other tabs refresh from storage. A stale action must not resurrect a completed session.

- Settings store schema version, selected workspace, scene, effect intensity and durations.
- A completed focus record includes interval ID, workspace ID, optional task ID, duration and completion timestamp. Derive totals from records.
- A workspace owns task and note IDs. A preset contains presentation choices and duration defaults only. Never copy private records when sharing a preset.
- Store instants in UTC. Group history in the selected display timezone, initially the device timezone. Use the actual deadline when recovering a late completion.
- Validate backups and persisted values before use. Migrate incrementally in a transaction. On unknown versions, preserve data and offer read-only recovery. On storage failure, show an unsaved warning and keep usable in-memory state.

## Media lifecycle

Mount the audio owner above individual panels so closing controls does not restart ambient playback. Maintain one graph per active document. Dispose listeners, object URLs, animation frames and audio nodes on teardown. Keep official third-party players isolated from the ambient graph. Release inactive providers. Render a static scene when motion is disabled.
