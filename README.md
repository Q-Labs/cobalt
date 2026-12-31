# Cobalt

> React component library for the Quincy OS design system by Cloud129 Technologies.

[![CI](https://github.com/q-labs/cobalt/actions/workflows/ci.yml/badge.svg)](https://github.com/q-labs/cobalt/actions/workflows/ci.yml)
[![Storybook](https://img.shields.io/badge/Storybook-live-FF4785?logo=storybook&logoColor=white)](https://q-labs.github.io/cobalt)
[![npm](https://img.shields.io/badge/npm-%40q--labs%2Fcobalt-blue)](https://github.com/q-labs/cobalt/packages)

Dark-first. Cobalt and crimson. Space Grotesk / DM Sans / JetBrains Mono.

> **Beta.** Until 1.0.0, any minor release (0.8 to 0.9) can include breaking changes. Read the [changelog](./CHANGELOG.md) before you upgrade: breaking entries from here on start with "Breaking:". From 1.0.0, breaking changes will only come in major releases.

---

## Install

Add to your **user-level** `~/.npmrc` (not your project's repo-tracked `.npmrc` — keep the token out of source control):

```
//npm.pkg.github.com/:_authToken=${GITHUB_TOKEN}
```

Add to your **project** `.npmrc` (safe to commit — no secrets):

```
@q-labs:registry=https://npm.pkg.github.com
```

Set `GITHUB_TOKEN` to a GitHub PAT with `read:packages` scope, or use your CI provider's built-in token. Then install:

```bash
npm install @q-labs/cobalt
```

## Usage

```tsx
import { CobaltProvider, Button, Badge } from '@q-labs/cobalt'
import '@q-labs/cobalt/styles.css'

export default function App() {
  return (
    <CobaltProvider>
      <Button variant="primary">Launch</Button>
      <Badge variant="active">Active</Badge>
    </CobaltProvider>
  )
}
```

### Per-component imports (optional, for leaner bundles)

If your app only uses a few components and you want to avoid shipping the full stylesheet, import each component from its own subpath. Each subpath pulls only that component's JS and CSS:

```tsx
import { CobaltProvider } from '@q-labs/cobalt/CobaltProvider'
import { Button } from '@q-labs/cobalt/Button'
import { Badge } from '@q-labs/cobalt/Badge'
// Skip '@q-labs/cobalt/styles.css' — each component imports its own scoped CSS.

export default function App() {
  return (
    <CobaltProvider>
      <Button variant="primary">Launch</Button>
      <Badge variant="active">Active</Badge>
    </CobaltProvider>
  )
}
```

`CobaltProvider` injects design tokens automatically. Both import styles can be mixed; with proper ESM tree-shaking they produce equivalent bundles, but the subpath form is a guaranteed-minimal entrypoint for bundlers that don't fully tree-shake CSS side-effects through the root barrel.

---

## Using with Astro

Cobalt works in [Astro](https://astro.build) with **zero client JavaScript**. Every component is purely presentational (no hooks, state, context, or browser APIs), so Astro server-renders them to static HTML — you only need an island (`client:*`) for genuinely interactive components.

Install the React renderer alongside Cobalt:

```bash
npm install @q-labs/cobalt @astrojs/react react react-dom
npx astro add react
```

Import the stylesheet once and set the theme on an HTML element — in `.astro` files you set `data-theme` directly instead of using `<CobaltProvider>`:

```astro
---
// src/layouts/Base.astro
import '@q-labs/cobalt/styles.css'
---
<html lang="en" data-theme="dark">
  <body><slot /></body>
</html>
```

Then use components in any `.astro` page. **With no `client:*` directive, Astro renders them to static HTML and ships no component JS:**

```astro
---
import { Heading, Button, Badge, Card } from '@q-labs/cobalt'
---
<Card title="Status">
  <Heading level={2}>Hello</Heading>
  <Badge variant="active">Active</Badge>
  <Button variant="primary">Get started</Button>
</Card>
```

Reach for `<CobaltProvider>` only inside a React island that needs to override the theme for a hydrated subtree. A runnable proof-of-concept (with a `verify:zero-js` check) lives in [`examples/astro-smoke-test`](./examples/astro-smoke-test).

---

## Components

<!-- STATS:START -->
| Metric | Value |
|---|---|
| Version | `v0.10.0` |
| Total components | 53 |
| Typography | 5 |
| Atoms | 17 |
| Molecules | 16 |
| Organisms | 11 |
| Templates | 4 |
| Test coverage | 100% |
<!-- STATS:END -->

### Typography
`Display` `Heading` `Body` `Label` `Mono`

### Atoms
`Button` `Badge` `Tag` `Avatar` `Input` `ProgressBar` `ProgressMini` `StatusDot` `Divider` `NavBadge` `LogoMark`

### Molecules
`NavItem` `MetricCard` `StatItem` `SignalItem` `TimelineItem` `MissionItem` `UserBlock` `ContactItem` `QuickStatRow` `SkillRow` `ExperienceRole` `EducationEntry`

### Organisms
`Card` `TopNav` `Topbar` `Hero` `ProjectCard` `FeatureCard` `Sidebar` `StatsRow` `ExperienceBlock` `StatusBar`

### Templates
`DashboardLayout` `PortfolioLayout` `ResumeLayout` `LandingLayout`

---

## Development

```bash
npm run storybook        # Component explorer on :6006
npm run test:coverage    # Run tests with 100% coverage enforcement
npm run typecheck        # TypeScript type check
npm run build            # Library build → dist/
npm run build-storybook  # Static Storybook → storybook-static/
```

CI fails a pull request over 400 changed lines or 20 files. If it can't be split, say why in the PR and add the `oversize` label.

## Publishing

Each PR that changes the package bumps its own version, and merging it publishes. See [CLAUDE.md](./CLAUDE.md) for the contributor workflow.

---

## Design Tokens

Import tokens directly for custom integrations:

```css
@import '@q-labs/cobalt/tokens';
```

Token categories: color primitives (`--cobalt-*`, `--black-*`, `--crimson-*`, `--silver-*`, `--amber-*`), semantic colors (`--bg-base`, `--text-primary`, `--accent-default`), typography scale, spacing, border radius.

### Warm: "happening now"

| Token | Use | Dark | Light |
|---|---|---|---|
| `--warm-default` | Fills, dots and bars for a live state | `#E8A33D` | `#B45309` |
| `--warm-text` | Warm text on any surface (4.5:1 or better) | `#F3C77A` | `#8A4B08` |
| `--warm-subtle` | Tinted background behind warm text | amber at 14% | amber at 10% |
| `--text-on-warm` | Text on a `--warm-default` fill | `#1A1206` | white |

Warm means something is happening now: boarding, a live disruption, a shared arrival. It never means a warning; use `--status-warning` for that. Contrast is checked in `src/tokens/tokens.test.ts`.

---

## License

MIT © Cloud129 Technologies
