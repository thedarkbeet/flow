# Project handoff

## Current status

- Project phase: Pre-development
- Active milestones: M0 — Establish a reproducible baseline, and MD — Design & Visual Direction, in parallel
- Next task: MD.3, owner review of the hybrid in round 2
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

Read this first when continuing MD.3 in a new session.

**Canvas.** [Flow: visual directions](https://claude.ai/artifact/UD6a7rbDQkaRBvqtVmcrow), private to the owner. Edit this canvas and do not create another. Page Round 2 is current, page Round 1 is the record. The canvas holds the only durable source of the screens, so read its files before changing them. The owner may have edited or commented on it.

| Screen | File under project/ |
| --- | --- |
| Workspace, session running | D1-workspace.dc.html |
| Workspace, scene window open | D2-scene-window.dc.html |
| Focus, paused, bright scene | D3-focus-paused.dc.html |
| Ultrawide, tasks and sounds, v0.2 study | D4-ultrawide-tools.dc.html |
| Phone, idle, scene sheet | D5-mobile-scene.dc.html |

**Style shown in round 2, not yet approved.** Onest. Windows `#141a26` with raised areas `#1f2838`, text `#f1f4f9`, 2 px borders from `#8390aa` to `#414b61`, square corners and a solid 6 px offset shadow `#070a11`. Peach accent `#ffcfae` with text `#1a1410`. Text on scenes is `#f7f9fc` or `#0d1a2e`. The evening photo has a flat `#050914` layer at 46% so that text stays readable.

**Waiting for the owner.**

1. Feedback on round 2, especially the strict frames and the peach accent.
2. The theme of the first scene, and whether Winter Bus Stop stays the default.
3. Permission to edit Vision: replace pixel art with realistic scenes and remove the tie to The Beet brand.

**Then.** Apply the feedback, record decisions in [Design](DESIGN.md), and design the remaining timer states, breaks and Zen. Layered scenes wait until the interface design is approved. Render each screen and measure text contrast on scenes before showing it.

**Working copy.** All documentation changes from this work are uncommitted. DESIGN.md and DESIGN_BRIEF.md are untracked. Commit only when the owner asks.

## Next tasks

- [x] Review the existing documentation and repository.
- [x] Review the product vision and requirements.
- [x] Introduce a dedicated design milestone.
- [x] Draft DESIGN_BRIEF.md and DESIGN.md with a review workflow.
- [ ] MD.1: the owner reviews the [Design brief](DESIGN_BRIEF.md), especially sections 10 and 13.
- [ ] MD.3: the owner reviews round 2 and settles D2, D4 and D5 in [Design](DESIGN.md).
- [ ] Owner approval is needed to update the pixel art and The Beet brand passages in Vision.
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
- Winter Bus Stop is the default scene, but the original image has no recorded source or license. The owner will create the replacement and the other v0.1 scenes.
- The vision describes customizable widget layouts. The product brief starts with fixed positions. The design brief follows the product brief for v0.1.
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

Append one dated entry per meaningful handoff. Keep the current milestone and next task at the top accurate.

```md
### YYYY-MM-DD · task ID · done / partial / blocked

- Behavior and files changed
- Checks run and outcomes
- Remaining risk or blocker
- Next task and first concrete action

```
