---
"@q-labs/cobalt": minor
---

Adds `Banner` (info, warning, danger, ok, unknown; danger is `role="alert"`, the rest `role="status"`; optional action), `Stepper` (“One fewer” / “One more” 44px buttons around a polite live value, with min, max and step), and `Checkbox` (a native checkbox where the whole row, 44px or taller, is the target). Badge gains an `unknown` variant with a dashed outline and its own icon. Modal's `responsive` variant now becomes a bottom sheet under 720px (was 640px) to match the layout breakpoint, and sheets clear the home indicator and use `92dvh`.
