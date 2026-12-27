# Flow implementation roadmap

Read [Status](STATUS.md) before choosing work. The baseline is an existing Next.js project. Keep the current scaffold. Each checkbox is a reviewable outcome. Split large tasks into smaller changes while retaining the parent ID.

**First target** M0 and MD in parallel → M1 → M2 → M3. Stop adding scope until a complete focus session works. For every task, inspect current behavior, implement the smallest useful change, verify it against [Testing](TESTING.md), then record evidence. Check a box only when its outcome is verified. Close a milestone only when its exit condition holds.

## M0 · Establish a reproducible baseline

**Requires** Start here

- [x] **M0.1** Inspect the branch, diff, tracked files, package manager, Node version, installed dependencies and CI. Run lint, typecheck and build. Record exact failures and environment constraints before fixing anything.
- [x] **M0.2** Reconcile npm and pnpm lockfiles. Check consumers, verify a frozen pnpm install in a clean checkout and document the canonical workflow. Keep any approved removal isolated.
- [x] **M0.3** Introduce a minimal TypeScript unit runner such as Vitest, a non-watch test script and a smoke test for a real pure helper. Verify the test directory is linted or document the gap.
- [x] **M0.4** Extend PR checks to cover lint, typecheck, unit tests and build. Match the supported Node and pnpm versions. Keep this local release free of database services.

**Exit condition** A fresh checkout has documented commands and green checks, or explicitly tracked external failures with owners. Never mark failed checks as passed.

## MD · Design & Visual Direction

**Requires** Start here, runs in parallel with M0

Design v0.1 completely. Structural studies for later releases wait until v0.1 is released. Follow the rounds in the [Design brief](DESIGN_BRIEF.md) and record approvals in [Design](DESIGN.md). The owner makes every creative decision. This milestone changes no application code.

- [ ] **MD.1** Prepare the design brief, kickoff prompt and reference list. The owner reviews them and corrects anything that misrepresents the product.
- [x] **MD.2** Explore three distinct visual directions in Claude Design with the same screen and content. The owner chose a hybrid after the first screen. The bright scene check moved to MD.3.
- [x] **MD.3** Review the directions side by side. Select one or define a hybrid, and record the reason. Decide the theme model, brand presence and who produces the scene art.
- [x] **MD.4** Develop the design system: color, type, spacing, shape, elevation and motion tokens, mapped to the existing shadcn/ui variables, plus core component states.
- [x] **MD.5** Design the main workspace with Workspace, Focus and Zen modes, every timer state and the scene picker.
- [x] **MD.6** Design widgets and interactions: panels, dock, settings, confirmations, notices and transitions. Studies for sounds, notes, workspaces, music and history are postponed until after v0.1.
- [x] **MD.7** Complete responsive v0.1 layouts for mobile, tablet, laptop, desktop and 3440×1440 ultrawide.
- [x] **MD.8** Verify contrast over dark and bright scenes, focus visibility, keyboard paths, touch targets, 200% zoom and reduced motion. Fix failures in the design.
- [x] **MD.9** Run the review and handoff checklist in Design. Record approved decisions, reconcile Product and Testing, and list what M1 implements first.

**Exit condition** The owner has approved the direction, tokens and v0.1 screens in Design, and M1 can start without inventing visual decisions. Final scene artwork is not required, but its source and format are decided.

## M1 · Build the workspace shell

**Requires** M0 and MD

- [x] **M1.1** Replace the demo page with a responsive shell, timer region and compact dock. Reuse the button and theme provider. Keep browser APIs inside client boundaries.
- [x] **M1.2** Implement the approved color and spacing tokens from [Design](DESIGN.md), a static fallback and accessible focus styles. Audit the existing D shortcut so typing in fields never toggles the theme.
- [x] **M1.3** Add a single editable intention, Focus view and a clear way back. Keep unbuilt controls hidden. Test keyboard navigation, 390 px mobile and 3440 px ultrawide.

**Exit condition** A user can enter an intention, hide distractions and return without losing text. No placeholder feature appears actionable.

## M2 · Ship a reliable timer

**Requires** M1

- [x] **M2.1** Implement a pure interval state machine with injected time. Cover start, pause, resume, reset, expiry, short break and long break before wiring the UI.
- [x] **M2.2** Bind the timer and duration settings. Derive display from the deadline. Update the document title and restore it on cleanup. Announce transitions without announcing each tick.
- [x] **M2.3** Persist versioned preferences, intention, running or paused state and completed session IDs. Recover after reload, sleep and hidden tabs. Handle corrupted data and unavailable storage.
- [x] **M2.4** Prevent duplicate completion in two tabs. Serialize writes, reconcile on visibility changes and offer a read-only secondary tab when safe coordination is unavailable.
- [x] **M2.5** Add visible completion, optional user-enabled notifications and explicit break start. Confirm reset when progress exists. Verify denied permissions and muted devices.

