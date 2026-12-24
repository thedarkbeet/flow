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
| pnpm build     | Production build                                      |
| pnpm start     | Serve an existing production build                    |
| pnpm lint:fix  | Mutating fixes, review the diff                       |
| pnpm format    | Broad TS and TSX rewrite, avoid during unrelated work |

## Repository conventions

- Follow Antfu ESLint, two spaces, double quotes, semicolons, kebab-case filenames for source and type aliases. Use the existing @/ imports. Inspect the actual config for exceptions.
- The baseline ignores tests/* in ESLint. Check coverage explicitly when introducing tests. No test script or database exists in the inspected manifest.
- Husky runs lint-staged. The baseline wildcard invokes pnpm lint. Verify how staged paths are forwarded if documentation triggers warnings.
- The lint workflow runs on pull requests into main. It currently runs lint only. Treat local typecheck and build as separate checks.
- Both package-lock.json and pnpm-lock.yaml are tracked. Use pnpm for normal work and coordinate cleanup separately. Avoid unrelated dependency upgrades.
- Read installed Next.js documentation for the area being changed. Keep framework-managed AGENTS.md sections intact.

No service credentials should be needed for the first release. Add an example environment file with empty values only when a feature introduces a real configuration requirement.
