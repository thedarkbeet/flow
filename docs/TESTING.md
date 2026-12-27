# Verification plan

## Current checks

For code changes run `pnpm lint`, `pnpm typecheck`, `pnpm test` and `pnpm build`. Introduce browser automation for critical flows once the timer exists. Never assume a proposed script is installed. For docs-only changes verify links, paths, commands and status consistency.

## Deterministic tests

Inject a fake clock. Exercise the reducer without waiting for a real timer.

| ID  | Action                                                        | Expected result                                       |
| --- | ------------------------------------------------------------- | ----------------------------------------------------- |
| T01 | Start 25 minutes at 10:00, pause at 10:07 and resume at 10:12 | 18:00 remains while paused, due at 10:30              |
| T02 | Observe 1 ms before expiry, exactly at expiry and again later | 00:01 then 00:00, one completion                      |
| T03 | Reload a paused interval after an hour                        | Same ID and remaining duration                        |
| T04 | Sleep past the end of a session and two potential breaks      | One focus credit, no invented breaks                  |
| T05 | Complete four focus intervals with a reset between them       | Only the fourth completion offers a long break        |
| T06 | Deliver concurrent expiry and stale pause from two tabs       | One record, both tabs converge to completed           |
| T07 | Change duration and workspace mid-session                     | Original deadline and ownership preserved             |
| T08 | Reject storage access or load an unknown schema               | Visible warning, original data untouched              |
| T09 | Import invalid data and retry a valid import                  | No partial writes or duplicate session IDs            |
| T10 | Finish at 23:59 and recover after midnight                    | Credit belongs to the deadline day in the chosen zone |

T01, T02, T04 and T05 are in lib/timer/timer.test.ts. T03, T06, T07 and T08 are in lib/storage/, against fake-indexeddb. T09 is in lib/storage/backup.test.ts and repository.test.ts. T10 is in lib/history/totals.test.ts. Midnight, time zones, changes of the clock and the borders of weeks are tested in lib/history/. Workspace commands, ownership and migration are tested in lib/storage/repository.test.ts, and names, examples and patches in lib/workspaces/. Task and note commands, conflicts and the note draft are tested in lib/tasks/ and lib/notes/. The scene catalog, crossfade steps and particle positions are tested in lib/scenes/, and the migration of settings in lib/storage/repository.test.ts. The sound catalog, mixes and the engine with a fake audio context are tested in lib/audio/. Music links, the list, the player with a fake audio element, the reading of a station and the rules for provider players are tested in lib/music/.

## v0.1 browser checklist

Run by scripts against the production build in Edge on Windows on 2026-12-24, see [Status](STATUS.md). The owner reported the real sessions of M3.4 separately.

- [x] On a clean profile, start without signup, set an intention and pause with the keyboard.
- [x] Type the letter D into an input. Confirm no global shortcut fires.
- [x] Reload running and paused states. Background the tab and return. Verify the title and remaining time.
- [x] Test a real focus cycle and short break. Deny notifications. Completion stays visible.
- [x] Switch scenes and weather repeatedly. Simulate a failed image. Disable motion and verify rendering stops.
- [ ] Check 390×844, 820×1180, 1180×820, 1440×900, 1920×1080 and 3440×1440, plus a short 720×450 window. Test zoom at 200%, visible focus, keyboard escape and contrast. Everything here passed except real browser zoom, which 720×450 stood in for.
- [x] Inspect a production build for hydration warnings, repeated timers and detached listeners.

## Sounds checklist

Run by scripts against the production build in Edge on Windows on 2026-12-24.

- [x] Nothing plays or downloads before Play, also after a reload.
- [x] Three loops together, repeated mute, fast switching of mixes and fast Play and Stop. Never more than one source for each sound.
- [x] The loops join without a jump, measured on the decoded files.
- [x] One file fails: the others play, the timer continues and Try again works.
- [x] Two tabs, blocked storage, a read-only tab and settings of versions 1 and 2.
- [x] All sizes above, plus 320×640 and 1024×768.
- [x] Listen to all three in the application on headphones, including where the loops join. Reported by the owner.
- [ ] Listen on a real phone with its screen locked.

## Tasks, notes and backup checklist

Run by scripts against the production build in Edge on Windows on 2026-12-24.

