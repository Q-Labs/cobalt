# @q-labs/cobalt

## 0.10.0

### Minor Changes

- Breaking: Modal is now a native `<dialog>`, so Android's back gesture closes it in Chrome instead of leaving the page. Its props are the same, and `onClose` is still a request: the modal stays until `open` is false. Who is affected: the modal now covers everything on the page whatever its `z-index`, such as a toast drawn above it. A test that looks for `[role="dialog"]`, `aria-modal` or an `inert` page needs to look for the `dialog` element or role instead. Tests in jsdom need `showModal` and `close` stubbed on `HTMLDialogElement.prototype`, and can't close the modal with a scripted Escape.

## 0.9.0

### Minor Changes

- f8b854b: DashboardLayout works on phones. Under 720px the sidebar hides if you pass `tabs` or set `sidebarFrom`; otherwise it stays, as before. The top bar clears the notch, and the content clears the home indicator. New props: `tabs` (a strip under the top bar), `bottomBar` (a main-action bar), `sidebarFrom` (`tablet` shows the sidebar from 720px, the default with `tabs`; `desktop` holds it back until 1100px) and `contentProps`. The shell is now sized with `100dvh`. Adds `TabStrip`, a sideways-scrolling tablist with arrow-key, Home and End navigation and 44px tabs. Topbar uses 16px side padding under 720px.

## 0.8.1

### Patch Changes

- e21102a: Every tertiary and status text colour now meets WCAG AA (4.5:1) on `--bg-base`, `--bg-surface` and `--bg-raised` in both themes. Dark `--text-tertiary` `#556070` → `#808A9C`. Light: `--text-tertiary` `#6B7A90` → `#566070`, `--status-active` `#059669` → `#065F46`, `--status-warning` `#D97706` → `#92400E`, `--status-info` cobalt-500 → cobalt-600, `--status-neutral` silver-500 → silver-600. Light badges get darker text as a result. Token names are unchanged.

## 0.8.0

### Minor Changes

- 74b7754: Adds the warm tokens for "happening now": `--warm-default`, `--warm-text`, `--warm-subtle` and `--text-on-warm`, in both themes, on a new `--amber-*` primitive ramp. Warm text is 4.5:1 or better on every surface; a new token test checks it. Warm never means a warning.

## 0.7.0

### Minor Changes

- a4f778a: Adds `Banner` (info, warning, danger, ok, unknown; danger is `role="alert"`, the rest `role="status"`; optional action), `Stepper` (“One fewer” / “One more” 44px buttons around a polite live value, with min, max and step), and `Checkbox` (a native checkbox where the whole row, 44px or taller, is the target). Badge gains an `unknown` variant with a dashed outline and its own icon. Modal's `responsive` variant now becomes a bottom sheet under 720px (was 640px) to match the layout breakpoint, and sheets clear the home indicator and use `92dvh`.

## 0.6.0

### Minor Changes

- 5a61e96: Touch sizes under 1100px wide. Button `md` (the default) is 44px tall (was 36px); Button `sm` keeps its 28px look but gets a 44px tap area; `lg` was already 44px. Input and Select are 44px tall (was 40px) with 16px text (was 14px), and Textarea text is 16px (was 14px), so iOS Safari does not zoom the page when a field takes focus. From 1100px wide nothing changes from 0.4.0.

## 0.5.1

### Patch Changes

- Fix `Modal` letting Tab leave the dialog when its last control is a native radio group. A radio group now counts as one Tab stop, and focus lands on the checked radio.

## 0.5.0

### Minor Changes

- 8b448d3: Add seven components: `Textarea`, `Select`, `Chip` and `Skeleton` (atoms), `SegmentedControl` and `Toast` (molecules), and `Modal` with `dialog`, `sheet` and `responsive` variants (organism). All built from existing tokens, with keyboard and screen-reader support.

## 0.4.0

### Minor Changes

- b4afb52: Tokens: dark-mode `--accent-hover` is now `--cobalt-600` (was `--cobalt-400`, which gave white button text only 3.68:1 contrast and failed WCAG AA) and `--accent-pressed` is now `--cobalt-700`. Primary buttons hover darker instead of lighter.

  New tokens (dark and light): `--accent-bar`, `--text-link`, `--text-link-hover`, `--focus-color`, `--focus-width`, `--focus-offset`, `--focus-ring`, `--border-strong-hover`, `--border-danger`, `--tint-subtle`, `--tint-default`, `--tint-strong`, `--bg-scrim`, `--ease-out`, `--duration-fast`, `--duration-base` (0ms under `prefers-reduced-motion`), and `--measure`.

## 0.3.0

### Minor Changes

- 0aed53b: Topbar: new optional `titleAs` prop (`'span' | 'h1' | 'h2' | 'h3'`, default `'span'`) so a Topbar used as a page header can expose its title as a heading. Existing usage is unchanged.

## 0.2.0

### Minor Changes

- 515951d: BREAKING: rename primitive CSS custom properties to drop the `--cobalt-` namespace so they match the Quincy OS design spec, and add a `--gradient-brand` token.

  Primitive renames (semantic tokens like `--bg-base`, `--text-primary`, `--accent-default` are unchanged):

  - `--cobalt-black-{50…950}` → `--black-{50…950}`
  - `--cobalt-blue-{50…950}` → `--cobalt-{50…950}`
  - `--cobalt-crimson-{50…900}` → `--crimson-{50…900}`
  - `--cobalt-silver-{50…900}` → `--silver-{50…900}`
  - `--cobalt-white` / `--cobalt-off-white` / `--cobalt-cream` → `--white` / `--off-white` / `--cream`
  - `--cobalt-font-*` → `--font-*`
  - `--cobalt-text-*` → `--text-*`
  - `--cobalt-weight-*` → `--weight-*`
  - `--cobalt-leading-*` → `--leading-*`
  - `--cobalt-tracking-*` → `--tracking-*`
  - `--cobalt-space-*` → `--space-*`
  - `--cobalt-radius-*` → `--radius-*`

  New: `--gradient-brand` is defined in both the dark and light token blocks.

  This is a breaking change for anyone referencing the old `--cobalt-*` primitive names directly. Released as a pre-1.0 minor bump.

## 0.1.1

### Patch Changes

- c8f9011: Add missing auth token line to consumer `.npmrc` install instructions in README.

## 0.1.0

### Minor Changes

- a196e32: Initial release of Cobalt — 43 React components across Typography, Atoms, Molecules, Organisms, and Templates. Includes a full CSS custom-property token system (cobalt + crimson palette, dark-first), 100% test coverage enforced via Vitest v8, Storybook 8 with play functions, dual ESM/CJS build via Vite lib mode, and GitHub Actions workflows for CI, Storybook Pages, README stats, and publishing.

- 2f18611: Refactored the build to support per-component imports with colocated CSS. Added `gen-exports.mjs` and `build-css-bundle.mjs` scripts; updated `vite.config.ts` to emit individual entry points and a single `styles.css` bundle alongside each component's scoped stylesheet.

- ad5edbe: Fixed Storybook deployment: excluded the `colocateCss` Vite plugin from the Storybook build and set the correct `base` path for GitHub Pages. Added CI workflow (`ci.yml`) and the Storybook publish workflow (`storybook.yml`).

- 62cb2e3: Rebranded the package scope from `@qiheme/cobalt` to `@q-labs/cobalt`. Updated repository, homepage, and bugs URLs. Adopted Changesets for version management and publishing — added `@changesets/cli`, `.changeset/config.json`, and the `changeset.yml` GitHub Actions workflow that opens a Version PR on pending changesets and publishes to GitHub Packages when that PR merges.
