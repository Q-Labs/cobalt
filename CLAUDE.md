# CLAUDE.md — Cobalt

Rules for Claude Code, other agents and humans working in this repository.

**What this is:** `@q-labs/cobalt`, the React component library for the Quincy OS design system by Cloud129 Technologies. Dark-first, cobalt and crimson, set in Space Grotesk, DM Sans and JetBrains Mono. In beta until 1.0.0.

**Stack:** React (18 and up, as a peer dependency) · TypeScript strict · Vite · CSS Modules · Vitest · Storybook · Changesets. Node version: `.nvmrc`.

**Blueprint:** [Library](https://qiheme.github.io/handbook/#/blueprints/library) from the [Engineering Handbook](https://qiheme.github.io/handbook/). This file is self-contained; the handbook has the reasons. Where the two disagree, this file wins and the difference is listed under [Deviations](#6-deviations-from-the-standard).

**Links:** [repo](https://github.com/q-labs/cobalt) · [Storybook](https://q-labs.github.io/cobalt)

## Commands

```bash
npm run storybook        # component explorer on :6006
npx vitest run           # all tests once, no coverage. `npm test` starts watch mode
npx vitest run Button    # one file or suite by name filter
npm run test:coverage    # tests WITH the 100% floor enforced. This is the gate
npm run typecheck        # tsc --noEmit. Vitest does NOT typecheck
npm run build            # library build to dist/. Fails first if the export map is stale
npm run build-storybook  # static Storybook to storybook-static/
npm run gen:exports      # rewrite the export map in package.json after adding a component
npm run check:version    # is the version right for this PR? Compares with origin/main
```

## Project layout

```
src/
  tokens/        CSS custom properties: primitives and semantic tokens
  typography/    Display, Heading, Body, Label, Mono
  atoms/         Button, Badge, Input, ... Built from tokens only
  molecules/     NavItem, TabStrip, Toast, ... Built from atoms
  organisms/     Sidebar, Modal, Card, ... Built from atoms and molecules
  templates/     DashboardLayout, LandingLayout, ... Page shells with slots
  provider/      CobaltProvider: injects tokens, sets data-theme
  utils/         Shared helpers, not exported
  index.ts       The public surface
scripts/         Export map, CSS bundle, version check, README stats
.storybook/      Storybook configuration
examples/        A runnable Astro app that proves the package works when installed
project/         The Quincy OS design handoff. Reference only, never shipped
.design-sync/    Preview cards and settings for syncing with the design system
```

## 1. Work starts with an issue

1. **Every piece of work has a GitHub issue first.** If none exists, open one before writing code. Say what will be built, why, and any design decisions.
2. Branch from the issue: `feat/123-my-component` or `fix/123-broken-thing`. Agents in a cloud session use the branch the session assigns.
3. Every commit and the PR reference the issue. The PR body says `Closes #123`, so the issue closes on merge.
4. **Out-of-scope discoveries are filed, not fixed.** Open an issue and carry on. Reference it in a code comment if it matters right there (`// TODO: see #42`).

## 2. Test first: red → green → refactor

**Every component is built across three commits.** No exceptions.

| Commit | Contains | Message |
| --- | --- | --- |
| Red | `MyComponent.test.tsx` and `MyComponent.stories.tsx`. The component does not exist yet, so the tests fail | `test(MyComponent): red — tests before implementation (#123)` |
| Green | The minimum `MyComponent.tsx` and `MyComponent.module.css` that pass | `feat(MyComponent): green — minimal passing implementation (#123)` |
| Refactor | Clean-up, shared patterns, tighter CSS. Tests still pass | `refactor(MyComponent): clean up implementation (#123)` |

- A passing test proves nothing until you have seen it fail, for the reason you intended.
- When a coverage gap appears, ask what behaviour is untested and add that test. Do not exclude the file.
- **Never skip, disable or delete a test to get green.** Never lower a threshold.
- Every coverage exclusion in `vitest.config.ts` has a written reason.
- Every variant prop is exercised in a test.
- Interactive components test user events with `@testing-library/user-event`. Storybook `play` functions cover integration-level interaction.

## 3. Quality gates

| Gate | When | What |
| --- | --- | --- |
| Test & Coverage | every push and PR | typecheck → coverage → library build |
| Storybook Build | every push and PR | Storybook builds, and every asset it links to exists |
| Version Check | every PR | The version matches what changed. See [Versions and releases](#versions-and-releases) |
| PR size | every PR | At most 400 changed lines in 20 files. See [Commits and PRs](#5-commits-and-prs) |

Coverage is a hard floor: **100% lines, branches, functions and statements.** Every check must be green before a merge. There is no lint step and there are no git hooks yet, so run the typecheck and coverage yourself before you push.

## 4. Architecture rules

### Components

- **Atomic design.** A level imports from its own level or below, never above. Otherwise one small component pulls in half the library.
- **Components are presentational.** They take props and hold no business logic and fetch no data. Use hooks, state or browser APIs only when the component cannot work without them: the rest then render to plain HTML in Astro with no JavaScript.
- **Logic is pure and takes its dependencies as arguments**, in `scripts/` and `src/utils/` too, so it can be tested without the real thing.
- **No `any`.** Every component has a named, exported props interface (`ButtonProps`), re-exported from its `index.ts`.
- **Every export in `src/` has a JSDoc comment**: what it does, and why when that is not obvious. No types in the comment; TypeScript owns them. The comments ship in the type declarations, so every app sees them on hover.
- **A component is five files**, in its own directory:

```
atoms/MyComponent/
  MyComponent.tsx          implementation
  MyComponent.module.css   styles
  MyComponent.test.tsx     unit and interaction tests
  MyComponent.stories.tsx  one story per variant and state
  index.ts                 re-export
```

Then export it from the level's `index.ts` and from `src/index.ts`, and run `npm run gen:exports`. A story's `title` starts with its level (`Atoms/MyComponent`), which is how Storybook groups them.

### CSS

- **CSS Modules only.** No Tailwind, no styled-components, no inline styles: a library must not force a styling tool on its apps. The one exception is a value computed at runtime, such as the width of a progress bar.
- **Every value is a design token**: `var(--accent-default)`, never `#2563EB`. Themes work by swapping tokens.
- Tokens live in `src/tokens/index.css`. Primitives use short scale names (`--cobalt-*` for the blue ramp, `--black-*`, `--crimson-*`, `--silver-*`, `--space-*`, `--radius-*`, `--text-*`). Semantic tokens are unprefixed (`--bg-base`, `--text-primary`).
- Dark is the default (`:root`). Light overrides it with `[data-theme="light"]`, set by `CobaltProvider` or on any ancestor element.

### Interface

- **UI meets the [Front-End Checklist](https://frontendchecklist.io)**: its accessibility, CSS and JavaScript rules, per component. Critical rules always, High rules for anything new.
- **Browser support:** Baseline Widely available with no fallback. Newly available only behind feature detection with a working fallback. Nothing outside Baseline in core functionality. Before building UI, look the task up in Google's Modern Web Guidance: use the `modern-web-guidance` skill if your session has it, otherwise run `npx -y modern-web-guidance@latest search "<task>"`. Retrieve the guide and follow it. Name the guide ids in the PR. This repo's own rules win where they differ. Do not copy the skill into this repo.
- Use the native element before writing a custom one: `<dialog>`, `popover`, `<details>`.

### Do not hand-edit

- The README between `<!-- STATS:START -->` and `<!-- STATS:END -->`. `npm run version-packages` rewrites it.
- The `exports` map in `package.json`. `npm run gen:exports` rewrites it.

## 5. Commits and PRs

- **Conventional commits**: `type(scope): description (#issue)`. Types: `feat`, `fix`, `test`, `refactor`, `docs`, `chore`, `ci`. The PR title follows the same form.
- The PR body follows `.github/PULL_REQUEST_TEMPLATE.md`, including **evidence it works at runtime**: what you ran in Storybook or a browser, and what you saw. Green CI is not evidence.
- **Keep the PR reviewable: at most 400 changed lines, added plus deleted, in at most 20 files.** Tests count. Lockfiles, generated files, whole-file deletions, plain moves and unchanged handbook kit files do not. Formatting goes in its own PR. Plan the split in the issue, and branch each PR from `main` when you can. CI fails a larger PR (`pr-size.yml`; PRs already open on 2026-12-27 are exempt). If it cannot be split, say why under Size in the PR and add the label `oversize`; past 1,000 counted lines, ask the owner first. How to measure, split and merge a stack: [Workflow](https://qiheme.github.io/handbook/#/standards/workflow).
- **Docs parity.** A PR that changes behaviour, structure, setup or conventions updates `README.md` and this file in the same PR.
- **No new dependency without discussion.** Open an issue first.
- **Say what you did not do.** Skipped steps, failing tests and unverified claims are reported, not hidden.
- Never put a secret in a file, a commit or the chat.

### Versions and releases

Cobalt is published to **GitHub Packages** with [Changesets](https://github.com/changesets/changesets). **Every PR that changes shipped files bumps the version itself.** There is no separate version PR. Merging to `main` publishes.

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

#### Breaking changes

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

#### What the `Version Check` job enforces

`scripts/check-version.mjs` compares the PR with its base branch. It fails when:

- the version is older than the base branch's
- the version is unchanged but shipped files changed: `src/**` (not tests or stories), `vite.config.ts`, `scripts/build-css-bundle.mjs`, or any `package.json` field except `version`, `scripts` and `devDependencies`
- the version is newer but `CHANGELOG.md` has no entry for it
- a `.changeset/*.md` file is left over

PRs that ship nothing (docs, CI, tests, stories) keep the current version.

#### When another release merges first

Your version is now taken, and `CHANGELOG.md` conflicts. Bump again on top of the new version:

1. Merge `main`. In the conflicts, take `main`'s `CHANGELOG.md`, README stats table and `version` in `package.json`. Keep your other `package.json` changes.
2. If you added a component, run `npm run gen:exports`.
3. Run `npx changeset` and `npm run version-packages` again.

#### How the release pipeline works

1. Your PR, with its version bump, merges to `main`.
2. The `changeset.yml` workflow runs the version check again, then `npm run release`. That publishes the new version to GitHub Packages, tags it and creates the GitHub Release. If the version is already published, it does nothing.

How an app installs Cobalt is in the [README](./README.md#install).

## 6. Deviations from the standard

Where this repo differs from the [handbook](https://qiheme.github.io/handbook/). None of these is a choice to be different: each is work not done yet. **Rule** is empty on purpose, because the conformance check accepts a gap whose rule id is listed here. Left empty, it keeps failing until the gap is closed. The full list is in [#29](https://github.com/Q-Labs/cobalt/issues/29). Remove a row when its issue closes.

| Rule | Standard | This repo | Reason | Tracking issue |
| --- | --- | --- | --- | --- |
| | ESLint, as `npm run lint` and in CI | No linter | Not done yet | #31, #33, #35 |
| | Prettier | No formatter | Not done yet | #48 |
| | husky: lint on commit, typecheck and coverage on push | No hooks | Not done yet | #34 |
| | `npm test` runs once | It starts watch mode | Not done yet | #32 |
| | Node 24 | Node 22, and no `engines` field | Not done yet | #45, #46 |
| | Vite 8, Vitest 5, Storybook 10, at most one major behind | Vite 6, Vitest 3, Storybook 8 | Not done yet | #47 |
| | JSDoc on every export, enforced by `eslint-plugin-jsdoc` | 5 of 138 exports have it. Add it to anything you write or change | Not done yet | #75 |
| | A `verify` skill for proving a change at runtime | None. Use Storybook and a browser | Not done yet | #37 |
| | `AGENTS.md` and Copilot's file point here | No `AGENTS.md`, and Copilot's file is a copy | Not done yet | #44 |
| | Issue forms and Dependabot | Neither | Not done yet | #36, #49 |
| | Themes declare `color-scheme`; no `@import` in the shipped CSS | Not met | Not done yet | #59 |

## 7. Environment gotchas

- **jsdom does not lay anything out.** A unit test cannot see a media query, an overflow or a hidden sidebar. Check anything responsive in a real browser, at phone, tablet and desktop widths.
- **jsdom has `<dialog>` but not `showModal()` or `close()`.** `src/test-setup.ts` stands in for them. Escape, focus containment and an inert page are the browser's own: check them in a real one.
- **Class names in tests are not hashed** (`classNameStrategy: 'non-scoped'`), so `toHaveClass('layout')` works there. In an app the names are hashed.
- **`check:version` compares with `origin/main`.** Run `git fetch origin main` first, or it compares with an old version.
- **`^0.9.0` does not accept 0.10.0.** In 0.x, a caret range takes patches only, so each app has to choose every minor.
- **Cloud sessions:** Chromium is pre-installed; never run `playwright install`. Outbound internet is allow-listed.
