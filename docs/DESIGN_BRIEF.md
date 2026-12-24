# Flow design brief

> **Round 1 is closed.** This brief is kept as its record. Pixel art, the thebeet.dev relationship and the three directions no longer apply. Current decisions are in [Design](DESIGN.md). Product behavior, screen sizes and accessibility requirements remain valid.

Version 1, prepared for the first exploration round. This document is self-contained: it assumes no access to the Flow repository or to earlier conversations. The [appendix](#appendix-kickoff-prompt) holds the prompt that goes with it.

Three labels are used throughout:

- **Fixed**: a product or technical requirement. Do not design around it.
- **Hypothesis**: a starting idea to test. Challenge it if the design shows something better.
- **Open**: the owner decides after seeing options. Show the options, do not settle the question.

## 1. What Flow is

> Your space. Your pace.

Flow is a personal digital workspace for focus, study, creative work and rest. It runs in the browser and combines a focus timer, tasks, notes, music and ambient sound inside an atmospheric pixel art environment.

It should feel like opening the door to a personal room where everything is already arranged. The environment is the product as much as the timer is. People should enjoy having Flow open even when they are not using a tool in it.

A typical moment: it is a quiet winter evening. You open Flow and return to a familiar view of the Rocky Mountains. Snow falls slowly. Your intention for the evening is where you left it. You start a 50-minute session, the secondary controls recede, and the scene stays alive while you work.

**Audience.** The owner and friends at first. More broadly: developers, students, designers, writers and remote workers who like atmospheric environments. They keep Flow open for hours, often on a second monitor or behind other windows.

**Origin.** Flow reimagines an earlier personal project that put a Pomodoro timer, tasks, music and changeable backgrounds on one page. Its best-known background was a snowy bus stop at night.

**Success.** People return regularly, start working within seconds, and keep Flow open through the day.

## 2. Experience principles

1. **Atmosphere first.** The scene is the dominant visual element. The interface is a guest in it.
2. **Start in seconds.** A readable timer and a Start button are available immediately. No sign-up, no onboarding tour.
3. **Progressive disclosure.** The default view is nearly empty. Tools appear when asked for and leave without a trace.
4. **Personal, not configurable for its own sake.** Choices change how the room feels. Defaults must already be good.
5. **Calm over hours.** Nothing blinks, pulses for attention or counts streaks. Statistics inform and never scold.
6. **Trustworthy.** Time, tasks and notes are never lost silently. Problems are stated plainly, near where they matter.

## 3. Scope and phases

Design depth follows delivery order. v0.1 needs complete, buildable design. Later features need enough exploration to prove that the chosen system can hold them.

| Phase | Features | Design depth |
| --- | --- | --- |
| v0.1 | Focus timer, short and long breaks, one editable intention, scene picker, rain and snow with intensity, Workspace, Focus and Zen modes, duration settings, optional notifications | Full: all states and sizes |
| v0.2 | Ambient sound mixer with saved mixes, tasks on a three-column board, notes, reusable workspaces, export and import | Structure: key panels in the chosen direction |
| v0.3 | Music sources (radio, local files, YouTube, Spotify), session history, weekly totals | Structure: one representative panel each |
| Later | More weather, day and night variants, movable panels, subtasks, tags, due dates, estimates, stopwatch, heatmap, command palette, custom backgrounds, shared rooms, desktop app | Do not design now. Avoid choices that would block them |

Screens for a given release must not show controls for features that do not exist in that release. No disabled teasers and no "coming soon".

## 4. Interface modes

**Workspace.** Everything enabled is reachable: timer, intention, a compact dock and any open panels.

**Focus.** Only the time and the current intention or task remain, with a clear way back and access to pause.

**Zen.** Only the scene. Controls appear on pointer movement, keyboard focus or Escape, then fade. Keyboard users must never be trapped, and an element that holds focus must never be hidden.

The three modes are one place at three levels of quiet, not three pages. Show how elements leave and return between them.

## 5. Features in detail

### Focus timer (v0.1)

**Fixed.** Defaults are 25 minutes of focus, 5 of short break, 15 of long break after four completed focus sessions. Starting a break is an explicit action. Resetting a session with progress asks for confirmation. Skipping a break gives no focus credit.

| State | What the person sees |
| --- | --- |
| Loading | A neutral placeholder. Never flash default values over saved ones |
| Idle | Full duration, Start, access to duration settings |
| Running | Remaining time, Pause, Reset, visible intention |
| Paused | Frozen time, clearly different from running without relying on color alone |
| Focus completed | A persistent, calm completion state with Start break and Skip break |
| Break running | Clearly not a focus session |
| Break completed | Start the next focus session |

Durations can exceed an hour, so the layout must hold `1:30:00` as well as `25:00`. Digits must not shift as they change.

### Intention (v0.1)

One optional line such as "Finish the FortiGate HA lab". It can be edited in place and stays visible during a session. Handle an empty intention, a long one and an intention written in Cyrillic.

### Scenes and weather (v0.1)

The scene picker offers three environments at launch: Winter Bus Stop (default), Rocky Mountains and Forest Cabin. Weather is independent of the scene: off, rain or snow, with adjustable intensity. Future environments are Rainy Tokyo, Calgary Downtown, Space Station, Cozy Workspace and Japanese Countryside.

Picking a scene should feel like choosing a place, not a wallpaper setting.

### Ambient sound mixer (v0.2)

Independent tracks such as rain, fireplace and wind. Each has its own volume, plus master volume and mute. Named mixes can be saved. After a reload, sound stays silent until the person presses play. A failed track shows its own error and the others keep playing. The list will eventually grow to more than fifteen sounds.

### Tasks (v0.2)

A light personal board with Backlog, In Progress and Done. Drag and drop always has equivalent move buttons. One task can be the active one, and it takes the place of the intention. This is the densest panel in Flow and the strongest test of whether a direction can hold real content.

### Notes (v0.2)

Several plain-text notes with autosave and a visible saved, saving or failed status. Writing for ten minutes should be comfortable, so notes need a calmer and more opaque surface than a small widget does.

### Workspaces (v0.2)

A workspace is a named combination of scene, weather, sound mix, timer defaults, panels, tasks and notes. Examples:

| Setting | Coding | Study | Reading |
| --- | --- | --- | --- |
| Environment | Rainy Tokyo | Space Station | Forest Cabin |
| Sound | City | Brown noise | Fireplace |
| Timer | 50/10 | 45/10 | 30/5 |

Switching takes one action and should feel like walking into another room. A running session continues with its original task.

### Music (v0.3)

One active source at a time: internet radio, local files, YouTube or Spotify. **Fixed.** YouTube playback must use the official player, visible and unobstructed. Music from YouTube therefore pauses before its panel is hidden and before entering Zen.

### History and statistics (v0.3)

Daily and weekly focus time, completed sessions and a session list with a text alternative to any chart. No streaks, scores, red numbers or comparisons that create pressure.

### System states (v0.1)

- Browser storage is unavailable or a write failed: a visible, non-blocking unsaved warning.
- Saved data could not be read: explain it and preserve the original data.
- Flow is open in another tab: a read-only notice.
- The scene image failed: a fallback color with every control still usable.
- Notifications are denied: completion remains visible inside Flow.

## 6. Visual direction

**The intended impression:** calm, intentional, personal and alive.

**Ingredients (hypotheses).** Original pixel art environments, modern typography, few interface elements, floating widgets and panels, subtle transparency and depth, soft shadows, natural palettes and restrained motion.

**Avoid (fixed).**

- Generic SaaS layouts: card grids, permanent sidebars, top navigation bars, stat tiles.
- Glassmorphism as the default material.
- Decorative gradients, glows and neon.
- Interface text or controls painted into the scene art.
- Retro game interface as a costume. Pixel art is the world, and any pixel detail in the interface must earn its place.

**Tensions worth designing for.** These matter more than any single style choice:

- *Pixel world, modern interface.* The two can look unrelated. Each direction needs an explicit answer to what connects them.
- *Transparency and readability.* A translucent panel that looks good over a night sky can fail over snow.
- *Atmosphere and density.* A nearly empty screen is easy to make beautiful. The same system must hold a task board.
- *Brand accent and scene color.* A pink accent competes with a pink sunset.

## 7. Brand: thebeet.dev

Flow belongs to the owner's personal brand, thebeet.dev. It should look related to it and still have its own identity. How visible that relationship is remains **open**.

Values observed on the live site:

| Role | Dark theme | Light theme |
| --- | --- | --- |
| Background | `#0a0b11` | `#f7f7fc` |
| Surface | `#12131d` | `#ffffff` |
| Primary text | `#f7f7fb` | `#151621` |
| Secondary text | `#b5b7c6` | `#525568` |
| Line | `#272935` | `#dcdde7` |
| Accent | `#ff6291` | `#ae194f` |
| Focus ring | `#759aff` | `#315ac8` |
| Success | `#62e3a1` | `#116941` |
| Error | `#ff9586` | `#aa3422` |

- **Mark.** A pixel art beet on an 18×18 grid. Root `#ff467e`, highlight `#ffabbe`, shade `#b8205a`, leaves `#72d5a3`.
- **Wordmark.** "thebeet" in the text color followed by ".dev" in the accent.
- **Type.** A plain Helvetica or Arial stack, with bold large headings.
- **Shape and motion.** Corner radii of 5, 9 and 16 px. Transitions of 180 ms.
- **Imagery.** Two pixel art hero scenes: a Rocky Mountains lake at sunset with a lit cabin, and the same range on a bright winter day with a snowboarder.
- **Voice.** First person, plain, short sentences, no superlatives.

White text on root pink `#ff467e` reaches only 3.3:1, which is not enough for normal text. Near-black `#0a0b11` on the same pink reaches 6.0:1.

Use the brand as a source, not a template. The Flow name and any Flow logo are not final. Set the name in plain type and do not design a logo in the first round.

## 8. Environment art

**Fixed.**

- The scene fills the viewport on every screen. It has no text or interface baked in.
- The interface must work over very dark and very bright scenes, with the same components.
- The subject must survive cropping from 390×844 to 3440×1440.
- Every scene has a still version that looks finished without motion.

**Hypotheses.**

- Every scene keeps a naturally quiet area, such as sky, water or snow, where the timer can sit.
- Scenes are built in a few layers (sky, distance, middle, foreground) so that clouds, smoke, window light and weather can move separately.
- One pixel size is used across all scenes and weather. Scaling keeps pixels crisp.
- One warm light source, such as a window, lamp or fire, gives each scene its emotional center.

**Role of the supplied images.** The two Rocky Mountains images are stand-ins that show the desired mood and test contrast. They were composed as website banners, with the left third fading to a flat color. For 16:10 screens, crop to the right 64 percent of the image. On ultrawide the fade may stay visible. This is acceptable in a study and not a composition to imitate.

Final scene artwork is produced separately. Do not spend effort drawing detailed replacement scenes. Where no image fits, use a simple flat-color block composition and label it as a placeholder.

## 9. Interface requirements

### Layout (fixed for v0.1)

Widgets have designed positions for each screen size. Free dragging and resizing come later, only if real use shows the need. Personalization in v0.1 means choosing the scene, weather, durations and visible panels. The layout should be built from clear zones so that movable widgets remain possible.

### Screen sizes

| Class | Reference size | Expectation |
| --- | --- | --- |
| Mobile | 390×844 | One panel at a time. Timer and intention reachable with a thumb |
| Tablet | 820×1180 and 1180×820 | One panel beside or above the scene. Touch first |
| Laptop | 1440×900 | Primary design size |
| Desktop | 1920×1080 | Two panels open comfortably |
| Ultrawide | 3440×1440 | Tools stay near the center of attention. Extra width goes to the scene |

On ultrawide, do not stretch panels or send related controls to opposite edges. Also consider short windows and a narrow window docked beside an editor.

### Typography

- The timer is the most important text in the product. It needs tabular digits and must be readable from across a desk.
- Body text is at least 14 px on desktop, and form fields at least 16 px on mobile.
- Any typeface for user content must cover Latin and Cyrillic and be available under an open license, preferably on Google Fonts.
- Pixel type is allowed for large display text only, never for body text, form values or notes.

### Color and surfaces

- Define semantic roles, not a palette per screen.
- Text contrast must hold at the worst point of the scene behind it. If a panel is translucent, state the minimum opacity at which this is true.
- Prefer tinted, mostly opaque surfaces. Backdrop blur over a moving scene is expensive during an all-day session and smears pixel art. If a direction uses it, justify it and show the version without it.
- **Open.** Whether the interface has light and dark themes, one constant tone, or a tone chosen by the scene.

### Motion

- Interface transitions take roughly 120 to 240 ms and never delay an action.
- Ambient motion is slow, local and low in contrast. No continuous motion near the timer digits.
- With reduced motion enabled, the scene is still, weather is off or static, and panels change without movement.
- All effects can be turned off inside Flow regardless of the system setting.

### Accessibility (fixed)

- WCAG 2.2 AA. Text contrast of 4.5:1, or 3:1 for large text, icons and control boundaries.
- Focus indicators visible over every scene, which usually needs a two-tone ring.
- Touch targets of at least 44×44 px on touch screens.
- Everything works from the keyboard, and Escape always leads back one step.
- State is never conveyed by color alone.
- Layouts survive 200 percent zoom.

### Technical context

Flow is built with Next.js, React, Tailwind CSS 4, shadcn/ui on Base UI primitives and Lucide icons. Prefer designs that restyle these components over ones that need custom controls. Weather is drawn on a canvas behind the interface. No additional libraries should be assumed. The colors and fonts in the current scaffold are defaults, not design decisions.

## 10. The exploration: three directions

Each direction answers one question differently: **what is the interface in relation to the environment?** The descriptions are hypotheses. Push each far enough that the three cannot be confused with one another. Three color variations of one layout would be a failed round.

### Direction A: Clear Air

*The interface is light in the room.* There is almost no visible container. Time and intention are set directly on a quiet area of the scene in confident modern type. Controls are small and appear near what they affect. Panels exist only while in use.

- **Connection to the world:** composition and color taken from the scene.
- **Main risk:** contrast over bright scenes, and nowhere to put a dense task board.

### Direction B: Same World

*The interface is an object in the room.* Panels share the pixel grid of the art: opaque surfaces, stepped or square corners, crisp borders and hard shadows. Text stays modern and highly readable, with pixel type reserved for the timer or a few large labels. The owner already has a sibling project that uses square pixel frames, so this direction is the closest to that family.

- **Connection to the world:** shared construction and materials.
- **Main risk:** looking like a retro game, and visual fatigue over a long day.

### Direction C: Window Desk

*The interface is the desk below the window.* The scene is an uninterrupted view. Tools rest on one low horizontal surface along the bottom edge that rises when a tool is opened and settles when it closes. On ultrawide it stays centered. On mobile it becomes a bottom sheet.

- **Connection to the world:** spatial logic, with a clear boundary between view and desk.
- **Main risk:** reading as an ordinary toolbar, and taking height from short screens.
- **Note:** this direction deliberately challenges the assumption that widgets should float.

### Comparable screens

Use the same content in every direction so that only the design differs.

| # | Screen | Size | Scene | Purpose |
| --- | --- | --- | --- | --- |
| 1 | Workspace, session running, v0.1 features only | 1440×900 | Sunset | First impression and hierarchy |
| 2 | Focus, session paused | 1440×900 | Bright day | Contrast and quietness |
| 3 | Workspace with tasks and sound mixer open, v0.2 study | 3440×1440 | Sunset | Density and ultrawide use |
| 4 | Workspace, idle, with the scene picker open | 390×844 | Bright day | Mobile and touch |

Shared content:

- Intention or active task: "Finish the FortiGate HA lab"
- Running at 18:24 of 25:00, paused at 12:07, idle at 25:00
- Second of four focus sessions
- Backlog: "Read chapter 4", "Plan the weekend hike". In Progress: the active task. Done: "Reply to Anna", "Подготовить заметки"
- Mixer: Rain 40%, Fireplace 65%, Wind 15%

For each direction, add a short rationale: the core idea, palette, typefaces, surface treatment, motion in words, what it does better than the other two, and where it is weakest.

## 11. How directions are judged

The owner reviews all three side by side. Scores support the discussion and do not decide it.

| Criterion | Question |
| --- | --- |
| Atmosphere | Is the environment still the first thing you notice? |
| Readability | Can the time be read at a glance over both scenes? |
| Longevity | Would it still be pleasant after six hours, every day? |
| Capacity | Does the task board fit without becoming a dashboard? |
| Range | Do mobile and ultrawide feel designed rather than adapted? |
| Identity | Is it recognizable without a logo, and related to thebeet.dev? |
| Feasibility | Can it be built with the stated stack and run all day? |

Combining elements of several directions is welcome when the result still has one clear idea.

## 12. After the first round

1. **Round 1:** three directions, four screens each.
2. **Round 2:** one chosen direction or a defined hybrid, tested with all timer states, the three modes and one more scene.
3. **Round 3:** design system: color, type, spacing, shape, elevation, motion and components with their states.
4. **Round 4:** v0.1 screens at every size, then structural studies for v0.2 and v0.3.
5. **Review:** accessibility check and implementation handoff.

Each round ends with the owner's decision. Do not move ahead or remove rejected directions without it.

## 13. Open questions for the owner

- How visible should the thebeet.dev relationship be: a shared accent, a small mark, or a shared visual language?
- Should the interface have light and dark themes, one tone, or follow the scene?
- Should the beet accent stay constant in every scene, or can scenes tint the interface?
- Is pixel type welcome for the timer?

## Appendix: kickoff prompt

Attach this document and the reference files, then paste:

```text
Design the first exploration round for Flow, a personal, immersive workspace
for focus and relaxation. The attached DESIGN_BRIEF.md is the source of truth.
Read it completely before you start.

Create three distinct visual directions on one canvas, one page per direction:
A "Clear Air", B "Same World" and C "Window Desk", as described in section 10.

For each direction, make exactly the four screens listed under "Comparable
screens", at the stated sizes and with the shared content, so that I can compare
them directly. Add a short rationale beside each set as a note on the canvas,
not inside a screen.

References:
- rockies.webp: the sunset scene for screens 1 and 3
- rockies-day.webp: the bright scene for screens 2 and 4
- icon.svg: the thebeet.dev mark, for brand context only
- social.png: how the brand combines type and pixel art

Constraints:
- Do not apply any saved or default design system. This round is meant to find
  a new one.
- The three directions must differ in layout, surfaces, typography and their
  relationship to the scene, not only in color.
- The environment stays the dominant element. No SaaS dashboard layouts, no
  default glassmorphism, no decorative gradients.
- Use the supplied images as they are, cropped as section 8 describes. Do not
  redraw them in detail.
- Text must meet WCAG AA contrast over the actual scene behind it.
- Static screens are enough. Describe motion in the rationale.
- All interface copy is in English. The one Cyrillic task title is intentional.

Start with screen 1 for all three directions, then pause so I can confirm they
are different enough before you make the rest.

Do not choose a winner, merge directions or design a logo. When you finish, list
the assumptions you made and the weakest point of each direction.
```
