# Design System — Emerald Noir

The interface follows the supplied reference's calm editorial portfolio direction: a light, paper-like reading surface, deep emerald accents, serif display type, restrained cards, and a dark forest theme with soft greenery. This document records the implemented tokens and rules rather than a separate visual language.

## Design principles

- **Content first, quiet chrome.** Typography and spacing carry hierarchy; decoration stays restrained.
- **Honest empty states.** When content has not been published yet, sections explain what is coming instead of showing placeholder claims.
- **Bilingual by design.** English LTR and Persian RTL are first-class: layouts mirror direction, Persian uses Vazirmatn, and directional icons flip.
- **Accessible by default.** WCAG 2.2 AA targets, visible focus rings, semantic landmarks, keyboard-operable dialogs/menus/filters, reduced-motion support, and no horizontal overflow at narrow widths.
- **Long-session comfort.** Light mode uses soft off-white surfaces; dark mode uses tinted greens, not pure black/white.

## Color tokens

Tokens live in `src/styles/themes.css` and are exposed to Tailwind v4 via `@theme inline` in `src/styles/globals.css`. Components should use semantic tokens (`bg-background`, `text-muted-foreground`, `border-border`, `bg-primary`) rather than raw hex values.

| Role                   | Light     | Dark      |
| ---------------------- | --------- | --------- |
| `--background`         | `#f5f7f4` | `#101412` |
| `--foreground`         | `#101412` | `#f1f5f2` |
| `--card`               | `#ffffff` | `#19231e` |
| `--primary`            | `#167d55` | `#52b788` |
| `--primary-hover`      | `#116b47` | `#65c596` |
| `--primary-foreground` | `#ffffff` | `#101412` |
| `--secondary`          | `#28664f` | `#a8c5ae` |
| `--muted`              | `#e7ede8` | `#24312a` |
| `--muted-foreground`   | `#52635a` | `#9bafa3` |
| `--accent`             | `#d8ebdf` | `#244735` |
| `--accent-foreground`  | `#18382b` | `#d8ebdf` |
| `--border`             | `#dce5de` | `#2d3c33` |
| `--input`              | `#74867b` | `#6e8276` |
| `--ring`               | `#167d55` | `#52b788` |
| `--destructive`        | `#b42318` | `#f87171` |
| `--footer`             | `#0e3b2b` | `#0b1f17` |

`--input` is intentionally darker/lighter than `--border` so form fields and outline controls meet the 3:1 non-text contrast requirement. Warning, code, and footer tokens are also defined in `themes.css`.

## Typography

Fonts are self-hosted WOFF2 files under `public/fonts/` (no runtime font CDN requests).

- **Display / headings**: Lora (serif), with Persian pages switching to Vazirmatn.
- **Body / UI**: Manrope for interface text.
- **Reading text**: Inter for long-form paragraphs where configured in `typography.css`.
- **Code / metadata chips**: JetBrains Mono.
- **Persian**: Vazirmatn, sized slightly larger to preserve Persian legibility.

The type scale, reading widths, and article prose rules live in `src/styles/typography.css` and `src/styles/markdown.css`. Prose uses comfortable measure, clear heading hierarchy, table overflow wrappers, callout variants, code toolbars, figure captions, and task-list checkboxes.

## Layout and components

