# Cobalt Design System — CLAUDE.md

**Package:** `@q-labs/cobalt`
**Repo:** https://github.com/q-labs/cobalt
**Storybook:** https://q-labs.github.io/cobalt

Cobalt is the React component library for the Quincy OS design system by Cloud129 Technologies. It is dark-first, cobalt-and-crimson accented, and built on Space Grotesk / DM Sans / JetBrains Mono.

---

## Architecture

Components are organized by **Atomic Design** levels:

```
src/
  tokens/       CSS custom properties (primitives + semantic)
  typography/   Display, Heading, Body, Label, Mono
  atoms/        Button, Badge, Tag, Avatar, Input, ProgressBar, StatusDot, ...
  molecules/    NavItem, MetricCard, SignalItem, TimelineItem, ...
  organisms/    Sidebar, TopNav, Hero, ProjectCard, Card, ...
  templates/    DashboardLayout, PortfolioLayout, ResumeLayout, LandingLayout
  provider/     CobaltProvider (injects tokens, sets data-theme)
  index.ts      Master export
```

---

## Adding a New Component

Every component lives in its own directory and ships 5 files:

```
atoms/MyComponent/
  MyComponent.tsx       implementation
  MyComponent.module.css styles (CSS Modules)
  MyComponent.test.tsx  unit + interaction tests
  MyComponent.stories.tsx Storybook stories
  index.ts              re-export
```

Then add the export to the parent level's `index.ts` and to `src/index.ts`.

---

## GitHub Issue → PR Workflow

**Every piece of work starts with a GitHub issue. No exceptions.**

1. **Open an issue first** — before writing any code, open a GitHub issue that describes what will be built, why, and any design decisions. Use `gh issue create`. Reference the issue number in all commits (`#123`) and in the PR description.

2. **Branch from the issue** — create a branch named after the issue: `feat/123-my-component` or `fix/123-broken-thing`.

3. **Close on merge** — the PR description must include `Closes #123` so the issue auto-closes when the PR merges.

If you are asked to implement something and no issue exists, create one before touching any code.

---

## TDD Workflow (Red → Green → Refactor)

**Every component is built across 3 commits. No exceptions.**

1. **Red commit** — write `MyComponent.test.tsx` and `MyComponent.stories.tsx` first. The test file imports a component that doesn't exist yet, so `vitest run` will fail. Commit with message: `test(MyComponent): red — tests before implementation (#123)`.

2. **Green commit** — write `MyComponent.tsx` and `MyComponent.module.css` with the minimal implementation that makes all tests pass. Commit: `feat(MyComponent): green — minimal passing implementation (#123)`.

3. **Refactor commit** — clean up, extract shared patterns, tighten CSS. Tests must still pass. Commit: `refactor(MyComponent): clean up implementation (#123)`.

CI enforces 100% coverage. A PR cannot merge until all checks are green.

---

## CSS Rules

- **CSS Modules only** — no inline styles, no Tailwind, no styled-components.
- **All values use design tokens** — `var(--accent-default)` not `#2563EB`.
- Token file: `src/tokens/index.css`. Primitive tokens use short scale names (`--cobalt-*` for the blue/cobalt ramp, plus `--black-*`, `--crimson-*`, `--silver-*`, `--space-*`, `--radius-*`, `--text-*`, etc.). Semantic tokens are unprefixed (`--bg-base`, `--text-primary`, etc.).
- Dark mode is the default (`:root`). Light mode overrides via `[data-theme="light"]`.
- Use `CobaltProvider` or set `data-theme` on any ancestor element.

---

## Browser Support

- **Browser support:** Baseline Widely available with no fallback. Newly available only behind feature detection with a working fallback. Nothing outside Baseline in core functionality. Before building UI, look the task up in Google's Modern Web Guidance: use the `modern-web-guidance` skill if your session has it, otherwise run `npx -y modern-web-guidance@latest search "<task>"`. Retrieve the guide and follow it. Name the guide ids in the PR. This repo's own rules win where they differ. Do not copy the skill into this repo.
- Use the native element before writing a custom one: `<dialog>`, `popover`, `<details>`.

---

## Testing Rules

- **100% coverage enforced** on lines, functions, branches, and statements.
- Stories (`.stories.tsx`) and config files are excluded from coverage.
- Every variant prop must be exercised in tests.
- Interactive components must test user events via `@testing-library/user-event`.
- Storybook `play` functions are used for integration-level interaction tests.

