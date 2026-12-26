# Flow

A personal workspace for focused work. Pick a task, set a timer and settle into a scene you can return to tomorrow.

**v0.1 is being tested.** It has a focus and break timer that survives reloads, three scenes, rain and snow, and the Focus and Zen modes. For v0.2 it has ambient sounds, a task board, notes, workspaces and a backup file. Everything stays in the browser, without an account or external service.

## Local development

Use the pnpm version pinned in package.json. See [Development](docs/DEVELOPMENT.md) for baseline checks.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open [localhost](http://localhost:3000) or the address printed by Next.js.

## Working on Flow

Start with [current progress](docs/STATUS.md) and the [implementation plan](docs/ROADMAP.md). The [product brief](docs/PRODUCT.md) explains what belongs in the first release. See [the contributor guide](AGENTS.md) for engineering references and handoff rules.

Flow revisits [Pomodoro Tasks Music](https://github.com/thedarkbeet/pomodoro-tasks-music). The original winter bus stop inspired the first scene.

## Tech stack

- Next.js 16
- React 19
- TypeScript
- Tailwind CSS 4
- shadcn/ui

See the [Technology Stack](docs/TECH_STACK.md) for adopted technologies, planned integrations and dependency decisions.

## Documentation

| Document | Description |
| --- | --- |
| [Vision](docs/VISION.md) | Product vision, philosophy and long-term goals |
| [Product](docs/PRODUCT.md) | Product requirements and release scope |
| [Design brief](docs/DESIGN_BRIEF.md) | Standalone brief for visual exploration |
| [Design](docs/DESIGN.md) | Approved visual decisions, tokens and patterns |
| [Architecture](docs/ARCHITECTURE.md) | Application architecture and state management |
| [Technology Stack](docs/TECH_STACK.md) | Technologies and dependency decisions |
| [Development](docs/DEVELOPMENT.md) | Development environment and conventions |
| [Roadmap](docs/ROADMAP.md) | Implementation milestones and progress |
| [Testing](docs/TESTING.md) | Testing strategy and verification |
| [Security](docs/SECURITY.md) | Security and privacy considerations |
| [Status](docs/STATUS.md) | Current development status and handoff |

See [AGENTS.md](AGENTS.md) for contributor guidelines
and AI-assisted development workflows.

## Origin

Flow is a modern reimagining of
[Pomodoro Tasks Music](https://github.com/thedarkbeet/pomodoro-tasks-music),
an earlier personal project exploring productivity tools,
music and immersive digital environments.