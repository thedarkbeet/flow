# Project handoff

## Current status

- Project phase: Development
- Active milestone: M8, history and pilot. M0 to M7 and MW are done
- Next task: the owner reviews the history screens for M8.2, then its interface
- Implementation status: v0.1 is complete. After it, ambient sounds with saved mixes, a task board, notes, backup, workspaces, music and movable windows

## Current objective

Show history and totals. The totals of M8.1 are done in lib/history/ and are not visible yet. The screens for M8.2 are on the canvas as a proposal, and its interface waits for approval. M8.3 starts only when the owner says so.

The project has been initialized with Next.js, TypeScript,
Tailwind CSS and shadcn/ui. The workspace is in components/workspace/, scenes in components/scenes/ and lib/scenes/,
the timer in lib/timer/, sounds in lib/audio/, music in lib/music/, tasks in lib/tasks/, notes in lib/notes/, workspaces in lib/workspaces/, window places in lib/windows/, totals of sessions in lib/history/ and saving in lib/storage/.

## Design handoff

Read this before implementing or changing the design.

**Canvas.** [Flow: visual directions](https://claude.ai/artifact/UD6a7rbDQkaRBvqtVmcrow), private to the owner. Edit this canvas and do not create another. Page Round 9 holds the proposed history. Page Round 8 holds the approved movable windows. Pages Round 6, Round 5, Round 4, Round 3 and Round 2 hold the approved screens, page Round 7 holds the approved music screens, and page Round 1 is the record. The canvas holds the only durable source of the screens, so read its files before changing them. The owner may have edited or commented on it.

| Screen | File under project/ |
| --- | --- |
| Workspace, session running | D1-workspace.dc.html |
| Workspace, scene window open | D2-scene-window.dc.html |
| Focus, paused, bright scene | D3-focus-paused.dc.html |
| Ultrawide, tasks and sounds, v0.2 study | D4-ultrawide-tools.dc.html |
| Phone, idle, scene sheet | D5-mobile-scene.dc.html |
| Idle, settings open | E1-idle-settings.dc.html |
| Reset confirmation | E2-reset-confirm.dc.html |
| Session done | E3-focus-complete.dc.html |
| Short break running | E4-break-running.dc.html |
| Break is over | E5-break-complete.dc.html |
| Zen, controls hidden | E6-zen.dc.html |
| Zen, controls shown | E7-zen-controls.dc.html |
| Loading, long duration, long break, collapsed, no intention, hidden | E8-timer-states.dc.html |
| Tokens and component states | F1-tokens-components.dc.html |
| Storage unavailable, second tab, scene failed | F2-not-saved, F3-second-tab, F4-scene-failed |
| Other notices | F5-other-notices.dc.html |
| Changing modes, working prototype | F6-modes.dc.html |
| Phone: running, settings, Focus, Zen, done, not saved | G1 to G6 |
| Tablet upright and sideways | G7, G8 |
| Short window or 200% zoom | G9, G10 |
| Sounds: window, other states, phone | H1 to H3 |
| Tasks board, notes, task in the timer, states of both, backup | I1 to I6 |
| Tasks and notes on a phone, a tablet and in a short window | J1 to J6 |
| Choices: phone dock, notes side by side | K1, option A chosen. K2, not chosen |
| Workspaces: switcher, switching in a session, window, other states | L1 to L6 |
| Workspaces: phone, tablet, short window | N1 to N9 |
| Choices: place of the switcher, phone dock | P1 and P2, option A chosen in both |
| Music: station, video, Focus, other states | Q1 to Q4 |
| Music: phone, tablet, short window | R1 to R7 |
| Choice: place of music | S1, option A chosen |
| Spotify and the link field | T1 to T5 |
| Movable windows: usual and own places, moving, states, Focus, small laptop, prototype | U1 to U7 |
| History, proposed: by day, by task, other states | V1 to V3 |
| History, proposed: phone, tablet, small laptop, short window | W1 to W6 |
| Choice, open: place of history | X1 |

**Style.** These screens are approved: D1 to D5, E1 to E8, F1 to F6, G1 to G10, H1 to H3, I1 to I6, J1 to J6, L1 to L6 and N1 to N9. Decisions and values are in [Design](DESIGN.md). The grips of the D4 study return in U1 to U7, which are approved.

**Next.** Final scene art replaces the placeholders, see [Scene art](DESIGN.md#scene-art).

Decided by the owner: studies of notes, workspaces, music and history wait until v0.1 is released. v0.1 has static scenes, and layered scenes wait until after it.

**Git.** The owner allows edits, commits, pushes and pull requests for this work. Pull requests go to main and only the owner merges them.

## Next tasks

- [x] Try Spotify with a signed-in account. The owner did this on 2026-12-26 and it works.
- [ ] Try music on a real phone.
- [ ] Move windows on a real touch screen.
- [ ] Before a public release, settle the open risk of the Spotify widget terms, see [Security](SECURITY.md#music-providers).
- [ ] Check by hand what scripts could not, listed in the log entry of M6.1 to M6.3.
- [ ] MD.1: the owner has not commented on the [Design brief](DESIGN_BRIEF.md) itself. Later decisions replaced its open questions, so this does not block M3.

## Session entry point

Read the following documents before making significant changes:

- [Contributor Guide](../AGENTS.md)
- [Product Vision](VISION.md)
- [Product Requirements](PRODUCT.md)
- [Design brief](DESIGN_BRIEF.md) and [Design](DESIGN.md)
- [Technology Stack](TECH_STACK.md)
- [Roadmap](ROADMAP.md)

Inspect the current repository state and verify assumptions
before proceeding.

Do not implement entries marked Open or Proposed in Design.

## Open questions

- History, see [Design](DESIGN.md#history): where it opens (X1) and the first day of the week. Recommended are the button in the timer and Monday.
- Flow is the working name from package.json. Confirm public branding before publishing.
- Winter Bus Stop is the default scene. An original 3D render stands in for it, and two free photos stand in for the others. The owner will create the final art.
- The owner wants layered scenes with switchable details, such as a passing train. The proposed model is in [Design](DESIGN.md#layered-scenes). Review it after v0.1.

## Session log

Preflight inspected the manifest, tracked paths, starter page, lint workflow and existing agent instructions. No installation, build or feature tests were performed.

### 2026-12-24 · MD.1 · partial

- Added the MD milestone, DESIGN_BRIEF.md and DESIGN.md. Updated references in README, AGENTS, Product and Roadmap. No application code or configuration changed.
- Checks: relative links and heading anchors verified. Lint, typecheck and build were not run because only documentation changed.
- Remaining: the owner has not commented on the brief itself.
- Next: MD.2.

### 2026-12-24 · MD.2 · partial

- Built screen 1 (workspace, running session, 1440×900) for Clear Air, Same World and Window Desk on the [design canvas](https://claude.ai/artifact/UD6a7rbDQkaRBvqtVmcrow). Recorded who produces scene art and a proposed layered scene model in Design.
- Checks: rendered each screen at 1440×900 in Edge and inspected it. Contrast over the scene was judged by eye, not measured.
- Remaining: screens 2 to 4 wait for the owner's review.
- Next: apply feedback, then build screen 2 over the bright scene.

### 2026-12-24 · MD.3 · partial

- Recorded the hybrid direction, realistic scenes and no brand references. Built five round 2 screens on the [design canvas](https://claude.ai/artifact/UD6a7rbDQkaRBvqtVmcrow): workspace, scene window, paused Focus, ultrawide with tools, and phone. Layered scenes are postponed until the interface design is approved.
- Checks: rendered every screen in Edge. Measured contrast of text placed on scenes at the worst pixel: at least 4.7:1 for small text and 4.3:1 for the timer. The evening placeholder had to be darkened to reach this.
- Remaining: Vision still describes pixel art and The Beet brand identity, which contradicts these decisions.
- Next: apply feedback on round 2, then design the remaining timer states and Zen.

### 2026-12-24 · MD.3 · partial, second pass

- Applied the owner's feedback to the five round 2 screens on the same canvas: soft translucent windows, a night city palette without peach, and the timer in its own window. Replaced the evening photo with an original Blender render of a winter bus stop. No application code changed.
- Checks: rendered every screen in Edge and inspected it. Calculated text contrast with pure white behind a window, the worst possible scene: at least 4.6:1 for all text. The screens were not opened in the canvas itself.
- Remaining: approval of the style. The remaining timer states, breaks and Zen have not been started.
- Next: apply feedback on the second pass, then design those states.

### 2026-12-24 · MD.3 · done, MD.5 · partial

- The owner approved D1 to D5 and postponed moving windows. Added eight screens to the canvas: idle with settings, reset, completion, breaks, Zen and a sheet of other timer states. Removed grips from the v0.1 screens and added a settings button to the timer. Updated Vision, Product, Roadmap and Design.
- Checks: rendered the new screens in Edge and inspected them. Calculated contrast of the break colors with pure white behind a window: at least 6.8:1. No application code changed.
- Remaining: the new screens are not approved. Storage, second tab and scene failure notices have no design yet.
- Next: MD.4, starting with the token list mapped to the shadcn/ui variables.

### 2026-12-24 · MD.5 · partial, owner review

- The owner approved E1 to E8, merged pull request 6 and wants to finish the design and move to development. Recorded the approvals and the order of the remaining work.
- Checks: lint. Documentation only.
- Remaining: how elements leave and return between Workspace, Focus and Zen, which moves to the transitions work in MD.6.
- Next: MD.4, starting with the token list mapped to the shadcn/ui variables.

### 2026-12-24 · MD.4, MD.6, MD.7, MD.8 · partial, awaiting review

- Added sixteen screens to the same canvas on a new page: tokens and states, notices, a working mode prototype, phone, tablet and short windows. Recorded them in Design as proposed. The owner postponed studies for later releases until after v0.1.
- Checks: rendered every screen in Edge and inspected it. Calculated contrast with pure white behind a window: at least 5.1:1 for text at rest. Ran F6 with the canvas runtime and scripted clicks: Focus, Zen, fading after 3 seconds, waking and leaving work. Documentation only in the repository.
- Remaining: owner approval. Keyboard paths, screen readers and real zoom can only be tested in the built application. The screens were not opened in the canvas itself.
- Next: apply the review, then M0.1.

### 2026-12-24 · MD.4 to MD.9 · done

- The owner approved F1 to F6 and G1 to G10. Marked the entries in Design as approved, ran the handoff checklist and aligned Product, Testing and Roadmap.
- Checks: lint. Documentation only.
- Remaining: icon style, layered scenes and the scene master size are still proposed. Accessibility needs testing in the application.
- Next: M0.1. Inspect versions, lockfiles and CI, then run lint, typecheck and build and record the results before fixing anything.

### 2026-12-24 · M0.1 · done

- Baseline recorded on main at 7354420, before any fix. Windows 11, Node 26.8.1, pnpm 12.30.1. CI uses Ubuntu with Node 22.x and runs lint only. The last pull request run passed.
- Checks: `pnpm lint`, `pnpm typecheck` and `pnpm build` each exited 0 with no warnings, both in the working copy and in a clean clone after `pnpm install --frozen-lockfile`. There was nothing to fix.
- Constraints: no test script exists. Fonts come from next/font/google, so a build needs network access when the font cache is empty. package-lock.json dates from the first commit and no longer matches package.json, and `npm ci` fails with it.
- Next: M0.2, remove the unused npm lockfile.

### 2026-12-24 · M0.2 to M0.4 · done

- Removed package-lock.json with the owner's approval. Nothing used it: CI, hooks and docs use pnpm, and the repository has no deployments or webhooks.
- Added Vitest, `pnpm test` and a test of `cn`. Moved @types/node from 20 to 22, which Vitest requires and which matches Node in CI. Recorded supported Node versions in `engines`. Pull requests now run lint, typecheck, test and build as separate jobs.
- Checks: all four exited 0 locally on Node 26.8.1.
- Remaining: `pnpm peers check` reports three ESLint plugins that do not list ESLint 10 yet and @vitest/eslint-plugin asking for TypeScript 6. Lint works, so no versions were changed.
- Next: M1.1. Read the installed Next.js guides, then replace the starter page with the shell.

### 2026-12-24 · M1.1 to M1.3 · done

- Replaced the starter page with the workspace shell in components/workspace/: timer window, dock, intention field and Focus. Added the approved tokens and Onest. Removed next-themes and the D shortcut with the owner's approval.
- Start, Reset, Scene, Zen and timer settings are absent because they do not work yet. The timer shows a fixed 25:00. The intention is kept in memory, so a reload clears it until M2.3.
- In Focus the intention stays an editable field, because the approved screens show it as plain text only once a session runs. The ultrawide type sizes come from screen D4.
- Checks: lint, typecheck, unit tests and build. A script drove the production build in Edge on Windows at 390×844, 820×1180, 1180×820, 1440×900, 1920×1080, 3440×1440 and 720×450: layout, Focus and back, collapse, hide, kept text, keyboard order, focus ring, Escape, the letter D, reduced motion and a clean console. All passed.
- Not tested: real browser zoom (720×450 stands in for 200%), screen readers, touch devices, WebKit and Firefox.
- Next: M2.1. Write the state table from Architecture as a pure reducer in lib/timer/ with injected time, tests T01, T02, T04 and T05 first.

### 2026-12-24 · M2.1 to M2.5 · done

- Added the timer in lib/timer/, saving and tab coordination in lib/storage/, and the approved states in components/workspace/: settings, reset confirmation, completion, breaks, loading, saving problems and the read-only tab. Notifications are off until the person turns them on, and contain no intention.
- The owner approved idb and fake-indexeddb, and postponed Zod to M5.4. [Architecture](ARCHITECTURE.md#persistence) describes how saving works.
- The design did not define the limits and steps of durations, what follows a skipped break, or notices in low windows. The choices are in Architecture and app/globals.css. "Not saved" is not shown while the timer is collapsed.
- Checks: lint, typecheck, 63 unit tests and build. Scripts drove the production build in Edge on Windows at 390×844, 820×1180, 1180×820, 1440×900, 1920×1080, 3440×1440 and 720×450 with a controlled clock: every timer state, sleep, reload, two tabs, blocked, failing and damaged storage, notification permissions, keyboard order, Escape and reduced motion. A real 5 minute session with a pause and two reloads, followed by a real 1 minute break, ended within 0.2 seconds of the deadline.
- Not tested: a system notification on screen (the scripts replaced the browser API), real sleep of a computer, a tab hidden for more than five minutes, screen readers, touch devices, WebKit and Firefox. Browsers on Android do not support this kind of notification, so the setting is absent there.
- Next: M3.1. Ask the owner how much of the [layered scenes](DESIGN.md#layered-scenes) belongs in v0.1, then define the scene catalog type and its fallback color.

### 2026-12-24 · M3.1 to M3.3 · done, M3.4 · partial

- Added the scene catalog in lib/scenes/, the images in public/scenes/, the backdrop and weather in components/scenes/, and the Scene window, Zen and the scene notice in components/workspace/. Settings moved to version 2, and data saved by M2 is migrated.
- The owner decided: static scenes in v0.1, the three placeholders from the canvas under their own names, and a master of 3840×2160 with a minimum of 3440×1440. Snowy valley is 3264×1836, because its original is not larger.
- The design did not define how notices share the corner with Scene, notices in Zen, or which window collapses on overlap. The choices are in [Design](DESIGN.md#notices). Weather is off by default, as on the idle screens.
- The worker that ends a session now loads with the page. Before, the first Start requested it from the network.
- Found and fixed while checking: a window kept its buttons in the tab order for a moment after it was hidden, so Tab in Zen could land on a hidden scene card.
- Checks: lint, typecheck, 89 unit tests and build. Scripts drove the production build in Edge on Windows at 390×844, 820×1180, 1180×820, 1440×900, 1920×1080, 3440×1440 and 720×450: scenes, weather, Zen with mouse, keyboard and emulated touch, failed images, reduced motion, hidden tabs, migration and all checks from M2. A session and a break ran offline in an open tab without a request. A real 5 minute session with a pause and two reloads, followed by a real 1 minute break, ended within half a second of the deadline. Text contrast, measured on the rendered pixels over all three scenes without weather at 1440×900 and 390×844, was at least 6.2:1. Twenty rounds through all modes left no extra listeners or nodes. Drawing 900 snowflakes at 3440×1440 took 0.2 ms a frame.
- Not tested: the owner's five sessions, a system notification on screen, real sleep of a computer, a tab hidden for more than five minutes, real browser zoom, screen readers, real touch devices, WebKit and Firefox.
- Next: M3.4. Start a real session with the usual work, then note here what got in the way.

### 2026-12-24 · M3.4 · done

- The owner reported the focus sessions as done, with no friction and no data loss. Nothing was changed.
- Not tested, carried over: a system notification on screen, real sleep of a computer, a tab hidden for more than five minutes, real browser zoom, screen readers, real touch devices, WebKit and Firefox.
- Next: M4.1.

### 2026-12-24 · M4.2 and M4.3 · done, M4.1 · partial

- Added the sound catalog, engine and mixes in lib/audio/, three loops in public/sounds/ and the Sounds window. Settings moved to version 3, and versions 1 and 2 are migrated. Scene and Sounds share components/workspace/tool-window.tsx.
- The owner approved H1 to H3 and chose attic rain, wood fire and winter wind, all CC0. Rain and wind were cut from the MP3 previews on Freesound, because the originals need an account. All three are 128 kbit/s MP3, 2.3 MB together.
- What the design did not define is listed in [Design](DESIGN.md#sounds).
- Found and fixed while checking: in a short window the dock could cover part of the Scene window when the timer was hidden.
- Checks: lint, typecheck, 121 unit tests and build. All browser scripts from M2 and M3 and new ones for sounds passed against the production build in Edge on Windows, see [Testing](TESTING.md#sounds-checklist). Text contrast in the Sounds window was at least 6.2:1 over all three scenes. A real 5 minute session with a pause and two reloads, followed by a real 1 minute break, ended within half a second of the deadline.
- Not tested: listening in the application itself, a phone with its screen locked, and everything carried over from M3.4.
- Next: M4.1. Play all three sounds on headphones for a few minutes. After that, study the task card and board for M5.1 on the design canvas.

### 2026-12-24 · M5 design · partial, awaiting review

- The owner merged M4 and has no remarks on it. Added fourteen screens for tasks, notes and backup to the same canvas on a new page. Approved screens were not changed. Recorded the proposal in [Design](DESIGN.md#tasks-and-notes). No application code changed.
- Checks: rendered every new screen in Edge and inspected it for cut text and overlaps. Contrast was not measured, because the screens use approved colors, except the solid menu.
- Remaining: owner approval and the choices in K1 and K2.
- Next: apply the review, then M5.1.

### 2026-12-24 · M4.1 · done

- The owner listened to rain, fireplace and wind in the application on headphones, including where the loops join, and had no remarks. M4 is closed.
- Checks: lint. Documentation only.
- Not tested, carried over: sound on a real phone with its screen locked, and everything carried over from M3.4.
- Next: the owner's answer on the design of round 5, then M5.1.

### 2026-12-24 · M5 design · done

- The owner approved I1 to I6 and J1 to J6 with all six recommendations: option A of K1, notes in the corner, deletion only from the archive, Mark done after a session, restoring as a full replacement and plain-text notes. Recorded in [Design](DESIGN.md#tasks-and-notes).
- Checks: documentation only. The canvas was not changed and has no comments.
- Next: M5.1.

### 2026-12-24 · M5.1 to M5.4 · done

- Added tasks in lib/tasks/, notes in lib/notes/, backup in lib/storage/backup.ts and their windows in components/workspace/. The database moved to version 2 and settings to version 4. A saved intention becomes a task in In Progress and stays chosen. An older Flow cannot open the new database.
- No new dependencies: cards are dragged with the browser API, and Zod was not needed. What the design did not define is listed in [Design](DESIGN.md#tasks-and-notes).
- Found and fixed while checking: on a tablet a long board covered the timer, counts of three digits made the board wider than its window, the longest dock touched the Scene window at 1024 px, and Start was hidden from screen readers while suggestions were open.
- Checks: lint, typecheck, 188 unit tests and build. All earlier browser scripts and new ones for tasks, notes and backup passed against the production build in Edge on Windows, see [Testing](TESTING.md#tasks-notes-and-backup-checklist). Text contrast, menus included, was at least 4.6:1 over all three scenes. A real 5 minute session with a pause and two reloads, followed by a real 1 minute break, ended within half a second of the deadline.
- Not tested, carried over: a system notification on screen, real sleep of a computer, a tab hidden for more than five minutes, real browser zoom, screen readers, real phones, sound with a locked screen, Safari and Firefox.
- Next: the owner reviews the pull request. Then study the workspace switcher for M6.1 on the design canvas.

### 2026-12-25 · M6 design · partial, awaiting review

- The owner merged pull request 13 with M5 and has no remarks on it. Added seventeen screens for workspaces to the same canvas on a new page. Approved screens were not changed, and the canvas has no comments. Recorded the proposal in [Design](DESIGN.md#workspaces). No application code changed.
- Checks: lint. Rendered every new screen in Edge and inspected it for cut text and overlaps. The phone dock was also measured at 320 px. Contrast was not measured, because the screens use approved colors. The screens were not opened in the canvas itself.
- Remaining: owner approval and the choices in P1 and P2. The timer keeps one count of sessions, and M6 needs one for each workspace.
- Next: apply the review, then M6.1.

### 2026-12-25 · M6 design · done

- The owner approved L1 to L6 and N1 to N9 with every recommendation: option A of P1 and P2, examples on request, duplicates without tasks and notes, a full backup before deletion, sessions kept, and one workspace for all tabs. Recorded in [Design](DESIGN.md#workspaces).
- Checks: lint. Documentation only.
- Next: M6.1, starting with the data and its migration.

### 2026-12-25 · M6.1 to M6.3 · done

- Workspaces are the first word in the dock. They can be created from Blank or an example, renamed, duplicated and deleted. Each one has its own scene, weather, sounds, lengths, session count, tasks, notes and open windows. A running session stays with its owner, and the timer leads back to it.
- Settings are at version 5, the timer at version 2 and the backup file at version 2. Everything from before belongs to Home, and older backups can be restored. No dependencies were added.
- Points that the design left open are listed in [Design](DESIGN.md#workspaces). One of them changes an earlier behavior: an open tool returns after a reload.
- Checks: lint, typecheck, 210 unit tests and build. Scripts drove the production build in Edge on Windows through the [workspaces checklist](TESTING.md#workspaces-checklist) and repeated the checks of the timer, scenes, sounds, tasks, notes, backup and storage, with a real five minute session and break. All passed. Two groups failed only while many ran at once: the tasks script passed twice alone, and the timer script had too strict a limit for the seconds of a break. Contrast is at least 4.5:1 except on the disabled Create and open button.
- Not tested: a notification on the screen, computer sleep, a tab hidden for over five minutes, real 200% zoom, screen readers, real phones, including sound with a locked screen, Safari and Firefox.
- Next: apply the review of M6.

### 2026-12-25 · M7 design · partial, awaiting review

- The owner merged pull request 14 with M6 and has no remarks on it. The owner chose M7 as the next milestone.
- Reviewed the rules of YouTube, Spotify and several radio stations and recorded them in [Security](SECURITY.md#music-providers). Added twelve screens for music to the same canvas on a new page. Approved screens were not changed, and the canvas has no comments. Recorded the proposal in [Design](DESIGN.md#music). No application code changed.
- Checks: lint. Rendered every new screen in Edge and inspected it for cut text and overlaps. The stream of the example station answered over https. Contrast was not measured, because the screens use approved colors. The screens were not opened in the canvas itself.
- Remaining: owner approval of the screens and of five points: the place of music (S1), own station addresses, YouTube with its pauses, Spotify as a link only, and files that are chosen again after a reload.
- Next: apply the review, then M7.1.

### 2026-12-25 · M7 design approved, M7.1 and M7.2 · partial

- The owner approved Q1 to Q4, R1 to R7, option A of S1 and the recommendations, and asked for an embedded Spotify player with a link field and a refresh button. Added T1 to T5 to the canvas for this. Recorded a possible conflict with the Spotify widget terms in [Security](SECURITY.md#music-providers).
- Added lib/music/ with link parsing, the list of links, the capabilities of each source and the player of stations and files. Settings moved to version 6, and older settings and backups are migrated. Nothing of this is visible yet. No dependencies were added.
- Checks: lint, typecheck, unit tests and build. The scripts for workspaces, storage, tasks, notes, sounds and the timer passed against the production build in Edge, also with settings of version 5. The player alone was run in Edge and Chrome with a live station, files, damaged files, a missing station and one that sends nothing.
- Found: headless Edge 159 starts live MP3 streams, the example station included, only after 47 to 58 seconds. Chrome starts them in less than 2, and Edge plays AAC and Ogg at once. The player now waits while data arrives. In a trial, reading the same streams through Media Source started them in Edge in less than 2 seconds. Add this with the Music page, for stations that allow cross-origin reading.
- Remaining: approval of T1 to T5, the interface, the YouTube and Spotify players. The delay in Edge was not checked in an ordinary window.
- Next: apply the review, then build the Music page.

### 2026-12-25 · M7 design · done

- The owner approved T1 to T5: the embedded Spotify player and the link field. T1 to T5 replace Add a link and its form where Q1, Q2, Q4 and R1 to R7 still show them.
- Checks: lint. Documentation only.
- Next: M7.1 and M7.2. Write a hook that owns the player of lib/music/player.ts above the windows, as hooks/use-sounds.ts does for sounds.

### 2026-12-25 · M7.1 to M7.4 · partial, preparation only

- No application code changed. Checked the provider interfaces before building the Music page.
- Names: oEmbed of YouTube and Spotify allows cross-origin reading. A missing Spotify playlist answers 404 without that permission, so it looks like a network error. A missing YouTube video answers 400. The example station allows cross-origin reading, so it can use Media Source.
- YouTube: errors 101 and 150 mean that embedding is not allowed, 100 that the video is missing or private, 153 that the referrer is missing. `onAutoplayBlocked` tells when the browser refused to play. An automatic start is allowed only while more than half of the player is visible.
- Spotify: the iFrame API documents `ready`, `playback_started` and `playback_update`, but no error event, so a player that does not open has to be found by a time limit. `createController` documents no theme option.
- Checks: lint. The players themselves were not run.
- Next: M7.1 and M7.2. Write hooks/use-music.ts on the model of hooks/use-sounds.ts, then split the Sounds window into Ambient and Music.

### 2026-12-26 · M7.1 to M7.5 · done, awaiting review

- The Sounds window has a second page, Music: stations, own files, YouTube and Spotify, with a link field and a refresh button. One source plays at a time, beside ambient sounds. [Architecture](ARCHITECTURE.md#music) describes the parts. The data format did not change, and no dependencies were added.
- Points that the design left open are listed in [Design](DESIGN.md#spotify-and-the-link-field). One narrows an approved rule: switching workspaces does not connect to YouTube or Spotify by itself.
- Live MP3 stations are read through Media Source. In headless Edge the example station started in 1.4 seconds instead of about 50.
- Found and fixed while checking: windows that overlapped only after their opening movement were not noticed, and in Focus the timer did not make room.
- Checks: lint, typecheck, 287 unit tests and build. Scripts drove the production build through the [music checklist](TESTING.md#music-checklist) and repeated the checks of the timer, scenes, sounds, tasks, notes, storage and workspaces. All passed. Contrast is at least 4.5:1, apart from list rows that were scrolled partly out of sight and could not be measured. A real five minute session with a pause and reloads, and its break, ended within half a second of the deadline.
- Not tested: Spotify with an account, an ordinary Edge window, a notification on the screen, computer sleep, a tab hidden for over five minutes, real 200% zoom, screen readers, real phones, Safari and Firefox.
- Next: apply the review of M7, then M8.1.

### 2026-12-26 · MW.1 · done

- The owner merged M7, confirmed that Spotify works with an account, and moved movable windows ahead of M8. Several tools may be open at once.
- Added page Round 8 to the canvas: U1 to U7, with a working prototype in U7. The rules are in [Design](DESIGN.md#moving-windows). The owner approved all of it. No application code changed.
- Checks: every screen was rendered for overflow. A script drove the prototype in Edge: dragging, the edges and the dock, order, the dock buttons, the menu, the keyboard and Escape.
- Next: MW.2. Start with the format of open windows in lib/workspaces/workspaces.ts.

### 2026-12-26 · MW.2 to MW.4 · done

- Several tools stay open, and every window moves with a pointer, a menu and the keyboard. Each workspace saves its open windows, their order and places in settings version 7. Older settings and backups are migrated. Players stay in front, and Focus keeps the places. Points chosen while building are in [Design](DESIGN.md#moving-windows).
- Checks: lint, typecheck, 320 unit tests and build. Scripts ran every checklist of [Testing](TESTING.md) that they cover against the production build in Edge, about 1,580 checks in 78 parts at all sizes, with contrast, and YouTube, Spotify, radio and files with the real services in Edge and Chrome. A real focus session and break ran on a real clock. One old check failed now and then because it read the digits and the tab title in two steps. It now reads both at once and passed five runs in a row.
- After a very fast swipe, Chromium ignores the next tap. A page without Flow does the same.
- Remaining: a real touch screen, Safari, Firefox, screen readers, browser zoom at 200%, sleep of the computer and a tab hidden for more than 5 minutes.
- Next: M8.1. Group completed sessions by local day in a pure function with tests for midnight and daylight saving.

### 2026-12-27 · M8.1 · done, M8.2 design · partial, awaiting review

- Added lib/history/ with local days, weeks and totals by day, week, task and workspace. Nothing in the application uses it yet, so its behavior did not change. No dependencies were added.
- Added page Round 9 to the canvas: V1 to V3, W1 to W6 and the choice X1. Approved screens were not changed, and the canvas has no comments. The proposal is in [Design](DESIGN.md#history).
- Checks: lint, typecheck, 352 unit tests and build. Every new screen was rendered in Edge and inspected for cut text and overlaps. Contrast was not measured, because the screens use approved colors. The screens were not opened in the canvas itself. Browser scripts were not run, because the application did not change.
- Remaining: approval of the screens, the place of history and the first day of the week.
- Next: apply the review, then M8.2. Start with reading completed sessions through lib/storage/repository.ts and flow-store.ts.

Append one dated entry per meaningful handoff. Keep the current milestone and next task at the top accurate.

```md
### YYYY-MM-DD · task ID · done / partial / blocked

- Behavior and files changed
- Checks run and outcomes
- Remaining risk or blocker
- Next task and first concrete action

```
