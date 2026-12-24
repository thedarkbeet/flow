# Development

Baseline inspected at 226b967. Recheck the current manifest before installing anything. Next.js 16.5.1, React 19.3.1, TypeScript 5, Tailwind 4, Base UI and shadcn are already present. No initial scaffolding is needed.

## First run

1. Inspect `git status --short --branch`, package.json, pnpm-workspace.yaml and the lockfiles.
2. Compare `node --version` and `pnpm --version` with the current project. The baseline workflow uses Node 22.x and package.json pins pnpm 12.30.1. Confirm compatibility in the actual environment.
3. If installation is needed, review the prepare hook and run `pnpm install --frozen-lockfile`. A mismatch is evidence to investigate. Avoid regenerating the lockfile during baseline measurement.
4. Run the verification commands below separately and record exit codes. Stop the development server before building if they contend for output files.

| Command        | Purpose                                               |
| -------------- | ----------------------------------------------------- |
| pnpm dev       | Local development                                     |
| pnpm lint      | ESLint checks                                         |
| pnpm typecheck | TypeScript without emit                               |
| pnpm test      | Unit tests, one run without watching                  |
| pnpm build     | Production build                                      |
| pnpm start     | Serve an existing production build                    |
| pnpm lint:fix  | Mutating fixes, review the diff                       |

## Repository conventions

- Follow Antfu ESLint, two spaces, double quotes, semicolons, kebab-case filenames for source and type aliases. Use the existing @/ imports. Inspect the actual config for exceptions.
- Unit tests run on Vitest and sit next to the code as `name.test.ts`, where ESLint checks them. ESLint still ignores tests/*, so do not put tests there.
- Husky runs lint-staged. The baseline wildcard invokes pnpm lint. Verify how staged paths are forwarded if documentation triggers warnings.
- The Checks workflow runs lint, typecheck, unit tests and build as separate jobs on pull requests into main, on Node 22.x and the pnpm version from package.json. The supported Node versions are in `engines`.
- pnpm-lock.yaml is the only lockfile. Do not commit package-lock.json. Avoid unrelated dependency upgrades.
- Read installed Next.js documentation for the area being changed. Keep framework-managed AGENTS.md sections intact.

No service credentials should be needed for the first release. Add an example environment file with empty values only when a feature introduces a real configuration requirement.

## Package management

Flow uses pnpm as its package manager.

Review the [Technology Stack](TECH_STACK.md) before introducing
new dependencies.

| Command | Purpose |
| --- | --- |
| pnpm install | Install project dependencies |
| pnpm add <package> | Add a runtime dependency |
| pnpm add -D <package> | Add a development dependency |
| pnpm remove <package> | Remove a dependency |
| pnpm outdated | Check available updates |
| pnpm audit | Review known dependency vulnerabilities |
| pnpm why <package> | Inspect dependency relationships |

Review package.json and pnpm-lock.yaml after dependency changes.

## Code formatting

Flow uses ESLint with Antfu ESLint Config for code quality
and formatting.

Run `pnpm lint` to identify issues and `pnpm lint:fix`
to apply supported automatic fixes.

Formatting preferences include:

- Two-space indentation
- Double quotes
- Semicolons
- Kebab-case source filenames
- Type aliases for TypeScript object definitions
- Consistent import ordering

The repository ESLint configuration is the source of truth.

Avoid introducing additional formatting tools or conflicting
editor-level formatting rules.