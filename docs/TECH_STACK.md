# Technology Stack

This document describes the technologies used in Flow, planned
dependencies and the reasoning behind technology selection.

Dependencies are introduced incrementally as their corresponding
features are implemented.

## Adoption status

| Status | Description |
| --- | --- |
| Adopted | Currently installed and used in the project |
| Planned | Selected for a future milestone |
| Candidate | Preferred option subject to further evaluation |
| Native | Built-in browser or platform capability |
| Deferred | Decision postponed until requirements are clear |
| Rejected | Evaluated and intentionally excluded |

## Core

| Technology | Purpose | Status | Milestone |
| --- | --- | --- | --- |
| Next.js 16 | Application framework | Adopted | M0 |
| React 19 | UI rendering | Adopted | M0 |
| TypeScript | Type safety | Adopted | M0 |
| Tailwind CSS 4 | Styling | Adopted | M0 |
| shadcn/ui | UI components | Adopted | M0 |
| Base UI | Accessible component primitives | Adopted | M0 |
| Lucide React | Icons | Adopted | M0 |
| next-themes | Theme management | Rejected | M1 |

## State management and validation

| Technology | Purpose | Status | Milestone |
| --- | --- | --- | --- |
| React hooks | Local component state | Native | M1 |
| useReducer | Domain state transitions | Native | M2 |
| Zustand | Shared client state | Candidate | M2 |
| Zod | Runtime validation | Rejected | M5 |

Prefer local state for isolated UI behavior.

Introduce Zustand when multiple independent components require
shared state or selective subscriptions become necessary.

Keep domain logic independent from React and state management
libraries whenever practical.

## Storage and persistence

| Technology | Purpose | Status | Milestone |
| --- | --- | --- | --- |
| localStorage | Lightweight preferences | Native | M1 |
| IndexedDB | Structured local persistence | Native | M2 |
| idb | IndexedDB with promises and types | Adopted | M2 |
| Dexie.js | IndexedDB abstraction | Rejected | M2 |
| Web Locks API | Control by one tab when storage fails | Native | M2 |
| BroadcastChannel | Updates between tabs | Native | M2 |
| PostgreSQL | Server-side persistence | Deferred | M9 |
| Prisma | Database ORM | Deferred | M9 |

Flow follows a local-first architecture.

Core functionality must remain available without authentication
or a remote database.

Use localStorage for small, non-sensitive preferences.

Use IndexedDB for structured application data, transactional
updates and persistent session history.

Use idb for IndexedDB. Do not add a second abstraction.

## UI and interactions

| Technology | Purpose | Status | Milestone |
| --- | --- | --- | --- |
| CSS transitions | Basic interactions | Native | M1 |
| CSS animations | Lightweight visual effects | Native | M1 |
| Motion | Advanced UI animations | Candidate | M1 |
| HTML Drag and Drop | Moving task cards with a mouse | Native | M5 |
| dnd-kit | Drag and drop interactions | Rejected | M5 |

Prefer CSS for simple transitions and animations.

Introduce Motion when coordinated animations, layout transitions
or gesture interactions justify the additional dependency.

All interactive components must support keyboard navigation
and respect reduced motion preferences.

## Graphics and visual effects

| Technology | Purpose | Status | Milestone |
| --- | --- | --- | --- |
| Canvas API | Weather and particle effects | Native | M3 |
| requestAnimationFrame | Animation scheduling | Native | M3 |
| Page Visibility API | Background rendering control | Native | M3 |
| Fullscreen API | Immersive workspace mode | Native | M3 |

Keep visual effects independent from application state updates.

Avoid React state updates for individual animation frames.

Stop unnecessary rendering when the document is hidden.
Provide static fallbacks and configurable effect intensity.

## Audio and media

