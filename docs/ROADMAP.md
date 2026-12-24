# Flow implementation roadmap

Read [Status](STATUS.md) before choosing work. The baseline is an existing Next.js project. Keep the current scaffold. Each checkbox is a reviewable outcome. Split large tasks into smaller changes while retaining the parent ID.

**First target** M0 → M1 → M2 → M3. Stop adding scope until a complete focus session works. For every task, inspect current behavior, implement the smallest useful change, verify it against [Testing](TESTING.md), then record evidence. Check a box only when its outcome is verified. Close a milestone only when its exit condition holds.

## M0 · Establish a reproducible baseline

**Requires** Start here

- [ ] **M0.1** Inspect the branch, diff, tracked files, package manager, Node version, installed dependencies and CI. Run lint, typecheck and build. Record exact failures and environment constraints before fixing anything.
- [ ] **M0.2** Reconcile npm and pnpm lockfiles. Check consumers, verify a frozen pnpm install in a clean checkout and document the canonical workflow. Keep any approved removal isolated.
- [ ] **M0.3** Introduce a minimal TypeScript unit runner such as Vitest, a non-watch test script and a smoke test for a real pure helper. Verify the test directory is linted or document the gap.
- [ ] **M0.4** Extend PR checks to cover lint, typecheck, unit tests and build. Match the supported Node and pnpm versions. Keep this local release free of database services.

**Exit condition** A fresh checkout has documented commands and green checks, or explicitly tracked external failures with owners. Never mark failed checks as passed.

## M1 · Build the workspace shell

**Requires** M0

- [ ] **M1.1** Replace the demo page with a responsive shell, timer region and compact dock. Reuse the button and theme provider. Keep browser APIs inside client boundaries.
- [ ] **M1.2** Define semantic color and spacing tokens, a static fallback and accessible focus styles. Audit the existing D shortcut so typing in fields never toggles the theme.
- [ ] **M1.3** Add a single editable intention, Focus view and a clear way back. Keep unbuilt controls hidden. Test keyboard navigation, 390 px mobile and 3440 px ultrawide.

**Exit condition** A user can enter an intention, hide distractions and return without losing text. No placeholder feature appears actionable.

## M2 · Ship a reliable timer

**Requires** M1

- [ ] **M2.1** Implement a pure interval state machine with injected time. Cover start, pause, resume, reset, expiry, short break and long break before wiring the UI.
- [ ] **M2.2** Bind the timer and duration settings. Derive display from the deadline. Update the document title and restore it on cleanup. Announce transitions without announcing each tick.
- [ ] **M2.3** Persist versioned preferences, intention, running or paused state and completed session IDs. Recover after reload, sleep and hidden tabs. Handle corrupted data and unavailable storage.
- [ ] **M2.4** Prevent duplicate completion in two tabs. Serialize writes, reconcile on visibility changes and offer a read-only secondary tab when safe coordination is unavailable.
- [ ] **M2.5** Add visible completion, optional user-enabled notifications and explicit break start. Confirm reset when progress exists. Verify denied permissions and muted devices.

**Exit condition** Run a real session plus accelerated boundary tests. Refresh, sleep and resume without time drift or duplicate credit. A user can finish a break and start again.

## M3 · Release v0.1 for daily use

**Requires** M2

- [ ] **M3.1** Add a typed scene catalog with Winter Bus Stop, Rocky Mountains and Forest Cabin. Record rights, dimensions and fallback colors. Load the active scene first.
- [ ] **M3.2** Implement independent rain, snow and off settings with adjustable intensity. Bound particle count, honor reduced motion and stop rendering in hidden tabs.
- [ ] **M3.3** Persist scene settings and add Zen mode with keyboard escape. Verify the timer is accessible over every image and a failed asset leaves controls usable.
- [ ] **M3.4** Run the v0.1 checklist, record device results and use the app for five focus sessions. Log friction and fix any data loss before expanding scope.

**Exit condition** The owner can work for a full session without signup, music integrations or a network request after the initial assets load. Verify this in an already open tab.

## M4 · Mix ambient sounds

**Requires** M3

- [ ] **M4.1** Prepare licensed rain, fireplace and wind loops with attribution, file size and loop points. Test transitions on headphones.
- [ ] **M4.2** Create one audio engine after user interaction. Add per-track gain, master volume, mute, fades and cleanup. Prevent duplicate sources after remount.
- [ ] **M4.3** Save named mixes with track levels. Restore silently and offer one explicit play action. Show individual failures without stopping other tracks.

**Exit condition** Mix three tracks, mute, switch presets and reload. No doubled playback, surprise audio or leaked sources.

## M5 · Turn intentions into tasks and notes

**Requires** M3, independent of M4

