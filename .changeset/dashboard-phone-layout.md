---
"@q-labs/cobalt": minor
---

DashboardLayout works on phones. Under 720px the sidebar hides, the top bar clears the notch, and the content clears the home indicator. New props: `tabs` (a strip under the top bar), `bottomBar` (a main-action bar), `sidebarFrom` (`tablet` shows the sidebar from 720px, the default; `desktop` holds it back until 1100px) and `contentProps`. The shell is now sized with `100dvh`. Adds `TabStrip`, a sideways-scrolling tablist with arrow-key, Home and End navigation and 44px tabs. Topbar uses 16px side padding under 720px.
