# Flow contributor guide

Use Russian for discussion by default. Write code, UI copy, documentation and commit messages in English.

## Start a session

1. Check `git status --short --branch` and read [Status](docs/STATUS.md). Inspect relevant code and package scripts. Preserve user changes.
2. Match the request to a task in the [Roadmap](docs/ROADMAP.md). When asked to continue, take the first unblocked unchecked item in the active milestone. Complete its verification before moving on. A question alone calls for an explanation.
3. Treat code and passing tests as evidence of shipped behavior. Treat future sections as proposals. Record discrepancies and resolve them within scope.
4. Consult the installed Next.js guides before framework changes. Preserve the managed blocks below.

| Topic                             | Read                                   | Inspect                                             |
| --------------------------------- | -------------------------------------- | --------------------------------------------------- |
| Product vision and direction      | [Vision](docs/VISION.md)               | Product philosophy, experience and long-term goals  |
| Scope and UX                      | [Product](docs/PRODUCT.md)             | app/page.tsx, app/globals.css                       |
| Visual design and tokens          | [Design](docs/DESIGN.md)               | app/globals.css, components/ui/                     |
| State, boundaries and time        | [Architecture](docs/ARCHITECTURE.md)   | app/layout.tsx, components/, lib/                   |
| Setup and checks                  | [Development](docs/DEVELOPMENT.md)     | package.json, eslint.config.mjs, .github/workflows/ |
| Regression coverage               | [Testing](docs/TESTING.md)             | actual test scripts and fixtures                    |
| Media, privacy, sync              | [Security](docs/SECURITY.md)           | relevant adapters and storage code                  |
| Technology stack and dependencies | [Technology Stack](docs/TECH_STACK.md) | package.json, pnpm-lock.yaml                        |

## Product direction

- Review [Vision](docs/VISION.md) before making significant
  product, UX, design or architectural decisions.
- Preserve the intended atmosphere, simplicity and
  personalization of Flow.
- Treat VISION.md as the long-term product direction.
- Treat PRODUCT.md as the current product requirements.
- Treat DESIGN.md as the source of approved visual decisions.
  Do not implement entries marked Open or Proposed.
- Treat ROADMAP.md as the implementation sequence.
- Treat STATUS.md as the current development handoff.
- Do not interpret every feature described in the vision
  as an immediate implementation requirement.
- Identify conflicts between product vision, documentation
  and implementation before making significant changes.
- Avoid expanding the current milestone without explicit approval.

## Engineering agreements

- Use pnpm, strict TypeScript and existing import aliases. Reuse the existing UI primitives and theme provider. Keep changes focused. Add a dependency only for a current requirement.
- Keep timer transitions pure and testable. Persist deadlines and transitions. Never persist a ticking counter every second.
- Keep private content local by default. Avoid secrets, analytics payloads containing user text, and unreviewed media sources.
- Preserve unrelated files and lockfiles. Ask before destructive operations. Commit, push or deploy only when requested.
- Keep shared instructions here. CLAUDE.md imports this file.

## Dependency management

- Review [Technology Stack](docs/TECH_STACK.md) before introducing dependencies.
- Install dependencies only when required by the active task.
- Prefer existing dependencies and native browser APIs.
- Use pnpm for all package management operations.
- Do not install packages solely because they appear in the roadmap.
- Follow the adoption status defined in the technology stack.
- Evaluate compatibility, maintenance, security and bundle size.
- Avoid introducing libraries with overlapping responsibilities.
- Explain significant deviations from the planned technology stack.
- Keep major dependency upgrades separate from feature implementation.
- Update the technology stack when adopting or replacing technologies.
- Verify lint, type checking, available tests and build after dependency changes.
- Use ESLint and Antfu stylistic rules for code formatting.
- Do not introduce Prettier or additional formatting tools without approval.

## Architecture decisions

- Preserve the local-first architecture.
- Keep core functionality independent from authentication and cloud services.
- Prefer simple, maintainable solutions.
- Avoid premature abstractions and speculative features.
- Keep domain logic independent from UI components.
- Separate application state, persistent data and rendering state.
- Discuss significant architectural changes before implementation.
- Document decisions that affect future development.

## Documentation maintenance

- Keep documentation aligned with implemented behavior.
- Update relevant documents when changing functionality,
  architecture or development conventions.
- Keep long-term vision separate from implementation details.
- Avoid duplicating information across multiple documents.
- Use relative Markdown links between related documents.
- Preserve existing documentation structure and terminology.
- Do not modify the product vision without explicit approval.
- Keep documentation concise, accurate and written in English.

## Finish a session

Run the relevant [checks](docs/TESTING.md), inspect the diff and untracked files. Update changed references, check only verified tasks and leave one concrete next step in Status. Report changed behavior, evidence, skipped checks and blockers. Never claim browser tests from a successful build.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
