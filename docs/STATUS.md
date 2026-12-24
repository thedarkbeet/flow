# Project handoff

## Current status

- Project phase: Pre-development
- Active milestones: M0 — Establish a reproducible baseline, and MD — Design & Visual Direction, in parallel
- Next task: MD.4, design system
- Implementation status: Not started

## Current objective

Prepare the initial visual direction and design workflow
before implementing application features.

The project has been initialized with Next.js, TypeScript,
Tailwind CSS and shadcn/ui.

Core development tooling and project documentation are in place.

The design brief, its kickoff prompt and the design decision
document are drafted. The owner chose a hybrid of two directions.
Its first version is on the [design canvas](https://claude.ai/artifact/UD6a7rbDQkaRBvqtVmcrow).

## Design handoff

Read this first when continuing the design in a new session.

**Canvas.** [Flow: visual directions](https://claude.ai/artifact/UD6a7rbDQkaRBvqtVmcrow), private to the owner. Edit this canvas and do not create another. Page Round 2 is current, page Round 1 is the record. The canvas holds the only durable source of the screens, so read its files before changing them. The owner may have edited or commented on it.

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

**Style.** All screens, D1 to D5 and E1 to E8, are approved. Decisions and values are in [Design](DESIGN.md). Only the D4 study shows grips for moving windows, because moving is planned for a later release.

**Next.** Finish only what v0.1 needs, then start development:

1. MD.4: complete the tokens and the component states, mapped to the shadcn/ui variables.
2. MD.6: notices for failed storage, a second tab and a failed scene, plus transitions between modes.
3. MD.7: v0.1 layouts for tablet and phone. The phone has one screen so far.
4. MD.8 and MD.9: accessibility checks and the final review.
5. M0.1 to M0.4, then M1.

M0 does not depend on the design and can be done at any point before M1. Proposed, not yet confirmed by the owner: postpone the MD.6 studies of sounds, notes, workspaces, music and history until after v0.1. The final scene art is not needed before M3.

Render each new screen and check contrast before showing it.

**Git.** The owner allows edits, commits, pushes and pull requests for this work. Pull requests go from dev to main.

## Next tasks

- [x] Review the existing documentation and repository.
- [x] Review the product vision and requirements.
- [x] Introduce a dedicated design milestone.
- [x] Draft DESIGN_BRIEF.md and DESIGN.md with a review workflow.
- [ ] MD.1: the owner reviews the [Design brief](DESIGN_BRIEF.md), especially sections 10 and 13.
- [x] MD.3: the owner approved the direction and the window style.
- [ ] MD.4: complete the tokens and component states.
- [x] The owner approved screens E1 to E8.
- [ ] MD.6 to MD.9: finish the v0.1 part, see the design handoff above.
- [x] Update the pixel art and The Beet brand passages in Vision.
- [ ] M0.1: record the technical baseline. This can happen at any time.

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

Do not begin application UI implementation until the initial
visual direction has been reviewed and approved.

## Open questions

- Flow is the working name from package.json. Confirm public branding before publishing.
- Both lockfiles are tracked. Verify install and CI behavior before proposing cleanup.
- Confirm which artwork and audio can be distributed before bundling assets. A neutral fallback unblocks timer work.
- Winter Bus Stop is the default scene. An original 3D render stands in for it on the canvas. The owner will create the final art and the other v0.1 scenes.
- The theme model is undefined. The scaffold has light, dark and system themes, while scenes can be dark or bright regardless of theme.
- The owner wants layered scenes with switchable details, such as a passing train. Decide how much of this belongs in v0.1 before M3.1. The proposed model is in [Design](DESIGN.md#layered-scenes).
- The viewports in Testing do not include a tablet. Align them in MD.9.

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

Append one dated entry per meaningful handoff. Keep the current milestone and next task at the top accurate.

```md
### YYYY-MM-DD · task ID · done / partial / blocked

- Behavior and files changed
- Checks run and outcomes
- Remaining risk or blocker
- Next task and first concrete action

```
