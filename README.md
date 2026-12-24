# Flow

A personal workspace for focused work. Pick a task, set a timer and settle into a scene you can return to tomorrow.

**Planning stage.** The inspected baseline is a Next.js starter. The first usable release targets one complete local focus session. No account or external service is required for that release.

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