Run coverage locally:
```bash
npm run test:coverage
```

---

## Storybook

Stories live alongside components. Organize by atomic level in `.storybook/preview.ts`. The Storybook is dark-default and uses the Cobalt token CSS.

```bash
npm run storybook       # dev server on :6006
npm run build-storybook # static output → storybook-static/
```

---

## Publishing

The package is published to **GitHub Packages** as `@q-labs/cobalt` using [Changesets](https://github.com/changesets/changesets).

### As a contributor — bump the version in your PR

Every PR that changes shipped files must bump the version itself. There is no separate version PR. Run this inside the repo:

```bash
npx changeset             # pick patch / minor / major, write a short human-readable summary
npm run version-packages  # apply it: package.json, CHANGELOG.md, README stats
npm run check:version     # what CI runs, against origin/main
```

Commit the result. `version-packages` deletes the `.changeset/*.md` file it applied, so none should be left in the PR.

| Bump type | When to use |
|---|---|
| `patch` | Bug fixes and internal refactors. An app sees no change apart from the bug being gone |
| `minor` | New components or props, and any visible style change, accessibility fixes included. In beta (0.x), breaking changes too |
| `major` | Breaking changes, from 1.0.0 on |

### Breaking changes

**A change is breaking if an app that upgrades without changing its own code stops compiling, loses a function, or needs layout fixes.** Removed or renamed exports, props and tokens are breaking. So is a new default that hides or moves something people use.

**Cobalt is in beta until 1.0.0.** Breaking changes are fine now, because the design is still settling and few apps use it. From 1.0.0 the rules get strict.

| | Beta (0.x) | From 1.0.0 |
| --- | --- | --- |
| Is a breaking change allowed? | Yes, when it makes the library better | Only when a new prop with the old default cannot do the job |
| Version bump | Minor | Major |
| Changelog entry | Starts with "Breaking:", says who is affected and what to change | The same |
| Removing an export, prop or token | Allowed at once | Mark it `@deprecated`, name its replacement, and keep it for at least one minor release first |

Two rules hold in both stages:

1. **A breaking change is never a patch.** `^` ranges install patches without asking. In beta they do not cross a minor version, so an app has to choose the upgrade.
2. **A visible style change is at least a minor, even when it fixes accessibility.** Colours, sizes and breakpoints can upset an app's own layout.

This is [D41 in the handbook](https://github.com/qiheme/handbook/blob/HEAD/blueprints/library.md#breaking-changes).

### What the `Version Check` job enforces

`scripts/check-version.mjs` compares the PR with its base branch. It fails when:

- the version is older than the base branch's
- the version is unchanged but shipped files changed: `src/**` (not tests or stories), `vite.config.ts`, `scripts/build-css-bundle.mjs`, or any `package.json` field except `version`, `scripts` and `devDependencies`
- the version is newer but `CHANGELOG.md` has no entry for it
- a `.changeset/*.md` file is left over

PRs that ship nothing (docs, CI, tests, stories) keep the current version.

### When another release merges first

Your version is now taken, and `CHANGELOG.md` conflicts. Bump again on top of the new version:

1. Merge `main`. In the conflicts, take `main`'s `CHANGELOG.md`, README stats table and `version` in `package.json`. Keep your other `package.json` changes.
2. If you added a component, run `npm run gen:exports`.
3. Run `npx changeset` and `npm run version-packages` again.

### How the release pipeline works

1. Your PR, with its version bump, merges to `main`.
2. The `changeset.yml` workflow runs the version check again, then `npm run release`. That publishes the new version to GitHub Packages, tags it and creates the GitHub Release. If the version is already published, it does nothing.

### For consumers

Add to `.npmrc` in your project:
```
@q-labs:registry=https://npm.pkg.github.com
//npm.pkg.github.com/:_authToken=<GITHUB_PAT_WITH_READ_PACKAGES>
```

Then install:
```bash
npm install @q-labs/cobalt
```

Wrap your app and import components:
```tsx
import { CobaltProvider, Button, Badge } from '@q-labs/cobalt'
import '@q-labs/cobalt/styles.css'
```

---

## Self-Updating README

`scripts/readme-stats.mjs` counts the components, reads the version from `package.json` and rewrites the README stats table. It runs inside `npm run version-packages`, so the PR that bumps the version carries the new table. Nothing pushes to `main` directly, because `main` only accepts pull requests. Never manually edit the auto-generated section between `<!-- STATS:START -->` and `<!-- STATS:END -->`.
