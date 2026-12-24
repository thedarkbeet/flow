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

T01, T02, T04 and T05 are in lib/timer/timer.test.ts. T03, T06, T07 and T08 are in lib/storage/, against fake-indexeddb. T07 covers the duration, and the workspace part waits for M6. T09 and T10 belong to later milestones.

## v0.1 browser checklist

- [ ] On a clean profile, start without signup, set an intention and pause with the keyboard.
- [ ] Type the letter D into an input. Confirm no global shortcut fires.
- [ ] Reload running and paused states. Background the tab and return. Verify the title and remaining time.
- [ ] Test a real focus cycle and short break. Deny notifications. Completion stays visible.
- [ ] Switch scenes and weather repeatedly. Simulate a failed image. Disable motion and verify rendering stops.
- [ ] Check 390×844, 820×1180, 1180×820, 1440×900, 1920×1080 and 3440×1440, plus a short 720×450 window. Test zoom at 200%, visible focus, keyboard escape and contrast.
- [ ] Inspect a production build for hydration warnings, repeated timers and detached listeners.

## Later releases

Test three simultaneous ambient loops and repeated mute/unmute. Block a media request during a session. Switch providers rapidly. Archive an active task, restore a backup in another profile and compare totals. Test two workspaces with identically named tasks. For optional sync, attempt cross-account reads and writes in disposable fixtures and verify access is denied.

Record browser, OS, viewport, task ID, steps, expected and actual results in [Status](STATUS.md). Distinguish automated, manual and untested scenarios. Aim to cover Chromium and WebKit before the pilot, then Firefox before v1.0.
