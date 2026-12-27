# Product brief

This document defines the product requirements, user experience
and release boundaries for Flow.

For the long-term product direction, feature concepts and
design philosophy, see [Product Vision](VISION.md).
For approved visual decisions, see [Design](DESIGN.md).

Flow helps a person start a focused session quickly and return to the same environment later. The primary users are the owner and friends working independently. Sharing a URL to the app must never reveal the owner's notes.

## First session

1. Open the workspace without signing in. A readable 25:00 timer and Start button are immediately available.
2. Optionally type one intention such as “Finish the FortiGate HA lab”, or pick an open task. Typed text becomes a task on Start. Choose a scene or keep Winter Bus Stop.
3. Start. The remaining time and intention stay visible. Hide secondary controls while working. Pause, resume or reset deliberately.
4. At zero, show a persistent completion state. Starting a break is an explicit action by default.
5. Return tomorrow to the last scene, preferences and unfinished task.

## Release boundaries

| Release | User outcome                                                                                 | Deliberately deferred                         |
| ------- | -------------------------------------------------------------------------------------------- | --------------------------------------------- |
| v0.1    | Run a reliable focus and break cycle with a saved scene and intention                        | Accounts, remote media, boards                |
| v0.2    | Add ambient layers, notes, tasks and reusable workspaces                                     | Server persistence                            |
| v0.3    | Try approved providers and review local focus history with friends using independent devices | Collaborative rooms                           |
| v1.0    | Share a stable, accessible build with recovery instructions                                  | Optional cloud track unless required by users |

## Interaction rules

- Workspace shows the dock and selected panels. Focus keeps time and the active intention visible. Zen hides controls until pointer activity, keyboard focus or Escape. Never trap keyboard users.
- Windows open in usual places that follow the size of the browser. A person can collapse or hide any window, and the dock brings it back. In Focus and on a phone the timer can be collapsed but not hidden. On narrow screens show one panel at a time. From 1024 px wide and 560 px high, several tools can be open, and every window can be moved with a pointer, a menu or the keyboard. Each workspace remembers them.
- Use realistic atmospheric scenes, a readable timer, neutral surfaces and consistent contrast across scenes. Keep text out of background assets. Honor reduced motion and allow all effects to be disabled.
- Proposed defaults are 25 minutes of focus, 5 minutes of short break and 15 minutes of long break after four completed focus sessions. Durations are editable for the next interval.
- A reset discards the current interval after confirmation if progress exists. Skipping a break does not award focus credit.

## Pilot

Use Flow for five real sessions before expanding the board. Ask two friends to start, interrupt and resume a session without guidance. Record where they hesitated, whether they returned and what they missed. Prioritize lost work, unreliable time and confusing controls over new scenes. No tracking service is required.