- **Shell**: `.shell` centers content up to `81rem` with fluid inline padding (`clamp(1.25rem, 4vw, 2.5rem)`). Sections use `.section` with fluid vertical padding.
- **Surfaces**: `.card-surface` and `.bento-card` define the standard border, radius, shadow, and card color. Radius tokens derive from `--radius: 0.75rem`.
- **Navigation**: desktop header with primary navigation, Career dropdown, theme and language controls, search trigger when enabled, and résumé action; mobile uses a Sheet drawer with grouped links and secondary Explore links. The Career dropdown opens when the pointer rests on it (Radix automatic activation with a short delay), closes on pointer leave/Escape, remains clickable and keyboard accessible, and resets on route change so navigating to Contact never reopens it.
- **Components**: shadcn/ui primitives (Radix-based) are copied into `src/components/ui/`; feature components compose them rather than creating parallel primitives.
- **Hero**: the default hero has no portrait and no logo. It uses the generated background image (`public/images/hero/hero-background-*.webp`) behind dark/light gradient overlays. The portrait frame is an opt-in variant: `site.portrait.mode === "placeholder"` shows the built-in neutral botanical artwork (`public/images/portrait-placeholder.svg`) with localized alt text, while `"photo"` requires an approved image and alt text. The About page uses the same opt-in portrait.
- **Grids**: card grids use adaptive column counts and stretch cleanly on wide screens; long-form pages keep a readable width with an optional sidebar/TOC.
- **Screenshots**: review captures for 1440×1000 desktop, 768×1024 tablet, 1920×1080 wide, and 390×844 mobile across light/dark and LTR/RTL live in `docs/screenshots/`.

## Themes

The header and mobile navigation use one toggle button that switches directly between `light` and `dark`. On a visitor's first visit, when no valid choice is stored, the initial theme is detected from `prefers-color-scheme` and saved immediately; later visits use the stored light/dark choice even if the operating system theme changes. The resolved theme is applied before paint (no flash), and `color-scheme` is set per theme so native controls match.

## Open Graph cards

Social previews use localized 1200×630 JPEG cards in `public/images/og/<section>-<locale>.jpg`, generated by `pnpm generate:og` with the Emerald Noir palette, Lora/Manrope/Vazirmatn typography, a botanical leaf motif, and mirrored RTL layouts for Persian. The default fallback is `public/images/og-default.png`. Content covers are used when they are raster images; SVG covers fall back to the section card. Keep card copy honest and derived from published content/translations.

## Motion

- Page/hero entrance animations are subtle and short; hover transitions use 150ms easing.
- Theme toggles use a **460ms eased full-page cross-fade** (View Transitions API) so gradients, images, borders, and text all change together. Browsers without View Transitions fall back to a 460ms CSS token transition covering colors, shadows, opacity, and filters.
- `prefers-reduced-motion: reduce` collapses animations and transitions inside the app and its portals. The override is scoped (not universal) so third-party layout engines such as Mermaid can still measure temporary nodes.
- Mermaid diagrams render in the active theme with a fallback text description when rendering fails.

## Seasonal ambient background

A decorative fixed layer (`src/components/layout/AmbientBackground.tsx`, `src/styles/ambient.css`) renders seasonal particles behind page content without blocking pointer events or affecting layout. It determines the visitor’s context locally in the browser:

- **Season**: meteorological season from the local date, flipped for the southern hemisphere. Hemisphere is approximated from the browser time zone and locale region; no geolocation permission or location data is used.
- **Day/night**: local clock, with 06:00–17:59 treated as day and 18:00–05:59 as night. The context refreshes every minute.
  All four seasons share a local accumulation cycle (600ms per step, 0–100, threshold 70 ≈ 42 seconds). Seasonal ground banks grow smoothly at the viewport bottom from 4px to their seasonal maximum (32–42px), and once accumulation reaches 70% a small seasonal vignette pops in at the bottom-right. The ground and vignette sit above page content but below the header and footer, are decorative/pointer-transparent, and unmount with the ambient layer when paused or reduced motion is active.

- **Winter**: distinct six-arm snowflakes drift and tumble; a snow bank grows to 42px and reveals an Emerald Noir snowman.
- **Spring**: soft blossom petals fall (night adds glowing fireflies); a blush petal drift grows to 32px and reveals a blossom sprig with a butterfly.
- **Summer**: warm floating pollen motes by day or glowing fireflies by night; a green meadow bank grows to 34px and reveals sunflowers (with extra firefly glow at night).
- **Autumn**: falling golden/terracotta leaves (night adds fireflies); a leaf drift grows to 36px and reveals a small pumpkin.

Ambient color tokens live in `themes.css` and adapt to both themes:

| Token                       | Light     | Dark      |
| --------------------------- | --------- | --------- |
| `--ambient-snow`            | `#6f9ab3` | `#eef7fb` |
| `--ambient-snow-bank`       | `#e3eef5` | `#c9deea` |
| `--ambient-snow-bank-light` | `#f7fbfd` | `#eef6fa` |
| `--ambient-snow-bank-shade` | `#bcd4e3` | `#92b0c2` |
| `--ambient-leaf-a`          | `#b5651d` | `#d98a3e` |
| `--ambient-leaf-b`          | `#d49a2a` | `#f1c56b` |
| `--ambient-petal-a`         | `#c97388` | `#e6a3b5` |
| `--ambient-petal-b`         | `#ecc0cc` | `#f5d6de` |
| `--ambient-mote`            | `#c08a2e` | `#e8c779` |
| `--ambient-firefly`         | `#8a7a22` | `#b7e36f` |

The footer includes a **Background animation** switch (localized, `role="switch"`) that pauses or resumes the layer and stores the choice in `localStorage` under `zahra-ambient-motion` (`on`/`off`). When `prefers-reduced-motion: reduce` is active, the animation is unmounted and the switch is disabled. Particles animate only `transform` and `opacity`, are `aria-hidden`, and are hidden in print.

### Seasonal interactions

Clicking a non-interactive part of the page triggers a short seasonal reaction without blocking links, buttons, inputs, or other controls:

- **Spring:** a small cluster of four differently colored flowers (rose, gold, cream, lavender) blooms at the pointer.
- **Summer:** a leafy green tree sprouts and sways at the pointer.
- **Autumn:** a burst of golden, terracotta, and blush leaves scatters outward.
- **Winter:** a puff of six snowflakes bursts outward.

Every seasonal vignette is clickable (pointer cursor) and launches **one matching projectile**. That projectile travels through **three randomized hops**, and each hop stays in place for **500ms at the landing point** before moving on (950ms travel + 500ms hold per hop, 4.35s total across three arcs with random waypoints). A soft seasonal impact burst appears at each landing; after the final 500ms hold, the vignette hops and relocates to the next bottom position (cycling through right, left, center, and center-right slots). A short busy lock prevents overlapping throws. The moving projectile is deliberately enlarged (21px snowball, 31px butterfly, 17px firefly, 26×32px acorn) with an extra invisible hit area and pointer cursor for easy clicking; if the visitor clicks it mid-flight, it reverses along a single return arc (900ms), hits the originating vignette with an impact burst and a 540ms squash-and-wobble reaction, then the vignette relocates.

- **Winter snowman:** one snowball bouncing through three random hops with three snow puffs.
- **Spring blossoms:** one fluttering butterfly with three random hops and blush impact bursts.
- **Summer sunflowers:** one glowing firefly with three random hops and golden impact bursts.
- **Autumn pumpkin:** one spinning acorn with three random hops and amber impact bursts.

All click effects live in a fixed, pointer-transparent, `aria-hidden` interaction layer above page content; they last roughly 1.5–3.1 seconds and clean up automatically. They are removed together with the ambient layer when the footer switch is off or `prefers-reduced-motion: reduce` is active.

## Accessibility and RTL rules

- Every page has one main `<h1>`, landmark regions, a skip link, and logical heading order. MDX bodies start with an intro and use H2/H3 headings; the TOC is generated from those headings.
- Accessible names include visible text where required (e.g., language and search triggers) to satisfy WCAG 2.5.3.
- Icon-only controls have localized accessible labels. External links announce new tabs where appropriate; external links use `rel="noopener noreferrer"`.
- Persian pages set `lang="fa"` and `dir="rtl"`. Use logical CSS properties (`margin-inline`, `padding-inline`, `inset-inline`) and mirror directional icons; avoid hard-coded left/right spacing.
- All interactive controls are keyboard reachable with visible focus rings. Command palette, dialogs, accordions, tabs, and lightboxes manage focus and can be dismissed with Escape.
- Automated axe checks cover key production and fixture pages, both themes, Persian pages, and the search dialog in Playwright; manual checks still matter before launch.

## Print

`src/styles/print.css` provides a print-friendly résumé and article layout: navigation, actions, and non-essential surfaces are hidden, colors switch to ink-friendly values, and links remain readable.