| Technology | Purpose | Status | Milestone |
| --- | --- | --- | --- |
| Web Audio API | Ambient sound mixer, adopted without a library | Native | M4 |
| HTMLMediaElement | Audio playback | Native | M7 |
| Media Session API | System media controls | Candidate | M4 |
| Internet Radio | Radio streaming | Planned | M7 |
| YouTube IFrame API | Embedded video playback | Candidate | M7 |
| Spotify Web API | Metadata and playback control | Candidate | M7 |
| Spotify Web Playback SDK | Browser playback | Candidate | M7 |

Keep ambient audio and external media providers isolated.

Each provider must expose its supported capabilities and handle
unavailable features gracefully.

Review current provider requirements, authentication policies
and playback restrictions before implementation.

External media integrations must remain optional.

## Authentication and infrastructure

| Technology | Purpose | Status | Milestone |
| --- | --- | --- | --- |
| Vercel | Application deployment | Planned | M3 |
| Supabase | Managed PostgreSQL | Candidate | M9 |
| Cloudflare R2 | Media asset storage | Candidate | M3 |
| Better Auth | Authentication | Candidate | M9 |
| Auth.js | Authentication | Candidate | M9 |
| Docker | Local service development | Deferred | M9 |

Start with locally bundled assets where practical.

Introduce external object storage when asset size, deployment
constraints or bandwidth requirements justify it.

Evaluate authentication providers during M9.

Keep the authentication implementation independent from core
workspace functionality.

## Testing

| Technology | Purpose | Status | Milestone |
| --- | --- | --- | --- |
| Vitest | Unit testing | Adopted | M0 |
| fake-indexeddb | IndexedDB in unit tests | Adopted | M2 |
| Testing Library | Component testing | Candidate | M1 |
| Playwright | End-to-end testing | Planned | M2 |

Prioritize deterministic tests for domain logic, timer transitions,
persistence, data recovery and session ownership.

Use browser tests for critical user workflows and browser-specific
behavior.

## Development tooling

| Technology | Purpose | Status |
| --- | --- | --- |
| pnpm | Package management | Adopted |
| ESLint | Code quality and formatting | Adopted |
| Antfu ESLint Config | ESLint configuration | Adopted |
| Husky | Git hooks | Adopted |
| lint-staged | Staged file validation | Adopted |
| GitHub Actions | Continuous integration | Adopted |
| Prettier | Standalone code formatting | Rejected |

ESLint and Antfu stylistic rules are the primary source
of code formatting conventions.

## Dependency policy

- Install dependencies only when required by an active task.
- Prefer existing dependencies and native platform capabilities.
- Avoid overlapping libraries with equivalent responsibilities.
- Evaluate maintenance, compatibility, security and bundle size.
- Keep development dependencies separate from runtime dependencies.
- Use pnpm and maintain a single canonical lockfile.
- Avoid introducing abstractions without a concrete use case.
- Keep major dependency upgrades separate from feature work.
- Document significant technology decisions.
- Update this document when a technology is adopted or replaced.

## Technology decisions

Record significant decisions that affect architecture,
maintainability or future development.

| Date | Decision | Reason |
| --- | --- | --- |
| 2026-12-23 | Local-first architecture | Core functionality without authentication |
| 2026-12-23 | Incremental dependency adoption | Reduce unnecessary complexity |
| 2026-12-23 | ESLint-based formatting | Maintain a single formatting workflow |
| 2026-12-24 | Remove next-themes | The approved design has one dark tone |
| 2026-12-24 | idb instead of plain IndexedDB or Dexie.js | Promises and types in a small library, with standard transactions |
| 2026-12-24 | Postpone Zod to M5.4 | Two small records are validated by hand. Importing backups will need more |
| 2026-12-24 | Browser drag and drop instead of dnd-kit | Dragging is an addition for a mouse. The card menu covers touch and the keyboard |
| 2026-12-24 | No Zod | A backup reuses the hand-written checks of saved records, and the records are small |

## References

- [Architecture](ARCHITECTURE.md)
- [Development](DEVELOPMENT.md)
- [Roadmap](ROADMAP.md)
- [Testing](TESTING.md)
- [Security](SECURITY.md)