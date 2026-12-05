# 09 · Light theme (switchable, dark by default)

Mission 2026-12-04-rabdi-support, T10, from owner request A10: a light theme in addition to dark,
aligned to **the palette only** of arkiv.network, switchable, **dark by default**. Spec, not code.
It extends 01 (tokens) and sits beside 08 (network picker) in the top bar.

## What is Arkiv's and what stays ours

| Taken from arkiv.network | Stays ArkivAgent's |
| --- | --- |
| Colour values only: backgrounds, ink, greys, borders, the brand orange and blue, the status colours | Fonts (Inter, JetBrains Mono; arkiv.network uses IBM Plex Mono everywhere, not copied) |
| | Type scale, spacing, radius, motion, icons, layout, components |
| | No `[ ARKIV ]` bracket wordmark, logo, imagery, 3D block art or skeuomorphic inset button shadows |

## 1 · The arkiv.network palette

Read from the live site's CSS custom properties and computed styles on 2026-12-04 (home page,
cookies rejected). arkiv.network is a **light** site: white and sand page areas, near-black ink,
dark ink buttons, the orange as a highlight, and one large section in deep blue. It has no dark mode
of its own on the marketing site (only a `.dark` sidebar set from its component library, unused on
the page).

| arkiv.network variable | Hex | Where it is used there |
| --- | --- | --- |
| `--bg-surface`, `--n-0` | `#FFFFFF` | Main page background, cards |
| `--arkiv-sand` | `#F6F4EF` | Warm alternate section background |
| `--arkiv-stone` | `#E9E6DE` | Warm divider / panel tone |
| `--n-page` | `#F2F2F7` | App page background token |
| `--n-100` | `#F3F4F6` | Quiet fills |
| `--n-200` | `#E5E7EB` | Borders, table rules |
| `--n-300` | `#D1D5DB` | Stronger borders |
| `--n-500` | `#6B7280` | Muted text |
| `--n-700` | `#374151` | Body text (most text on the page) |
| `--arkiv-ink` | `#111111` | Headings, primary button fill, strong borders |
| `--arkiv-orange` | `#FE7446` | Brand highlight: emphasised words, comparison column, the 3D blocks |
| `--arkiv-orange-dark` / `-pressed` / `-deep` | `#E5673F` / `#C9542F` / `#C2541C` | Orange hover, pressed, deep text |
| `--arkiv-blue` | `#181EA9` | Large brand section background, blue highlights |
| `--arkiv-blue-dark` / `-pressed` | `#1518A0` / `#0F127A` | Blue hover, pressed |
| `--success` / `--success-bg` | `#1B7A4C` / `#E6F4EC` | Status |
| `--warning` / `--warning-bg` | `#B97500` / `#FFF4D6` | Status |
| `--danger` / `--danger-bg` | `#B42318` / `#FEE4E2` | Status |
| `--info` / `--info-bg` | `#1849A9` / `#DCE7FB` | Status |
| (computed, links) | `#1863DC` | Inline link / small blue accents |
| `--shadow-soft` | `0 2px 15px -3px #00000012, 0 10px 20px -2px #0000000A` | Soft card elevation |

## 2 · Light token set

