# Flow design

Source of truth for approved visual decisions, tokens, components and interaction patterns. Requirements and exploration goals live in the [Design brief](DESIGN_BRIEF.md). Delivery order lives in the [Roadmap](ROADMAP.md).

**Current state:** the overall direction is approved. Its first detailed version, round 2, is in review. Everything marked Open or Proposed below is not ready for implementation.

## How to use this document

| Status | Meaning |
| --- | --- |
| Open | Not decided. Do not implement |
| Proposed | Has a recommendation and awaits the owner's review |
| Approved | Decided by the owner. Safe to implement |
| Superseded | Replaced. Keep the entry and link the newer one |

- Only the owner approves an entry. Record the date and the reason in the [decision log](#decision-log).
- When a design file and this document disagree, this document wins until it is updated.
- After implementation, code holds the exact token values. This document keeps roles, intent and rules.

## Working with Claude Design

1. **Explore.** Claude Code builds each round on the shared canvas and the owner reviews it there. In round 1 each direction is one row, so the same screens line up for comparison.
2. **Review.** Compare the same screen across directions, using the criteria in the brief. Leave comments on specific elements and use chat for structural changes.
3. **Decide.** Choose one direction or name what a hybrid takes from each. Add the decision and a link to the design here.
4. **Refine.** Repeat for the next round. Before trying a very different idea, ask Claude to save the current version first.
5. **Hand off.** Move approved values and rules into this document, then implement from here. Treat generated code as a reference, not as production code.

| Round | Result | Design link | Status |
| --- | --- | --- | --- |
| 1 | Three directions | [Canvas](https://claude.ai/artifact/UD6a7rbDQkaRBvqtVmcrow), closed after screen 1 | Hybrid of A and B chosen |
| 2 | One refined direction | [Canvas](https://claude.ai/artifact/UD6a7rbDQkaRBvqtVmcrow), five screens | In review |
| 3 | Design system | | Open |
| 4 | v0.1 screens and later studies | | Open |

## Decisions to make

| ID | Question | Recommendation | Decide in | Status |
| --- | --- | --- | --- | --- |
| D1 | Visual direction | A hybrid: time and intention sit directly on the scene as in Clear Air, while buttons, dock and tools use framed windows from Same World. No pixel art | MD.3 | Approved |
| D2 | Light and dark themes, one tone, or scene-driven tone | Windows keep one dark tone in every scene. Text placed on a scene is light or dark, as declared by that scene | MD.3 | Proposed |
| D3 | Visibility of the thebeet.dev brand | No explicit reference, because friends use Flow too | MD.3 | Approved |
| D4 | Accent color | One warm peach accent, used for the main action, selection and progress | MD.4 | Proposed |
| D5 | Typefaces | Onest for everything. It covers Latin and Cyrillic | MD.4 | Proposed |
| D6 | Widget placement | Designed zones in v0.1. Movable panels stay in the backlog | MD.5 | Proposed |
| D7 | Backdrop blur | Avoid by default. Use mostly opaque tinted surfaces | MD.4 | Proposed |
| D8 | Who produces scene art | The owner generates it and refines it in Photoshop | MD.3 | Approved |
| D9 | Scene style and master size | Realistic, on a theme the owner picks. For size, see [scene art](#scene-art) | MD.4 | Style approved, size proposed |
| D10 | Icon style | Word labels in the dock. Lucide where an icon is needed | MD.4 | Proposed |
| D11 | Scene construction | Layered scenes with optional details, see [layered scenes](#layered-scenes). Work on them starts after the interface design is approved | MD.9 | Proposed |

## Design tokens

Values are intentionally absent until MD.4. The colors, radius and fonts now in app/globals.css and app/layout.tsx are scaffold defaults and carry no design approval.

Reuse the existing shadcn/ui variable names so that components keep working. Add a token only when no existing role fits.

| Group | Roles to define | Notes |
| --- | --- | --- |
| Surfaces | background, card, popover, muted | background is also the fallback when a scene fails |
| Text | foreground, muted-foreground, card-foreground | Contrast is measured on the final composited surface |
| Actions | primary, secondary, accent, destructive | Each with a readable foreground pair |
| Lines and focus | border, input, ring | The ring must be visible over every scene |
| Scene overlay | text placed directly on a scene, and its scrim if one is needed | New. Needed only if the direction places text without a panel |
| Session states | focus, break, paused, completed | New. Always paired with a label or icon |
| Type | families, scale, timer sizes | Timer size responds to viewport width and height |
| Space and shape | spacing steps, radii, border widths | Prefer Tailwind's 4 px spacing scale |
| Elevation | panel, dialog | At most two or three levels |
| Motion | durations, easing | With reduced-motion equivalents |

## Scene art

Scenes are realistic images that the owner generates and refines in Photoshop. Until they exist, design work uses placeholder photos.

**Proposed requirements for a scene:**

- Master size of at least 3440×1440, ideally 3840×2160, so that 16:9 and ultrawide screens can crop from one file. Check the 390×844 crop separately.
- The upper left area is quiet, because time and intention sit there. Text on it needs a contrast of 4.5:1, and the large timer 3:1, at the worst point.
- Each scene declares whether text on it is light or dark. If a scene is too busy or mid-toned for either, darken or lighten the image itself.
- Provide one flattened still for reduced motion and as the first image to load.
- Record source, author, rights, generation tool, dimensions and fallback color, as required by [Security](SECURITY.md).

| Placeholder | Author and source | License |
| --- | --- | --- |
| Evening lake | David Menke, [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:View_of_snow_covered_mountains_dusk_scenics.jpg) | Public domain |
| Snowy valley | Emily Morter, [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Snow_covered_forest_in_Austria_(Unsplash).jpg) | CC0 |

The winter bus stop image in the original project has no recorded source or license and looks like third-party artwork, so it cannot be reused.

### Layered scenes

The owner wants scenes assembled from parts that can be switched and changed, such as a train that passes at a set place. **Proposed model, not yet approved:**

| Part | Example | Behavior |
| --- | --- | --- |
| Base layers | Sky, far mountains, forest, foreground | Always present, ordered by depth |
| Ambient details | Smoke, window light, water glints | Loop quietly, each can be turned off |
| Events | Passing train, plane, shooting star | Cross a fixed path at a set depth, now and then or on request |
| Weather | Rain, snow | Shared by all scenes, drawn between or over layers |

- Each scene lists its own details, so the picker shows only what that scene supports.
- An event belongs between two layers. A train placed behind the foreground trees is hidden by them without extra masks.
- Export every layer from Photoshop at the full scene size, with transparency. Paint the area hidden behind nearer layers, because parallax and moving objects reveal it.
- Keep light direction, color and sharpness consistent between separately generated parts.
- Parallax stays subtle. It is off during Focus and with reduced motion, because constant background movement competes with work.
- Every scene still needs one flattened still.

## Components

Start from existing shadcn/ui and Base UI primitives. Each component needs default, hover, focus, active and disabled states, plus loading, empty and error where they apply. Check each over a dark and a bright scene.

| Component | First needed | Status |
| --- | --- | --- |
| Button and icon button | M1 | Scaffold default exists, restyle in MD.4 |
| Dock | M1 | Open |
| Timer display and controls | M1 | Open |
| Intention field | M1 | Open |
| Panel or sheet | M1 | Open |
| Duration settings | M2 | Open |
| Confirmation dialog | M2 | Open |
| Status notice | M2 | Open |
| Scene picker | M3 | Open |
| Slider for weather and sound levels | M3 | Open |
| Sound mixer | M4 | Open |
| Task card and board | M5 | Open |
| Note editor | M5 | Open |
| Workspace switcher | M6 | Open |
| Music source panel | M7 | Open |
| History list and totals | M8 | Open |

## Interaction patterns

Behavior already required by the [Product brief](PRODUCT.md) applies in every direction. The patterns below still need a design.

| Pattern | To define |
| --- | --- |
| Mode changes | What leaves, what stays and how a person returns from Focus and Zen |
| Opening panels | Placement, stacking limit, focus movement and closing order for Escape |
| Session completion | How it gets attention without an alarm |
| Changing scenes | Transition, loading and failure |
| Hiding controls in Zen | Delay, wake-up and behavior while an element has focus |
| Unsaved or failed data | Where the notice appears and how it is resolved |

## Review and handoff checklist

- [ ] Every v0.1 state in the brief has a design.
- [ ] Layouts cover 390×844, 820×1180, 1180×820, 1440×900, 1920×1080 and 3440×1440.
- [ ] Contrast is measured on dark and bright scenes, at the worst point behind the text.
- [ ] Focus order, focus indicators and Escape behavior are specified.
- [ ] Reduced motion and a missing scene image are designed.
- [ ] Tokens are named, mapped to shadcn/ui variables and approved here.
- [ ] Typeface licenses and language coverage are confirmed.
- [ ] No v0.1 screen shows a feature from a later release.
- [ ] Differences from the [Vision](VISION.md) or [Product brief](PRODUCT.md) are listed and accepted.
- [ ] The viewports in [Testing](TESTING.md) match the approved layouts.

## Decision log

| Date | Decision | Reason | Design link |
| --- | --- | --- | --- |
| 2026-12-24 | Hybrid of Clear Air and Same World (D1) | Clear Air suits the atmosphere, Same World gives tools clear edges | [Canvas](https://claude.ai/artifact/UD6a7rbDQkaRBvqtVmcrow) |
| 2026-12-24 | No thebeet.dev references (D3) | Friends will use Flow too | |
| 2026-12-24 | Realistic scenes instead of pixel art (D9) | Owner preference. Supersedes the pixel art direction in the Vision, whose text still needs an approved update | |
| 2026-12-24 | The owner produces the final scene art (D8) | Generated, then refined by hand in Photoshop | |
