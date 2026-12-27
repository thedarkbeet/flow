# Flow design

Source of truth for approved visual decisions, tokens, components and interaction patterns. Requirements and exploration goals live in the [Design brief](DESIGN_BRIEF.md). Delivery order lives in the [Roadmap](ROADMAP.md).

**Current state:** the direction and the window style from round 2 are approved. The remaining timer states, breaks and Zen are approved too. Round 3 completes v0.1 and is approved: tokens, component states, notices, mode changes, phone, tablet and short windows. Scenes and Zen are built in M3. The Sounds window from round 4 is approved and built in M4. Tasks, notes and backup from round 5 are approved and built in M5. Workspaces from round 6 are approved and built in M6. Music from round 7 is approved and built in M7, and movable windows from round 8 in MW. History from round 9 is proposed. Everything marked Open or Proposed below is not ready for implementation.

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
| 2 | One refined direction | [Canvas](https://claude.ai/artifact/UD6a7rbDQkaRBvqtVmcrow), D1 to D5 and E1 to E8 | Approved |
| 3 | Design system, notices, mode changes, phone and tablet | [Canvas](https://claude.ai/artifact/UD6a7rbDQkaRBvqtVmcrow), F1 to F6 and G1 to G10 | Approved |
| 4 | Sounds | [Canvas](https://claude.ai/artifact/UD6a7rbDQkaRBvqtVmcrow), H1 to H3 | Approved |
| 5 | Tasks, notes and backup | [Canvas](https://claude.ai/artifact/UD6a7rbDQkaRBvqtVmcrow), I1 to I6, J1 to J6, option A of K1 | Approved |
| 6 | Workspaces | [Canvas](https://claude.ai/artifact/UD6a7rbDQkaRBvqtVmcrow), L1 to L6, N1 to N9, options A of P1 and P2 | Approved |
| 7 | Music | [Canvas](https://claude.ai/artifact/UD6a7rbDQkaRBvqtVmcrow), Q1 to Q4, R1 to R7, option A of S1 | Approved |
| 7, second pass | Spotify and the link field | [Canvas](https://claude.ai/artifact/UD6a7rbDQkaRBvqtVmcrow), T1 to T5 | Approved |
| 8 | Movable windows | [Canvas](https://claude.ai/artifact/UD6a7rbDQkaRBvqtVmcrow), U1 to U7 | Approved |
| 9 | History | [Canvas](https://claude.ai/artifact/UD6a7rbDQkaRBvqtVmcrow), V1 to V3, W1 to W6 and the choice in X1 | Proposed |

## Decisions to make

| ID | Question | Recommendation | Decide in | Status |
| --- | --- | --- | --- | --- |
| D1 | Visual direction | A hybrid with a night city mood. The timer, the dock and every tool are softly framed, slightly transparent windows with rounded corners over the scene. No pixel art, peach or pastel tones | MD.3 | Approved |
| D2 | Light and dark themes, one tone, or scene-driven tone | Windows keep one dark tone in every scene. No text sits directly on a scene | MD.3 | Approved |
| D3 | Visibility of the thebeet.dev brand | No explicit reference, because friends use Flow too | MD.3 | Approved |
| D4 | Accent color | One street light blue, used for the main action, selection and progress. Peach was rejected | MD.4 | Approved |
| D5 | Typefaces | Onest for everything. It covers Latin and Cyrillic | MD.4 | Approved |
| D6 | Window placement | Fixed default positions in v0.1, with collapse and hide. Moving windows comes in a later release | MD.5 | Approved |
| D7 | Backdrop blur | No blur. Windows are 84% opaque, which keeps text readable over any scene | MD.4 | Approved |
| D8 | Who produces scene art | The owner generates it and refines it in Photoshop | MD.3 | Approved |
| D9 | Scene style and master size | Realistic, on a theme the owner picks. 3840×2160, at least 3440×1440, see [scene art](#scene-art) | MD.4 | Approved |
| D10 | Icon style | Word labels in the dock. Lucide where an icon is needed | MD.4 | Approved |
| D11 | Scene construction | v0.1 has static scenes with shared weather. [Layered scenes](#layered-scenes) with optional details wait until after v0.1 | M3 | Approved for v0.1, layers proposed |
| D12 | Break color | Teal for break actions, label and progress, always with the cup icon and the word break | MD.4 | Approved |

## Design tokens

The values below come from round 2. [Variables](#variables) completes the set. Since M1 the exact values live in app/globals.css.

| Use | Value | Status |
| --- | --- | --- |
| Window | `rgba(12, 18, 31, 0.84)`, no blur | Approved |
| Window border | 1 px `rgba(164, 190, 235, 0.24)` | Approved |
| Window corners and shadow | 16 px, `0 16px 40px rgba(2, 5, 12, 0.42)` | Approved |
| Shadow of a window while it moves | `0 24px 56px rgba(2, 5, 12, 0.6)` | Approved in U3 |
| Raised area | `rgba(150, 180, 235, 0.12)`, 12 px corners | Approved |
| Text and muted text | `#eef3fb`, `#b3c0d6` | Approved |
| Accent, text on it, accent as text | `#4f8fff`, `#050d1c`, `#8db8ff` | Approved |
| Break, text on it, break as text | `#2fb89c`, `#050d1c`, `#6fd8c2` | Approved |

### Variables

**Approved, screen F1.** Reuse the shadcn/ui names so that components keep working. There is one set of values, because windows keep one dark tone in every scene.

| Variable | Value | Use |
| --- | --- | --- |
| background | `#0a101d` | Page behind the scene. Each scene also records its own fallback color |
| foreground, card-foreground, popover-foreground, secondary-foreground, accent-foreground | `#eef3fb` | Text |
| card, popover | `rgba(12, 18, 31, 0.84)` | Windows |
| card-solid (new) | `#0c121f` | A window that lies over another |
| secondary, muted | `rgba(150, 180, 235, 0.12)` | Raised areas, secondary buttons, fields |
| accent | `rgba(150, 180, 235, 0.2)` | Hover on a raised area. Not the brand accent |
| muted-foreground | `#b3c0d6` | Secondary text and quiet icons |
| primary, primary-foreground | `#4f8fff`, `#050d1c` | Main action, selection, progress |
| border, input | `rgba(164, 190, 235, 0.24)` | Lines and control edges |
| ring | `#8db8ff` | 3 px outline, 2 px offset. Also links and accent text |
| destructive | `#eef3fb` | v0.1 has no red. Warnings use an icon and words |
| menu, drag (new) | `#151e30`, `#202b42` | Solid menus and a dragged card |
| break, break-foreground, break-text (new) | `#2fb89c`, `#050d1c`, `#6fd8c2` | Breaks |
| track (new) | `rgba(179, 192, 214, 0.28)` | Unfilled progress and slider track |
| radius | 12 px | Controls. Windows use 16 px, segments 9 px |

| Group | Approved values |
| --- | --- |
| Type | Timer 136/117 at weight 300, phone `clamp(72px, 30vw, 118px)`. Over an hour 98, phone 86. Message 46/54, intention 19/27, body and buttons 16/24, field 17, window title and labels 15/24. Tabular digits |
| Space | Steps of 4 px. Window padding 24, phone 20. Controls 48 px high, main action on a phone 52, icon buttons 44 |
| Motion | Hover and leaving 140 ms, entering and collapsing 200 ms, scene change 600 ms. Easing `cubic-bezier(0.2, 0, 0, 1)` |

| State | Main and break action | Secondary | Icon and dock item | Field |
| --- | --- | --- | --- | --- |
| Hover | `#6ba1ff`, `#46c9ae` | 20% fill | 12% fill | Border at 50%, same fill |
| Pressed | `#3f7ff0`, `#27a58b` | 28% fill | 20% fill | |
| Focus | Ring | Ring | Ring | Ring |
| Disabled | 45% opacity | 45% opacity | 45% opacity | 45% opacity |

Contrast calculated with pure white behind a window: at least 5.1:1 for muted text, 8.4:1 for main text and 5.1:1 on filled buttons. Muted text on a 20% fill drops to 4.4:1, so a hovered field changes its border and not its fill.

## Scene art

Scenes are realistic images that the owner generates and refines in Photoshop. Until they exist, the application uses the placeholders below.

**Approved requirements for a scene:**

- Master size of 3840×2160, at least 3440×1440, so that 16:9 and ultrawide screens can crop from one file. Check the 390×844 crop separately.
- The upper left area is quiet, because the timer window opens there by default. Text always sits on a window, so a scene does not need to be darkened for it.
- Provide one flattened still for reduced motion and as the first image to load.
- Record source, author, rights, dimensions and fallback color in lib/scenes/catalog.ts, as required by [Security](SECURITY.md). Name the generation tool for generated art.
- Give a changed image a new file name. The scene ID stays the same.

| Placeholder | Author and source | License | Size |
| --- | --- | --- | --- |
| Winter Bus Stop | Original 3D render made in Blender for this project. The original project inspired only the subject | Own work | 3440×1935 |
| Evening lake | David Menke, [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:View_of_snow_covered_mountains_dusk_scenics.jpg) | Public domain | 3840×2160 |
| Snowy valley | Emily Morter, [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Snow_covered_forest_in_Austria_(Unsplash).jpg) | CC0 | 3264×1836, below the minimum because the original is not larger |

The two photos keep their own names. Rocky Mountains and Forest Cabin arrive with the owner's art.

The winter bus stop image in the original project has no recorded source or license and looks like third-party artwork, so it cannot be reused.

### Layered scenes

The owner wants scenes assembled from parts that can be switched and changed, such as a train that passes at a set place. v0.1 does not include this. **Proposed model, not yet approved:**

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
| Button and icon button | M1 | Approved, F1 |
| Dock | M1 | Approved in D1, states in F1 |
| Timer display and controls | M1 | Approved in D1 and E1 to E8 |
| Intention field | M1 | Approved in E1, states in F1 |
| Panel or sheet | M1 | Approved in D2 and D5 |
| Duration settings | M2 | Approved in E1 |
| Confirmation dialog | M2 | Approved in E2 |
| Status notice | M2 | Approved, F2 to F5 |
| Scene picker | M3 | Approved in D2, failure in F5 |
| Slider for weather and sound levels | M3 | Approved in D2 |
| Sound mixer | M4 | Approved, H1 to H3 |
| Task card and board | M5 | Approved, I1, I4, J1, J4, J5 |
| Task in the timer | M5 | Approved, I3 |
| Note editor | M5 | Approved, I2, I5, J2, J6 |
| Backup | M5 | Approved, I6 |
| Dock with seven words | M5 | Approved, J3, J5, option A of K1 |
| Workspace switcher and window | M6 | Approved, L1 to L6, N1 to N9, option A of P1 and P2 |
| Music page of the Sounds window | M7 | Approved, Q1 to Q4, R1 to R7, T1 to T5, option A of S1 |
| Moving windows | MW | Approved, U1 to U7, see [below](#moving-windows) |
| History list and totals | M8 | Proposed, V1 to V3, W1 to W6 and X1, see [below](#history) |

## Interaction patterns

Behavior already required by the [Product brief](PRODUCT.md) applies in every direction. The patterns below were approved with round 3.

| Pattern | Rule | Status |
| --- | --- | --- |
| Session completion | The message replaces the digits and stays until the person acts | Approved in E3 and E5 |
| Changing modes | See below, F6 is a working prototype | Approved |
| Opening panels | A window fades in and rises 8 px, and fades out in place. Focus moves to its title, and returns to the control that opened it | Approved |
| Escape | Closes one thing at a time: confirmation, timer settings, tool window, then Focus. Where windows move, it closes the tool that holds the focus and no other. It never hides the timer. In Zen it first shows the controls and then leaves | Approved |
| Changing scenes | Crossfade once the new image has loaded. The old scene stays until then | Approved |
| Problems | See [notices](#notices) | Approved |

### Changing modes

| | Workspace | Focus | Zen |
| --- | --- | --- | --- |
| Stays | Everything | Timer window in the same place, collapse, Pause or Resume | Scene and weather |
| Leaves | | Dock, Scene window, timer settings, hide, Reset | Every window |
| Appears | | Exit focus: in place of the dock where windows move and on a phone, otherwise top right | Zen controls at the bottom |

- What stays does not move. The rest fades, and Pause widens into the space of Reset.
- Leaving a mode restores the windows that were open before it. A hidden timer appears in Focus and hides again afterwards.
- Zen controls show for 3 seconds on entry, then fade. Pointer movement, touch, Tab or Escape brings them back. They stay while hovered, while they hold focus and while a finished session waits for an answer.
- On entry, focus goes to the scene region and not to a button, so that keyboard users also get a clear view.
- With reduced motion, everything switches at once, scenes included, and weather stands still.

### Notices

A notice is an ordinary window with an icon, a title, one or two sentences and its actions. It never blocks the timer and never disappears by itself. One shows at a time, and saving problems come before scene problems.

| Problem | Where | Actions | Screen |
| --- | --- | --- | --- |
| Storage is unavailable or a write failed | Bottom right. On narrow screens above the dock | Try again, hide. After hiding, "Not saved" stays in the timer title and reopens it | F2, F5, G6 |
| Saved data cannot be read | Same place | Try again, or start fresh. The old data is set aside and not deleted | F5 |
| Flow is open in another tab without safe coordination | Inside the timer, in place of the buttons | None. Controls return when the other tab closes. Settings and Scene are not offered | F3 |
| The scene did not load | Same place as storage, and on the scene card. An earlier scene stays visible, otherwise the fallback color shows | Try again, choose a scene | F4, F5 |
| Notifications are blocked | Under the setting | None, the checkbox is disabled | F5 |
| Weather stands still because of reduced motion | In place of intensity | None | F5 |

The Scene window uses the same corner as notices. While it is open, a saving problem shows as "Not saved" in the timer title, and the notice returns when Scene closes. Zen shows no notices, and they return after it.

### Sounds

**Approved, H1 to H3.** The window sits in the same corner as Scene. In layouts [without moving](#moving-windows), opening one closes the other.

- Saved mixes are buttons above the sliders. The selected one has a delete button. Changing a level clears the selection.
- A level of zero reads Off. A failed sound shows its message and Try again in place of its slider.
- Play is the main action and Stop is secondary. Mute stays pressed while it is on.
- The name of a new mix takes the place of the buttons. An existing name changes Save to Replace.
- Sound continues in Focus, in Zen and with the window closed. The dock then says On beside Sounds.

The design did not define these points, and they were chosen while building:

- A sound that is still loading shows "…" in place of its percentage.
- On a phone the mixes show two rows and scroll. The dock does not say On there, but screen readers hear it.
- The dock has less padding where its words barely fit. The widths changed with the [workspaces](#workspaces).
- Notices sit above the dock up to 1023 px instead of 863 px, because the dock is wider.

### Tasks and notes

**Approved, I1 to I6, J1 to J6 and option A of K1.** K2 was not chosen.

- The board stands to the right of the timer. Where three columns do not fit, it shows one column and a switch. Notes share the corner with Scene and Sounds. One tool is open at a time in layouts [without moving](#moving-windows).
- A card has a button that completes it and a menu with every other action, moves included. Dragging is an addition for a mouse.
- Text typed in the timer becomes a task in In Progress on Start. The existing intention becomes the first task and stays chosen in the timer.
- A task is archived first and deleted only from the archive.
- After a session, Mark done beside the task completes it. The rest of E3 does not change.
- A note is plain text. It has no separate title, its first line is the name. The bottom row says whether it is saved.
- Backup is at the end of the timer settings. Restoring replaces the data, and the old data is set aside.
- The dock has two rows where one row does not fit, see [workspaces](#workspaces).
- Menus use a solid `#151e30`, because text behind them would show through.

The design did not define these points, and they were chosen while building:

- A new task, a task sent to another column and a restored one go to the top. Reopening a done task moves it to In Progress.
- Starting with the title of an open task uses that task instead of adding a second one.
- Archive appears in the title once there is any task.
- On a tablet a long board scrolls inside and stays below the timer.
- Counts of three digits take a second line in the switch where they do not fit.
- In a short window the timer digits are smaller, so that the main button stays in sight.
- On phones lower than 700 px the timer collapses when Tasks opens. With a note open it collapses on every phone.
- Backup cannot be used while saving does not work. A file from a newer Flow says so.
- With the settings open, a low window scrolls to the durations and notifications. Backup is below them.

Contrast measured on the rendered pixels over all three scenes at 1440×900 and 390×844: at least 4.6:1 in the board, menus, notes and backup.

### Workspaces

**Approved, L1 to L6, N1 to N9 and option A of P1 and P2.** The other options were not chosen.

**Switching**

- The name of the open workspace is the first word in the dock, with an arrow. It opens a solid menu: all workspaces, New workspace and Manage workspaces. Choosing a name switches at once, without a question.
- The scene crossfades as usual, and the windows of the new workspace open. An open note is saved first. Focus stays on the name in the dock.
- Sound that is playing fades to the levels of the new workspace. Sound that is off stays off.
- Focus and Zen have no switcher. Every tab shows the same workspace. A read-only tab has no switcher.

**What belongs to a workspace**

| Each workspace has its own | Shared by all |
| --- | --- |
| Scene and weather | Saved mixes, volume and mute |
| Sound levels and the chosen mix | Notifications |
| Timer lengths and the count of sessions before a long break | The one running session |
| Tasks, notes, and the task or text in the timer | Backup |
| Which tool is open, and whether the timer is hidden or collapsed | |

On a phone a tool does not open by itself after switching. The timer does not hide while a session runs.

**Managing**

- The Workspaces window shares the corner with Notes, Scene and Sounds. Pressing a row opens that workspace. Its menu has Rename, Duplicate and Delete.
- A new workspace starts from Blank or from an example, then opens. Names are unique, ignoring case, with up to 40 characters.
- Duplicate copies the settings and open windows, not the tasks, notes or sessions. The current workspace stays open.
- After the update everything belongs to one workspace, Home. The examples are offered and not added.

| Example | Focus, short and long break | Scene and weather | Sound |
| --- | --- | --- | --- |
| Coding | 50, 10, 20 min | Winter Bus Stop, snow | Wind |
| Study | 45, 10, 20 min | Evening lake, rain | Rain |
| Reading | 30, 5, 15 min | Snowy valley, snow | Fireplace |

**Deleting**

- The question counts the open, done and archived tasks and the notes, and offers to save a copy. The copy is the backup of all of Flow. Keep is the main button.
- Deleting is final. Completed focus sessions stay and still count.
- If the open workspace is deleted, the one above it opens, or the one below the first.
- The last workspace cannot be deleted, and neither can one whose session or break is still running or paused. The menu says why.

**During a session**

- Switching changes neither the time nor the task nor the owner of the session. The timer names the owner under the task, and Go back opens it.
- The credit, Mark done and the break belong to the owner. The next session starts in the open workspace, with its lengths and its task.

**Dock**

- On a phone it has four columns instead of three, and the name takes two of them. The height does not change, and the words fit down to 320 px.
- It has one row from 768 to 1023 px and from 1280 px, and two rows at other widths. This changes G8 and the widths from 640 to 767 and from 1024 to 1279 px, where one row with a name no longer fits.
- Where the deletion window is low, a sentence replaces the table, so that the offer of a copy stays in sight.

The design did not define these points, and they were chosen while building:

- Pressing a row leaves the Workspaces window open, so that several can be compared. On a phone it closes the sheet, which would cover the result.
- Closing the Workspaces window brings back the tool that it replaced. A new workspace starts without open tools.
- Tools that were open return after a reload, because they belong to the workspace.
- A break of another workspace shows as "On break" in the menu, and its line has no Go back.
- In a two-row dock Sounds does not say On, and Timer does not show the time while it is hidden. Screen readers still hear that sound is on. From 768 to 895 px the time is hidden too, and from 1280 to 1439 px both are hidden beside an open tool.
- On phones lower than 700 px the timer collapses when Workspaces opens. For a new workspace and for deletion it collapses on every phone.
- Choosing an example whose name is taken offers the next number, such as Study 2.
- Restoring a backup keeps the timer settings open, so that its result stays in sight.

Contrast measured on the rendered pixels: at least 4.5:1 in the menu, the window and the timer line. Create and open is below it while it is disabled.

### Music

**Approved, Q1 to Q4, R1 to R7 and option A of S1.** The owner changed one point: Spotify is an embedded player, and a link is pasted into a field with a button beside it. T1 to T5 show this and are approved too, see [below](#spotify-and-the-link-field).

**Place**

- Music is a second page of the Sounds window, next to Ambient. The dock does not change. Option B is a word of its own, which needs a third row on a phone.
- With a video chosen the window is 520 px wide, so that the player is 480×270. On a phone and in a short window it goes from edge to edge and is at least 200 px high. In a short window the switch takes the place of the title.

**Sources**

| Source | How it is added | Behavior |
| --- | --- | --- |
| Radio | A direct https address of a stream | Plays in every mode, also with the window closed |
| Own files | Choose files | Play in order and start again. They are not copied, so after a reload they are chosen again |
| YouTube video | Its link | The official player with its own controls. It connects only after Play |
| Spotify | Its link | An embedded player with its own controls, see below |

- One source plays at a time. Ambient sounds have their own page, volume and Stop, and can play with it.
- Saved links and the volume are shared by all workspaces. Each workspace remembers which link is chosen. If music plays during switching, the choice of the new workspace takes over, and music stops if there is none.
- A reload is silent. The dock says On while either kind of sound plays.
- Ambient Sleeping Pill is offered as an example and not added by itself. Its site publishes direct links for players.

**Video**

- YouTube does not allow a player that is not in sight. The video pauses when its window is collapsed, closed or replaced by another tool or page, in Zen, and when the browser tab is hidden. Continue resumes it.
- In Focus the playing video stays in its place, without the list and the buttons. Other sources need no window there.

**Problems.** A station that does not answer, a video that its owner allows only on YouTube, a file that cannot be played and an unsupported link each get a message inside the window. The timer and ambient sounds continue.

The provider rules behind this are in [Security](SECURITY.md#music-providers).

#### Spotify and the link field

**Approved, T1 to T5.**

- A field for a link with a refresh button is always on the Music page. Pressing the button saves the link and shows its player. It replaces Add a link and its form in Q1, Q2, Q4 and R1 to R7. With an empty field the button loads the current player again.
- Spotify and YouTube links get the name they have there. For a station Flow asks for a name.
- The Spotify player is 352 px high with the list of tracks, and 152 px without it on a phone and in a short window.
- After a reload the player is not loaded until Show player is pressed.
- Like a video, the Spotify player stays in Focus and pauses when it leaves the screen. It continues when another browser tab is open, because Spotify has no rule about that.
- Without a Spotify sign-in in the same browser it plays short previews only. A line under the player says so.

The design did not define these points, and they were chosen while building:

- The Sounds window opens on Ambient after a reload and on the last page after that.
- A pasted video plays at once and a pasted Spotify link shows its player. A station waits for Play, unless music plays already.
- Another choice in the list takes over if music plays. Otherwise it only becomes the chosen one.
- While a player is paused, Continue is the main button and Stop stands beside it. Stop removes the player.
- Switching to a workspace with another YouTube or Spotify link stops the music and does not connect to it. This narrows the rule above, because providers connect only after a press.
- The list shows four rows and scrolls, two and a part of the next beside the tall Spotify player.
- On a phone the sheet with the player covers the dock, so it closes before Focus is pressed. Focus then shows the player again, paused.
- In Focus the timer collapses if the player needs its space.
- A menu that opens over the player pauses it.
- In a short window the Sounds window has no collapse button, and the page buttons take the place of the title.
- The line about previews is not shown on a phone and in a short window, as in T3 and T4.

### Moving windows

**Approved, U1 to U7.** U7 is a working prototype.

**Several windows**

- Every tool of the dock can be open at the same time. This replaces the rule that opening one closes another.
- A window opens in its usual place. If that is taken, it takes the nearest free one. If nothing is free, it opens over the others, 32 px up and to the left.
- The active window is in front. A window that lies over another is solid `#0c121f`, because text would show through.
- Pressing a word in the dock opens its window, brings it to the front if another covers it, or closes it.
- Windows no longer collapse each other here. In the layouts without moving they still do.

**Moving**

- The title row moves the window. A handle with six dots, taken from D4, shows this. The timer moves too. The dock and notices do not.
- A window stays 12 px inside the screen and beside the dock. While it moves, its border is lighter and its shadow deeper.
- A press on the handle opens a menu: four corners, Usual place and All to usual places. This serves everyone who cannot drag. A double-click on the title row is Usual place.
- With the handle in focus, arrows move by 16 px, with Shift by 64 px, and the new place is read aloud. Escape during a drag puts the window back.
- Windows cannot be resized and do not snap.

**What stays**

- Places, open windows and their order belong to the workspace and return after a reload. A copy of a workspace takes them over.
- A place is measured from the nearest edges, so that a window in a corner stays there when the browser changes its size. A place that does not fit is moved for display only.

**Other rules that change**

- A window with a YouTube or Spotify player stays in front of all others, because nothing may cover the player.
- Focus keeps the timer and the player where they were put, and both can be moved. Exit focus takes the place of the dock instead of the top right, where a window can now stand.
- Escape closes the window that holds the focus.
- Moving works from 1024 px wide and 560 px high. Phones, upright tablets and low windows stay as they are.

The design did not define these points, and they were chosen while building:

- A place that Flow found is kept through a reload and forgotten when the window closes. A place that a person chose is kept after closing too.
- Usual place can put a window over another. All to usual places arranges the open windows beside each other, the timer first.
- A window in the middle of the screen keeps its title in place when it collapses. One that rests at the bottom stays at the bottom.
- After a reload tools are expanded, as before. Only the timer stays collapsed.
- The Workspaces window opens beside the others and stays open when the workspace changes. Its place is not saved.
- In layouts without moving only the front tool shows. Opening another replaces all of them. Changing the size of the browser alone loses nothing.
- Notices still wait until no tool is open, and Not saved closes the tools to show one. The timer steps aside from a notice only while it is there.
- A window covered only by a player closes from the dock, because it cannot come in front.
- With the focus outside the tools, Escape closes none of them. In Focus it leaves Focus.
- The menu of the handle can cover a player, which then pauses, as under any other menu.
- In a read-only tab the timer can be moved, but its place is not saved.

### History

**Proposed, V1 to V3 and W1 to W6.** Awaits the owner's review, do not implement.

**Place, X1**

- Option A, recommended: a button with a clock icon in the title of the timer, before the settings. The dock does not change. It is absent where the settings are absent: in Focus, in a collapsed timer and in a read-only tab.
- Option B is a word in the dock, which needs a third row on a phone. Option C is a second page of Tasks. Option D is an item in the menu of the workspace name.
- With option A a hidden timer has to be shown first. On a phone 320 px wide, Not saved in the timer title becomes an icon.
- The window is 440 px wide and has the usual place of Notes, Scene and Sounds. It moves like any other window. Each workspace remembers whether it is open and where, like the other tools.

**Content**

- One week at a time, for all workspaces together: the dates, the total time and the number of sessions. The arrows go to the nearest week with sessions, and always back to this week.
- By day lists the days, the latest first. A day opens its sessions, the latest first, each with its task, workspace, time of completion and length. Today is open, and in an earlier week the latest day.
- By task lists the same week by workspace, and by task inside it, the longest first.
- Each bar is relative to the longest row of the list. The same time stands beside it in words, so the bar is hidden from screen readers and no separate table is needed.
- Days without sessions are left out. There are no streaks, goals, averages or comparisons with another week.
- A session belongs to the day on which it ended, in the time zone of the device.

**Without a name**

| Session of | Shown as |
| --- | --- |
| No task | No task |
| An archived task | Its title, because the task still exists |
| A deleted task | Deleted task. By task, those of one workspace share a row, Deleted tasks |
| A deleted workspace | Deleted workspace. By task, all of them share one group at the end |

The time of all of them still counts. Records hold no names, so a name cannot be shown after deletion. Keeping names would change the saved data and keep text that the person chose to delete.

**States**

- Before the first session a sentence replaces the switch and the week. A week without sessions says No sessions yet.
- While saving does not work, the saved sessions cannot be read. The window says so and offers Try again.

**Open question: the first day of the week.** Recommended: Monday for everyone and no setting. The alternatives are Sunday, or a setting. Following the language of the browser is not recommended, because it often differs from where a person lives.

## Layouts

**Approved.** Positions follow the size of the window, not the device.

| Window | Margin | Layout | Screens |
| --- | --- | --- | --- |
| Under 640 px wide | 12 | Timer on top at full width, dock at the bottom in two rows. The timer collapses but does not hide. A tool is a sheet over the dock | D5, G1 to G6, J1 to J3 |
| 640 to 1023 px | 24 | Timer at the top left. Scene above the dock on the left. Tasks above the dock at full width from 768 px | G7, J4 |
| 1024 to 1279 px | 24 | As on a laptop: Scene at the bottom right. The dock has two rows | G8 |
| 1280 px and wider | 48 | Timer top left, dock bottom left, Scene and notices bottom right. Tasks to the right of the timer, aligned at the top | D1 to E8, I1 |
| 2560 px and wider | 320 at the sides, 120 at the top and 72 at the bottom | Timer 536 px wide. Tools stay closer to the center | D4 |
| Under 560 px high, 640 px or wider | 12 | Under 1024 px the dock has two rows. A tool opens to the right of the dock. The timer collapses if the two would overlap | G9, G10 |

A window taller than the free space scrolls inside. From 1024 px wide and 560 px high, windows [move](#moving-windows) and can cover each other. In the other layouts, if the timer and Scene would overlap, the one opened first shows collapsed until the other closes. A laptop at 200% zoom gets the short layout.

## Review and handoff checklist

Run on 2026-12-24 for v0.1.

- [x] Every v0.1 state in the brief has a design.
- [x] Layouts cover 390×844, 820×1180, 1180×820, 1440×900, 1920×1080 and 3440×1440. 1920×1080 follows the layout table and has no screen of its own. 3440×1440 is shown by the D4 study.
- [x] Contrast is calculated with pure white behind a window, which is the worst case for any scene.
- [x] Focus order, focus indicators and Escape behavior are specified. Focus follows reading order: dock last, Exit focus and Zen controls after the timer.
- [x] Reduced motion and a missing scene image are designed.
- [x] Tokens are named, mapped to shadcn/ui variables and approved here.
- [x] Typeface license and language coverage are confirmed at the source: Onest is under the SIL Open Font License 1.1 and covers Latin and Cyrillic.
- [x] No v0.1 screen shows a feature from a later release. D4 is a v0.2 study.
- [x] Differences from the Vision or Product brief are listed and accepted. The phone timer collapses but does not hide, and Product now says so.
- [x] The viewports in [Testing](TESTING.md) match the approved layouts.

Keyboard use, screen readers, touch and real zoom still have to be tested in the application, in M1.3 and M3.4.

### What M1 implements first

1. Variables and Onest from the [tokens](#design-tokens), replacing the scaffold colors and fonts.
2. The window, button, icon button and dock with the states in F1.
3. The shell with the timer region, intention and dock in the positions of the [layout table](#layouts), over a flat fallback color.
4. Focus with Exit focus, as in D3 and F6. Settings, Scene and Zen stay out of the dock until they work.

## Decision log

| Date | Decision | Reason | Design link |
| --- | --- | --- | --- |
| 2026-12-24 | Hybrid of Clear Air and Same World (D1) | Clear Air suits the atmosphere, Same World gives tools clear edges | [Canvas](https://claude.ai/artifact/UD6a7rbDQkaRBvqtVmcrow) |
| 2026-12-24 | No thebeet.dev references (D3) | Friends will use Flow too | |
| 2026-12-24 | Realistic scenes instead of pixel art (D9) | Owner preference. Supersedes the pixel art direction. Vision is updated | |
| 2026-12-24 | The owner produces the final scene art (D8) | Generated, then refined by hand in Photoshop | |
| 2026-12-24 | Soft translucent windows and a dark night city mood, without peach or pastel tones (D1) | Owner feedback on round 2 | [Canvas](https://claude.ai/artifact/UD6a7rbDQkaRBvqtVmcrow) |
| 2026-12-24 | The timer is a window too. Windows can be moved, collapsed and hidden (D1, D6) | A person arranges the room as needed, even if a window covers the scene. Supersedes time and intention placed directly on the scene | [Canvas](https://claude.ai/artifact/UD6a7rbDQkaRBvqtVmcrow) |
| 2026-12-24 | Window style, blue accent, Onest and no blur (D1, D2, D4, D5, D7) | The owner approved the second pass of round 2 | [Canvas](https://claude.ai/artifact/UD6a7rbDQkaRBvqtVmcrow) |
| 2026-12-24 | Timer states, breaks and Zen, with teal for breaks (D12) | The owner approved screens E1 to E8 | [Canvas](https://claude.ai/artifact/UD6a7rbDQkaRBvqtVmcrow) |
| 2026-12-24 | Moving windows waits for a later release (D6) | Not needed at first | |
| 2026-12-24 | Studies of sounds, notes, workspaces, music and history wait until v0.1 is released | The owner wants v0.1 first. The D4 study already shows that the style holds dense tools | |
| 2026-12-24 | Tokens, component states, notices, mode changes and layouts for phone, tablet and short windows | The owner approved F1 to F6 and G1 to G10 | [Canvas](https://claude.ai/artifact/UD6a7rbDQkaRBvqtVmcrow) |
| 2026-12-24 | Words in the dock and Lucide elsewhere (D10) | Confirmed by the owner before M1 | |
| 2026-12-24 | No theme switching and no D shortcut (D2) | The design has one dark tone, so there is nothing to switch | |
| 2026-12-24 | A new render stands in for Winter Bus Stop | The owner will choose the final scene later | |
| 2026-12-24 | Static scenes in v0.1, layers later (D11) | Layers need art that does not exist yet, and v0.1 should reach daily use first | |
| 2026-12-24 | Scene master of 3840×2160, at least 3440×1440 (D9) | One file covers 16:9 and ultrawide screens | |
| 2026-12-24 | v0.1 ships the three placeholders from the canvas under their own names | Their rights are known, and the names stay true | [Canvas](https://claude.ai/artifact/UD6a7rbDQkaRBvqtVmcrow) |
| 2026-12-24 | Sounds window with mixes, mute and failures | The owner approved H1 to H3 | [Canvas](https://claude.ai/artifact/UD6a7rbDQkaRBvqtVmcrow) |
| 2026-12-24 | Attic rain, wood fire and winter wind as the first sounds | The owner chose from seven CC0 recordings | |
| 2026-12-24 | Tasks, notes and backup | The owner approved I1 to I6 and J1 to J6 | [Canvas](https://claude.ai/artifact/UD6a7rbDQkaRBvqtVmcrow) |
| 2026-12-24 | The dock has two rows on phones and in short windows (K1, option A) | Every tool stays one tap away | [Canvas](https://claude.ai/artifact/UD6a7rbDQkaRBvqtVmcrow) |
| 2026-12-24 | Notes open in the corner of Scene and Sounds, not as a wide window (K2) | The scene stays in sight | [Canvas](https://claude.ai/artifact/UD6a7rbDQkaRBvqtVmcrow) |
| 2026-12-24 | Tasks can be deleted for good, only from the archive | Nothing is lost by one click | |
| 2026-12-24 | Mark done is added to the approved screen E3 | The task often ends with the session | |
| 2026-12-24 | Restoring a backup replaces everything and sets the old data aside | Simple to understand, and nothing is deleted | |
| 2026-12-24 | Notes are plain text, Markdown preview waits | Not needed for the first version | |
| 2026-12-25 | Workspaces | The owner approved L1 to L6 and N1 to N9 | [Canvas](https://claude.ai/artifact/UD6a7rbDQkaRBvqtVmcrow) |
| 2026-12-25 | The switcher is the first word in the dock (P1, option A) | The timer can be hidden, and a window of its own moves the board | [Canvas](https://claude.ai/artifact/UD6a7rbDQkaRBvqtVmcrow) |
| 2026-12-25 | Four columns in the phone dock (P2, option A), and two rows where a name does not fit in one | The height on a phone stays the same. Supersedes the three columns of K1 and the single row of G8 | [Canvas](https://claude.ai/artifact/UD6a7rbDQkaRBvqtVmcrow) |
| 2026-12-25 | Examples are offered and not added. Existing data belongs to Home | Nothing appears that was not asked for | |
| 2026-12-25 | Duplicating leaves out tasks and notes | It copies the surroundings, not the work | |
| 2026-12-25 | The copy offered before deletion is the backup of all of Flow | The format exists. Restoring it replaces everything | |
| 2026-12-25 | Sessions of a deleted workspace stay | Totals in M8 must not shrink | |
| 2026-12-25 | Music is a second page of the Sounds window (S1, option A) | The owner approved Q1 to Q4 and R1 to R7 | [Canvas](https://claude.ai/artifact/UD6a7rbDQkaRBvqtVmcrow) |
| 2026-12-25 | Spotify is embedded, and a link is pasted into a field with a refresh button | Owner request, T1 to T5 approved. Supersedes the external link to Spotify and the Add a link form | [Canvas](https://claude.ai/artifact/UD6a7rbDQkaRBvqtVmcrow) |
| 2026-12-25 | A person can add the https address of a station | Flow has no station list to maintain, and few stations allow being listed | |
| 2026-12-25 | Own files are not copied into the browser | They can be large. The price is choosing them again after a reload | |
| 2026-12-25 | All tabs show the same workspace | Scene and settings already work this way | |
| 2026-12-26 | Several windows open at once, and all of them move, U1 to U7 | The owner approved the screens and rules. Supersedes one open tool at a time and Exit focus at the top right in these layouts | [Canvas](https://claude.ai/artifact/UD6a7rbDQkaRBvqtVmcrow) |