**Exit condition** Run a real session plus accelerated boundary tests. Refresh, sleep and resume without time drift or duplicate credit. A user can finish a break and start again.

## M3 · Release v0.1 for daily use

**Requires** M2

- [x] **M3.1** Add a typed scene catalog with Winter Bus Stop, Evening lake and Snowy valley. Rocky Mountains and Forest Cabin replace the two photos when the owner's art is ready. Record rights, dimensions and fallback colors. Load the active scene first.
- [x] **M3.2** Implement independent rain, snow and off settings with adjustable intensity. Bound particle count, honor reduced motion and stop rendering in hidden tabs.
- [x] **M3.3** Persist scene settings and add Zen mode with keyboard escape. Verify the timer is accessible over every image and a failed asset leaves controls usable.
- [x] **M3.4** Run the v0.1 checklist, record device results and use the app for five focus sessions. Log friction and fix any data loss before expanding scope.

**Exit condition** The owner can work for a full session without signup, music integrations or a network request after the initial assets load. Verify this in an already open tab.

## M4 · Mix ambient sounds

**Requires** M3

- [x] **M4.1** Prepare licensed rain, fireplace and wind loops with attribution, file size and loop points. Test transitions on headphones.
- [x] **M4.2** Create one audio engine after user interaction. Add per-track gain, master volume, mute, fades and cleanup. Prevent duplicate sources after remount.
- [x] **M4.3** Save named mixes with track levels. Restore silently and offer one explicit play action. Show individual failures without stopping other tracks.

**Exit condition** Mix three tracks, mute, switch presets and reload. No doubled playback, surprise audio or leaked sources.

## M5 · Turn intentions into tasks and notes

**Requires** M3, independent of M4

- [x] **M5.1** Add local task create, edit, complete, archive and restore actions, and permanent deletion from the archive. Migrate an existing intention without erasing it. Link a session to a task ID at start.
- [x] **M5.2** Add Backlog, In Progress and Done. Persist ordering. Provide move buttons alongside drag and drop. Keep completed session history when a task is archived.
- [x] **M5.3** Add plain-text notes, autosave status and recovery after failed writes. Markdown preview waits until it is needed.
- [x] **M5.4** Test export and import of versioned local data. Preview counts, reject invalid backups and preserve current data on failure.

**Exit condition** Reorder tasks, record a session, archive its task and restore a backup in a fresh browser profile. Notes and historical totals survive.

## M6 · Release v0.2 with reusable workspaces

**Requires** M4 and M5

- [x] **M6.1** Create, rename, duplicate and delete workspaces. Store scene, mix, timer defaults and panel preferences. Keep tasks and notes scoped by workspace ID.
- [x] **M6.2** Add Coding, Study and Reading examples with editable defaults. Switching during focus keeps the running interval and its original task owner intact.
- [x] **M6.3** Protect the last workspace. Preview affected records before deletion and offer export. Test missing media and stale preset references.

**Exit condition** Switch between Study and Coding in one action. Returning restores the correct tasks, notes and preferences with no cross-workspace session credit.

## M7 · Add music sources incrementally

**Requires** M6

- [x] **M7.1** Define provider capabilities and a single active music source. Keep ambient controls independent where permitted. Model loading, blocked, unsupported and failed states.
- [x] **M7.2** Start with a permitted HTTPS radio stream and user-selected local files. Test unavailable stations, format errors and object URL cleanup.
- [x] **M7.3** Review current YouTube embed rules. Implement a visible official player for supported links. Pause before hiding it or entering Zen. Test embedding disabled.
- [x] **M7.4** Check Spotify access, account limits and playback requirements. Prefer the simplest approved integration. If unavailable, offer an external link and record the limitation.
- [x] **M7.5** Verify source switching stops previous playback, disconnect clears provider state and provider failures leave focus timing untouched.

**Exit condition** Every exposed source passes its own smoke test. Document deferred sources explicitly. Never make a provider account mandatory for the timer.

## MW · Movable windows

**Requires** M7. The owner moved it from the backlog ahead of M8 on 2026-12-26

- [x] **MW.1** Design moving and several open windows on the canvas. The owner approves the screens and the rules in [Design](DESIGN.md#moving-windows).
- [x] **MW.2** Let several tools stay open. Save the open windows, their order and places for each workspace, with a migration of settings and backups.
- [x] **MW.3** Move windows with a pointer, the menu and the keyboard. Keep them on the screen and off the dock at every size.
- [x] **MW.4** Keep players in front and adapt Focus. Verify every layout, reload, switching workspaces and old backups.

**Exit condition** Every window can be placed without a mouse, none can get lost, and layouts without moving behave as before.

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
- Consider subtasks, estimates, stopwatch, automatic cycles, a command palette and installable offline support individually.
- Public presets should contain allowlisted presentation settings only. Shared rooms, synced timers and native companions each need separate scoping.
