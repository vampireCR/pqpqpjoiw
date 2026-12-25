# Apple Book — Winter update (2026-12-25)

Static GitHub Pages site, no build step. Upload the whole folder to the repo root (keep `assets/` and `supabase/`),
then hard-refresh once (Ctrl+Shift+R) or reopen the installed PWA. No Supabase migration is needed.

## New files
| File | Role |
|---|---|
| `applebook-winter.js` | snowfall, frost switch, archive stamp, toggle |
| `applebook-polish.css` | scrolling, motion, press springs, numerals, frost + stamp styles |
| `applebook-polish.js` | chat pinning while media loads, like/repost spring |

`index.html` loads `applebook-winter.js` after the theme script, and `applebook-polish.js` + `applebook-polish.css` at the very end of `<body>`.
The stylesheet goes last on purpose: several legacy files inject `<style>` into `<head>` at runtime, and the polish layer must come after all of them.

## Snow and glow
- Depth is continuous (0..1), not three fixed buckets: size, speed, inertia, parallax and brightness all derive from it. Far dust, mid flakes (the biggest get a six-arm crystal, a few glint), near bokeh with a soft additive halo.
- Motion is inertial: each particle eases toward a target velocity, nearer ones more lazily.
- Natural swirl: three slow eddies built as the curl of a stream function, so the flow has vortices but no sinks or sources. Slow global gusts on top.
- Pointer wind is smoothed and decays to calm after 1.5 s of idle; the pointer also leaves a soft wake in nearby flakes.
- Scroll parallax (page and inner scrollers like chat): scroll distance is consumed with easing, near flakes shift more than far ones. A cold bloom at the top swells slightly while the page moves.
- No jitter on resize: the particle field is rescaled, not re-rolled, and repainted in the same task. The canvas uses `100lvh`, so mobile browser bars sliding in and out never resize it.
- Adaptive quality: if frames stay slow, the particle count steps down (to 40%) and recovers when comfortable. Mobile starts at 50%. `devicePixelRatio` capped at 2.
- Unchanged rules: `pointer-events:none`, pause on hidden tab, `prefers-reduced-motion` (one still frame, no drift), on/off button saved in `localStorage` (`applebook-winter`).
- Colours are graphite / silver / ice with saturation under .20, so the anti-blue audit in `applebook-theme.js` never repaints them (checked: zero repairs). Nothing writes inline styles per frame, because that audit observes style mutations.

## Winter features (my pick)
1. **Hairline frost on card edges.** Cards (`.c`, `.abx-card`, wall posts, bulletins) get a 1 px ring that is brightest in the top corners and fades down the sides, like frost creeping in from the window frame. It uses a masked `::before`, so it adds no layout, no extra DOM and no blue. Skipped inside custom profile layouts (`#lay`) so user themes keep their own look. It is tied to the snow toggle: snow off, frost off.
2. **Archive stamp.** Dec 1 – Dec 31: a round seal with the number of days left, "Archive, volume 2026 / until this volume is sealed". On Dec 31 it counts hours. Jan 1–7: "volume 2027 is open. First entry is yours." Shown at the top of Chronicle and Blogs, dismissible until the next day. Why: Apple Book is framed as an archive, so the year-end belongs in that voice (sealing a volume) rather than in garlands. The seal drops in with a small spring.

## Scroll and touch
- One source of truth for `scroll-behavior`: removed the three conflicting declarations (`styles.css`, `applebook-upgrade.js`, `applebook-chat-polish.js`); the polish layer sets smooth scrolling for the page only, and instant for chat, sheets and menus, so jumps to the latest message and scroll restoration are not animated.
- `overscroll-behavior: contain` on page body, chat, sheets, modals, popovers and chip rails; `scrollbar-gutter: stable` stops layout shift when a scrollbar appears; horizontal rails snap softly.
- Chat stays pinned to the newest message while photos, GIFs, videos and voice notes load, but only if you were already at the bottom. Reading older messages is never interrupted. Media gets a reserved minimum size until it loads.
- Tab transition no longer animates `filter: blur` (the main source of lag on long pages). It is now a short fade, with the first six blocks rising 10 px in a light stagger. Push/back slide is 26 px.
- Press springs (`scale` property, so existing transforms are untouched) on buttons, chips and pills; like / repost / heart buttons pop on tap.
- `tabular-nums` on timers, counters, times, meta lines and badges. Balanced headings, `text-wrap: pretty` for body text, visible keyboard focus.

## Cascade clean-up
- Removed duplicate `scroll-behavior` declarations (above).
- Not changed on purpose: the burgundy tokens. `applebook-upgrade.js` forces `--bl:#762b40!important` while `applebook-theme.js` defines `--ab-accent:#8f2947`. They are used by different rules, and merging them would change the accent colour on screens I could not test while signed in. Worth deciding on one value in a follow-up.
- Note: the app forces `data-theme="dark"` at runtime, so the light-theme variants of snow, frost and stamp are only a safety net.

## Service worker
Cache bumped to `applebook-shell-v30-winter-polish`; `applebook-winter.js`, `applebook-polish.js` and `applebook-polish.css` added to the precache list.

## Tested
Headless Chromium, mobile and desktop viewports: no script errors, theme audit repaired nothing, stamp and frost render, toggle persists. Not tested: signed-in screens (Supabase was unreachable in my sandbox), real touch devices, and iOS Safari.