- [x] Add, edit, complete, reopen, move, archive, restore and delete a task with the mouse and the keyboard. Drag between and inside columns.
- [x] An intention saved by an older version becomes a task and stays chosen.
- [x] Start from typed text, from a suggestion and from the board. Mark done after a session.
- [x] A note is saved after a pause, when it is left and when its window closes. Text typed as HTML stays text.
- [x] Two tabs change one note: both versions are kept.
- [x] Writing fails: the text stays, the browser asks before closing, and Try again saves everything.
- [x] Record a session, archive its task and restore the backup in a fresh profile. Damaged and newer files and a failed write change nothing.
- [x] All sizes above, plus 320×640, 768×1024, 1024×768 and 1280×720, also with 300 tasks and 200 long notes.
- [x] The board and an open note do not change while the timer ticks.
- [ ] Drag and use the card menu on a real touch device.

## Workspaces checklist

Run by scripts against the production build in Edge on Windows on 2026-12-25.

- [x] Create a workspace from Blank and from an example, rename, duplicate and delete it with the mouse and the keyboard.
- [x] Switch between workspaces. Each one brings back its scene, lengths, sounds, tasks, notes and open windows, also after a reload.
- [x] Switch during a session, after it and during its break. Time, task, credit and Mark done stay with the owner. The next session belongs to the open workspace.
- [x] An open note is saved when another workspace opens, in the same tab and in another one.
- [x] Delete the open workspace, the last one and one with a running session. Save a copy first, fail to save it, and restore it.
- [x] Data and a backup from before workspaces open as Home.
- [x] Two tabs show the same workspace. A read-only tab has no switcher.
- [x] All sizes above, plus 320×640, 640×900, 768×1024, 1023×500, 1024×768 and 1280×720, also with 30 workspaces and the longest name.
- [ ] Switch on a real touch device and with a screen reader.

## Music checklist

Run by scripts against the production build on Windows on 2026-12-26. The rules were checked in Edge with stand-ins for the providers, and the real services in Edge and Chrome.

- [x] Nothing connects before a press, also after a reload.
- [x] Add a station, a video and a playlist. A known link is chosen and not repeated. An unsupported link keeps its text.
- [x] The example station starts in Edge and Chrome in less than 2 seconds and plays for more than a minute in Zen with a steady buffer.
- [x] Files: order, skip, a damaged one, only damaged ones, object URLs released, forgotten after a reload.
- [x] A video pauses when its window is hidden, collapsed or replaced, on the other page, in Zen, in a hidden tab and under a menu. It stays in Focus. Spotify plays on in a hidden tab.
- [x] Failures: a dead station, a video that cannot be embedded, a missing one, a silent Spotify, a blocked script. The timer and ambient sounds continue.
- [x] Switching sources and workspaces, removing a link in another tab, and two tabs never leave two players.
- [x] All sizes above, plus 320×640, 640×900, 768×1024, 1023×500, 1024×768 and 1280×720.
- [ ] Spotify with a signed-in account.
- [ ] A real phone, Safari and Firefox.

## Moving windows checklist

Run by scripts against the production build in Edge on Windows on 2026-12-26.

- [x] Open every tool. Each takes its usual place, a free one, or lies over the others in sight.
- [x] Move with a mouse and with emulated touch, by the title and by the handle. A window stays on the screen and off the dock. Escape during a drag puts it back.
- [x] Move with arrows, Shift and every item of the menu without a mouse. The new place is announced.
- [x] The dock opens a window, brings a covered one to the front and closes it. Escape closes the window with the focus and returns to the dock.
- [x] Places, order and open windows return after a reload, after switching workspaces and in a copy of a workspace.
- [x] Change the size of the browser down to a phone and back. Nothing is lost.
- [x] A player stays in front, and its frame does not load again when windows move or change their order. In Focus the timer and the player keep their places.
- [x] Settings and backups from before open windows open with their one tool.
- [x] Two tabs, a notice, blocked storage and a read-only tab.
- [x] All sizes above, plus 1024×560, 1024×768, 1280×720 and 2560×1440. Layouts without moving behave as before.
- [ ] Move windows on a real touch screen and with a screen reader.

## Later releases

Block a media request during a session. Switch providers rapidly. For optional sync, attempt cross-account reads and writes in disposable fixtures and verify access is denied.

Record browser, OS, viewport, task ID, steps, expected and actual results in [Status](STATUS.md). Distinguish automated, manual and untested scenarios. Aim to cover Chromium and WebKit before the pilot, then Firefox before v1.0.