One token name, two values. Every token in 01 and `globals.css` gets a light value. Ratios are
WCAG 2.1 contrast, measured on light `surface` (#FFFFFF) and on light `canvas` (#F6F4EF); "tint" is
the 12% chip fill from 01 over white. AA needs 4.5:1 for text, 3:1 for UI parts and large text.

### Backgrounds

| Token | Dark (01, unchanged) | Light | Source on arkiv.network | Notes |
| --- | --- | --- | --- | --- |
| `canvas` | `#07090F` | `#F6F4EF` | `--arkiv-sand` | Page background. Warm sand, not grey, so the light theme reads as Arkiv's |
| `surface` | `#0D111A` | `#FFFFFF` | `--bg-surface` | Cards, table body, panels |
| `raised` | `#141A26` | `#F3F4F6` | `--n-100` | Hovered rows, inputs |
| `overlay` | `#1B2232` | `#FFFFFF` + `--shadow-soft` + `border.default` | `--bg-surface`, `--shadow-soft` | Menus, tooltips, modals, command palette. In light, elevation is shadow, not a lighter step |

### Borders

| Token | Dark | Light | Source | Ratio (white / sand) |
| --- | --- | --- | --- | --- |
| `border.subtle` | `#1F2737` | `#E9E6DE` | `--arkiv-stone` | decorative |
| `border.default` | `#2A3447` | `#D1D5DB` | `--n-300` | decorative |
| `border.control` | `#626E88` | `#6B7280` | `--n-500` | 4.83 / 4.40 (needs 3:1) |

### Text

| Token | Dark | Light | Source | Ratio white / sand / tint |
| --- | --- | --- | --- | --- |
| `text.primary` | `#E8ECF4` | `#111111` | `--arkiv-ink` | 18.9 / 17.2 / 14.6 |
| `text.secondary` | `#A3AEC2` | `#374151` | `--n-700` | 10.3 / 9.4 / 8.4 |
| `text.tertiary` | `#8590A6` | `#5F6672` | `--n-500`, darkened | 5.78 / 5.26 / 4.94. Arkiv's own `#6B7280` is 4.40 on sand, so it fails AA on our canvas (footer, captions) |
| `text.disabled` | `#566175` | `#9CA3AF` | Arkiv grey family | exempt (disabled only, never information) |

### Meaning colours

Each meaning keeps one colour per theme, and colour is still never the only signal (01).

| Token | Dark | Light | Source | Ratio white / sand / tint | Why |
| --- | --- | --- | --- | --- | --- |
| `accent` (text, links, selection, focus) | `#3DDCC5` | `#B3461A` | `--arkiv-orange` family, deepened | 5.52 / 5.02 / 4.65 | Arkiv's brand colour becomes our action colour. `#FE7446` itself is 2.69:1 on white, too pale for text |
| `accent.fill` (primary button, active toggle) | `#3DDCC5` | `#FE7446`, hover `#E5673F` | `--arkiv-orange`, `-dark` | 2.69 on white (hover 3.31); the ink label (7.0:1) identifies the button, so no 3:1 fill needed | Button text uses `on-accent` |
| `on-accent` | `#04201C` | `#111111` | `--arkiv-ink` | 7.01 on `#FE7446`, 5.70 on hover | Same pattern as dark: dark text on a bright fill. White on orange is 2.69, not allowed |
| `ai` | `#A99BFF` | `#181EA9` | `--arkiv-blue` | 11.7 / 10.6 / 9.3 | Arkiv's second brand colour carries the AI meaning. Distinct from orange (3.5:1 between them) |
| `live` | `#4ADE80` | `#1B7A4C` | `--success` | 5.34 / 4.86 / 4.53 | |
| `warn` | `#F5B544` | `#8F5B00` | `--warning`, darkened | 5.73 / 5.21 / 4.84 | Arkiv's `#B97500` is 3.41 on sand: fine for icons and fills, too pale for warning text |
| `danger` | `#FF7A7A` | `#B42318` | `--danger` | 6.57 / 5.98 / 5.40 | |
| `info` | `#6CB6FF` | `#374151` (neutral) | `--n-700` | 10.3 / 9.4 / 8.4 | See below |
| `focus` (ring) | `#7FF5E3` | `#B3461A` | orange, deepened | 5.52 on white, 5.02 on sand | 2 px ring, 2 px offset, as 01 |

**Why `info` goes neutral in light.** Arkiv's `--info` `#1849A9` sits right beside `--arkiv-blue`
`#181EA9`, which carries `ai` here. Two near-identical blues would blur "a model wrote this" with
"a neutral note". Info is the lowest-stakes meaning and always comes with an icon, so in light it
uses ink-grey text on a grey tint. External explorer links, which 01 colours `info`, use `accent`
in light like every other link.

**Tints.** The 01 rule (meaning colour at 12% fill, 28% border, text in the full colour) works
unchanged in light with these values; every tint ratio above is at least 4.53. No separate
`-bg` tokens are needed. The result is visually close to Arkiv's own `--*-bg` colours.

### Hero glow

| | Dark | Light |
| --- | --- | --- |
| Page header glow | `accent` at 10% | `#FE7446` at 8% over sand, same shape and size |
| Ask input glow | `ai` at 8% | `#181EA9` at 6% |

Both still switch off under `prefers-reduced-transparency`.

### Chart series

Graphical parts need 3:1 against their background. Charts sit on `surface` (white).

| Order | Dark (01) | Light | Source | Ratio on white / sand |
| --- | --- | --- | --- | --- |
| 1 | accent `#3DDCC5` | `#E5673F` | `--arkiv-orange-dark` | 3.31 / 3.01 |
| 2 | ai `#A99BFF` | `#181EA9` | `--arkiv-blue` | 11.7 / 10.6 |
| 3 | info `#6CB6FF` | `#B97500` | `--warning` | 3.75 / 3.41 |
| 4 | warn `#F5B544` | `#1B7A4C` | `--success` | 5.34 / 4.86 |
| 5 | pink `#F28FCB` | `#C2185B` | not on arkiv.network; added for a 5th hue | 5.87 / 5.34 |
| 6 | lime `#9BE15D` | `#1863DC` | arkiv.network link blue | 5.44 / 4.95 |

- Light reorders the series so the two blues (2 and 6) are never neighbours; a chart only reaches
  6 series rarely (05 caps compare at 4 cohorts).
- Line weight 1.5 px; area fill drops from 16% to 12% in light (pale fills on white read heavier
  than on ink). Gridlines `border.subtle`, axis text `text.tertiary`, as 01.
- Price chart, sparklines, retention marks and the cost breakdown bar all take these values.

### Decode map (3D graph) and its palette

- The 3D map and the records cloud stay a **dark panel in both themes**: canvas background
  `#07090F` (dark `canvas`), the archetype palette, link colours, particles, labels and their
  tooltips unchanged. The scene's glow, particles and 14 archetype colours are tuned for a dark
  space; a light 3D scene would need all of them redone and would lose the depth cue. A dark
  viewport inside a light page is a familiar pattern (maps, video, code), and arkiv.network itself
  puts a full-width dark-blue block inside its light page.
- The panel gets a 1 px `border.default` and the same radius as other cards, so it reads as a
  deliberate window, not a theme bug.
- Everything outside the canvas follows the theme: the legend, filters, map guide, record dialog,
  progress bar (07) and page chrome.
- Legend and map-guide swatches on a light surface: several archetype colours are pale (finance
  `#FFD76A`, files `#B8C4D9`, telemetry `#7FD4FF` are under 2:1 on white). In light, every swatch
  gets a 1 px ring of `#111111` at 20% so its shape is visible, and the label beside it carries the
  meaning (it already does).
- Decode progress fill (07) is `accent` to `ai`: orange to Arkiv blue in light. The moving sheen
  stays white at 10%.

### Other values that today are hard-coded

So the coder has the full list (light value in brackets):

- `html { color-scheme }`: `dark` → `light` in light, so scrollbars and native controls match.
- Popover shadows `rgb(0 0 0 / 0.45)`: Arkiv `--shadow-soft` in light.
- Skeleton shimmer (`text.primary` at 6%): works in both, no change.
- Graph tooltip HTML colours and `#000000` scene background: inside the dark panel, unchanged.
- `decode-view` legend fallback `#566175` and `map-guide` dots: use tokens (`text.disabled`, and
  the swatch ring above) so they follow the theme.

### Dark theme

Unchanged. arkiv.network has no dark look to align to, and the owner asked for the palette in the
new light theme only. (If the owner later wants the dark theme's accent to become Arkiv orange for
one brand colour across both, that is a separate change: `#FE7446` is 7.0:1 on dark `surface`, so
it would work.)

## 3 · The switch

### Placement

Right side of the top bar, between the command palette (⌘K) and the sync indicator:

```
◆ ArkivAgent  [ Rabdi testnet ▾ ]   Catalogue  Insights  …            ⌘K  ◐  ● Synced 3 s ago
```

- Not next to the network picker. The picker says *which data* you see and sits with the
  wordmark (08). The theme says *how it looks*, a viewer tool like ⌘K, so it sits with the tools.
  Two chips side by side at the left would also read as one control and crowd the identity area.
  The sync indicator stays last (02: always far right).

### Control

- An icon button, 32 px visible, 44 × 44 px hit area, no border at rest, `raised` fill on hover.
  Icon shows the current theme: moon (Dark), sun (Light), monitor (Match system); Lucide icons
  like the rest of the app.
- It opens a menu like the network picker's (same overlay, same keyboard model), three items:

```
┌────────────────────────────┐
│ Theme                      │
│ ☾ Dark          default  ✓ │
│ ☀ Light                    │
│ ▭ Match system             │
└────────────────────────────┘
```

- Why three and not a one-click toggle: the owner wants dark by default and the OS ignored unless
  chosen, so "follow my OS" must be an explicit option. A menu also matches the network picker, so
  the top bar has one menu pattern.
- Choosing applies at once, with no page reload and no transition on colours (a 150 ms cross-fade
  at most, none under reduced motion). Charts and canvases redraw with the new values.
- Command palette: "Switch to light theme" / "Switch to dark theme" / "Match system theme".

### Keyboard and screen readers

- Button: `aria-haspopup="menu"`, `aria-expanded`, name "Theme: Dark. Change theme".
- Menu: `role="menu"`, three `menuitemradio` items, `aria-checked` on the current one. Enter, Space
  or ↓ opens with focus on the current item; ↑/↓, Home/End move; Enter/Space choose; Esc or Tab
  close and return focus to the button.
- After a change, a polite live region says "Light theme on." Focus stays on the button.
- Tooltip "Theme" on hover and focus.

### 375 px

Row 1 at 375 px already holds the ◆ mark, the network chip, ⌘K and the sync indicator (08), and
a fourth 44 px control does not fit beside them. So:

- **400 px and wider:** the button is in the top bar as above.
- **Below 400 px:** the button leaves the top bar. The theme is set from the footer's "Theme" row
  (see below) and the command palette. Phones have no visible Search button (it shows from 768 px),
  so the footer row is their one tappable route.

### Footer

A small labelled control at the end of the footer, **below 400 px only**: "Theme" then a three-option
segmented control (Dark · Light · System), 44 px tall targets, `radiogroup` semantics with arrow
keys. From 400 px the top-bar button is the one control (owner, A19: the footer row duplicated it;
A21: keep it on phones, where the button doesn't fit).

### Default and persistence

- **Default: Dark**, for everyone, whatever the OS says. "Match system" is used only after the user
  chooses it.
- Stored in a first-party cookie `theme` with value `dark`, `light` or `system`, one year,
  `SameSite=Lax`. No cookie means dark.
- **No flash of the wrong theme:** the server reads the cookie and renders `<html data-theme="…">`
  in the first byte. For `system`, the server can't know the OS, so it renders
  `data-theme="system"` and the CSS resolves it with `prefers-color-scheme` alone. No inline script
  and no localStorage are needed (localStorage is invisible to the server, which is what causes the
  flash).
- An unknown cookie value is treated as `dark`.

### Shared links

The theme is **not** in the URL. It is the viewer's preference, not part of what a link shows:
someone opening a shared Tiramisu catalogue link should see Tiramisu (08) in *their* theme. This
also keeps one canonical URL per page. Screenshots for docs are taken by setting the cookie.

## 4 · Key pages in light (mock descriptions)

- **Shell:** sand canvas. White top bar at 90% with blur, `border.subtle` rule below. Ink wordmark
  with the ◆ in orange-text `#B3461A`. Nav links `#374151`, current link ink with a 2 px
  `#E5673F` underline (3.31:1 on white, a state indicator needs 3:1; `#FE7446` is 2.69). The network chip is white with a `#D1D5DB` border.
- **Catalogue:** white cards on sand with `#E9E6DE` edges. Dataset names ink, metadata `#5F6672`.
  The "live" pulse dot is `#1B7A4C`. Freshly changed rows flash the green tint. The page-header glow
  is a faint warm orange.
- **Catalogue detail:** code snippet in a `#F3F4F6` block with ink mono text. The "Open in data
  explorer" link is orange text.
- **Ask Arkiv:** the input sits on a faint blue glow. Interpretation chips are Arkiv-blue tints
  (`ai`). Refusal chips from 08 are amber-brown `warn` tints. The run button is filled `#FE7446`
  with ink text.
- **Insights / Financials:** white chart cards. Series start orange, Arkiv blue, amber. Stat tiles
  in ink, deltas green or red with an arrow. The history banner (08) is a grey `info` tint.
- **Arkiv-Decode:** page chrome light, with the 3D map as a dark rounded window. The progress bar
  (07) fills orange to blue, and the legend swatches sit on white with thin rings.

## 5 · Acceptance checks

Coder builds against these; QA verifies them. "Each page" means `/catalogue`, `/catalogue/[id]`,
`/insights`, `/financials`, `/ask`, `/decode`, plus the index-not-built and unknown-network
screens (08).

**Default and persistence**
1. With no `theme` cookie, each page renders dark, even with the OS set to light.
2. Choosing Light sets `theme=light`. A reload, a new tab and a direct link all open light, and the
   first paint is already light (QA: throttled reload, screenshot the first frame, with no dark flash).
3. Choosing Match system follows the OS, and changing the OS setting while the page is open switches
   the page without a reload.
4. No `theme` value appears in any URL, link or redirect. Shared links open in the opener's theme.
5. A garbage cookie value renders dark.

**Control**
6. At 400 px and wider, the theme button sits between ⌘K and the sync indicator, with a 44 × 44 px
   hit area and an icon matching the current theme.
7. Below 400 px, the top bar has no theme button and nothing overflows. The footer's segmented
   control and the command palette both change the theme. From 400 px the footer has no theme row
   (A19, A21).
8. Keyboard only: open, move, choose and Esc behave as specified, focus returns to the button, and a
   screen reader announces the name, the checked item and "Light theme on."
9. Switching applies without a reload, and charts and the decode canvas redraw in the new values.

**Palette and contrast (light)**
10. Every token in `globals.css` has a light value equal to section 2's tables. No component keeps
    a hard-coded dark colour outside the decode 3D panel (QA: grep for hex values outside
    `palette.ts` and the graph files).
11. An automated contrast check (axe or similar) on each page in light reports no text or UI-part
    failures. Spot checks: `text.tertiary` on sand at least 5.2:1, button text on orange at least 7:1,
    focus ring at least 3:1 against its background.
12. Chips and banners for live, warn, danger, ai, info and accent are readable in light (each
    at least 4.5:1 text on its tint).
13. Charts in light use the light series in order. Each series is at least 3:1 on white, and no two
    adjacent series are both blue.
14. The decode 3D map is a dark panel with a visible border in light. The legend swatches have rings,
    and the pale archetype swatches are visible on white.
15. Fonts are Inter and JetBrains Mono in both themes. No IBM Plex Mono, Arkiv logo, bracket
    wordmark or Arkiv imagery is used.

**Dark regression**
16. In dark, every page matches main pixel for pixel, apart from the new theme button (and, below 400 px,
    the footer theme row).

## Open points

- The dark theme stays as it is. Moving its accent to Arkiv orange is the owner's call (see Dark
  theme above).
- Pink (series 5) is not an arkiv.network colour. If the owner wants strictly Arkiv-only colours,
  the 5th series becomes `#374151` grey and charts with more than four series lean on labels.