- [ ] **M5.1** Add local task create, edit, complete and archive actions. Migrate an existing intention without erasing it. Link a session to a task ID at start.
- [ ] **M5.2** Add Backlog, In Progress and Done. Persist ordering. Provide move buttons alongside drag and drop. Keep completed session history when a task is archived.
- [ ] **M5.3** Add plain-text notes, autosave status and recovery after failed writes. Introduce Markdown preview only with safe rendering.
- [ ] **M5.4** Test export and import of versioned local data. Preview counts, reject invalid backups and preserve current data on failure.

**Exit condition** Reorder tasks, record a session, archive its task and restore a backup in a fresh browser profile. Notes and historical totals survive.

## M6 · Release v0.2 with reusable workspaces

**Requires** M4 and M5

- [ ] **M6.1** Create, rename, duplicate and delete workspaces. Store scene, mix, timer defaults and panel preferences. Keep tasks and notes scoped by workspace ID.
- [ ] **M6.2** Add Coding, Study and Reading examples with editable defaults. Switching during focus keeps the running interval and its original task owner intact.
- [ ] **M6.3** Protect the last workspace. Preview affected records before deletion and offer export. Test missing media and stale preset references.

**Exit condition** Switch between Study and Coding in one action. Returning restores the correct tasks, notes and preferences with no cross-workspace session credit.

## M7 · Add music sources incrementally

**Requires** M6

- [ ] **M7.1** Define provider capabilities and a single active music source. Keep ambient controls independent where permitted. Model loading, blocked, unsupported and failed states.
- [ ] **M7.2** Start with a permitted HTTPS radio stream and user-selected local files. Test unavailable stations, format errors and object URL cleanup.
- [ ] **M7.3** Review current YouTube embed rules. Implement a visible official player for supported links. Pause before hiding it or entering Zen. Test embedding disabled.
- [ ] **M7.4** Check Spotify access, account limits and playback requirements. Prefer the simplest approved integration. If unavailable, offer an external link and record the limitation.
- [ ] **M7.5** Verify source switching stops previous playback, disconnect clears provider state and provider failures leave focus timing untouched.

**Exit condition** Every exposed source passes its own smoke test. Document deferred sources explicitly. Never make a provider account mandatory for the timer.

## M8 · Release v0.3 and validate with friends

**Requires** M6, M7 optional

- [ ] **M8.1** Aggregate completed focus records by local day, week, task and workspace. Define day attribution by completion time. Exclude breaks, resets and duplicates.
- [ ] **M8.2** Add a simple history list and weekly totals with an accessible text view. Verify midnight, timezone and daylight-saving fixtures before adding a heatmap.
- [ ] **M8.3** Prepare a private pilot build when authorized. Give two friends the same tasks from the product brief. Collect feedback voluntarily and rank defects by impact.

**Exit condition** Known fixtures match visible totals. Record pilot evidence separately from automated tests. Decide whether users actually need cross-device sync.

## M9 · Optional cloud sync

**Requires** M8 and a confirmed sync need

- [ ] **M9.1** Write an architecture decision covering identity, hosting cost, retention, export, deletion and conflicts. Document API and database contracts before migrations.
- [ ] **M9.2** Add sign-in without removing guest mode. Scope server reads and writes to the authenticated owner. Use a disposable database for isolation tests.
- [ ] **M9.3** Implement explicit local import with preview, stable IDs, retries and transactional deduplication. Keep the local copy until verified.
- [ ] **M9.4** Add revision checks, deletion markers and a conflict UI for concurrent note edits. Test offline updates, sign-out, revoked sessions and account switching.

**Exit condition** Two accounts cannot access each other's data. Repeated imports are idempotent. Divergent notes remain recoverable. Skip this track for a local-only release.

## M10 · Release v1.0

**Requires** M8 plus any enabled optional track

- [ ] **M10.1** Run the release matrix. Profile a full session, fix leaks and verify keyboard, reduced motion, layout, export and recovery.
- [ ] **M10.2** Document supported browsers, storage limitations, asset credits, provider availability and known issues. Update README with actual screenshots and working commands.
- [ ] **M10.3** Prepare a release candidate, migration backup and rollback procedure. Publish only on request. Smoke-test the deployed URL and record the outcome.

**Exit condition** No unresolved timer or data-loss defects. Every advertised feature has evidence. Downgrades cannot overwrite newer local data.

## Backlog after validation

- Expand the scene collection with Rainy Tokyo, Calgary Downtown, Space Station, Cozy Workspace and Japanese Countryside. Prioritize based on pilot choices.
- Try fog, leaves, fireflies and day/night variants within the established rendering budget.
- Consider movable panels, subtasks, estimates, stopwatch, automatic cycles, a command palette and installable offline support individually.
- Public presets should contain allowlisted presentation settings only. Shared rooms, synced timers and native companions each need separate scoping.
