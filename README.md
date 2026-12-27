# Zahra Eskandari — Portfolio

A bilingual (English / Persian RTL), static, accessible portfolio site for **Zahra Eskandari / زهرا اسکندری**. Built with Vite, React 19, TypeScript, Tailwind CSS v4, shadcn/ui, React Router, MDX and Zod, then prerendered to plain HTML for GitHub Pages.

## What is in the production site

The production content is intentionally small and honest: it publishes only confirmed basics and never invents projects, experience, education, certifications, skills, contact details, quotes, or personal stories.

- **Photo-free and logo-free by default.** The hero uses a generated background image and the site name in type. Optional portrait and logo slots exist and are disabled; the built-in neutral portrait placeholder can be enabled with one config switch (`site.portrait.mode = "placeholder"`).
- **Feature flags off by default.** Journal, Bookshelf, Beyond Code, GitHub integration, global search, contact form, and analytics are disabled until the owner enables them.
- **Drafts stay private.** Files marked `draft: true` and future-dated journal articles never appear in routes, HTML, sitemap, RSS, search indexes, or copied assets.
- **Localized static output.** Every enabled page is prerendered in English and Persian with clean trailing-slash URLs, localized 404 pages, canonical/hreflang metadata, theme persistence, and a persisted language switcher.
- **Seasonal ambient background.** A subtle browser-local layer chooses snow, blossom petals, pollen/fireflies, or autumn leaves from the visitor’s local season (including southern-hemisphere seasons) and day/night time. Each season accumulates a matching ground bank at the bottom and reveals a small vignette after enough buildup: spring blossoms and a butterfly, summer sunflowers (with night fireflies), an autumn pumpkin, and a winter snowman. Clicking the page blooms flowers in spring, grows a tree in summer, bursts leaves in autumn, or puffs snowflakes in winter; clicking any seasonal vignette (snowman, blossoms, sunflowers, pumpkin) launches one matching projectile through three random hops (950ms travel plus a 500ms pause at each landing, 4.35s total, with enlarged clickable projectiles) and relocates the vignette. Clicking the flying projectile makes it arc back, hit the vignette with a wobble and impact burst, and then relocate it. A footer switch pauses it and stores the choice in `localStorage`; reduced-motion visitors get no animation.

The full populated layout is exercised only by an isolated fixture dataset (`tests/fixtures/`), which is clearly labelled test content and is compiled out of production output.

## Requirements

- Node.js **22.22+** (developed on Node 24)
- pnpm **10.29.3** (see `packageManager` in `package.json`)
- Chromium for Playwright browser tests (`pnpm exec playwright install chromium`)

## Quick start

```bash
pnpm install
pnpm dev
```

Open <http://127.0.0.1:3031/>.

```bash
pnpm build          # production static build -> dist/
pnpm preview        # serve dist/ at http://127.0.0.1:4174/
pnpm test           # Vitest unit, component, and integration tests
```

## Scripts

| Script                                                 | Purpose                                                                                                   |
| ------------------------------------------------------ | --------------------------------------------------------------------------------------------------------- |
| `pnpm dev`                                             | Validate content, then start Vite on port 3031.                                                           |
| `pnpm dev:fixture`                                     | Same, with the isolated fixture dataset on port 3032.                                                     |
| `pnpm content:build`                                   | Generate `src/generated/`, validate content, and prepare `.site-public/`.                                 |
| `pnpm validate:content`                                | Run content validation and report warnings without building.                                              |
| `pnpm build`                                           | Full static production build, including prerender, sitemap, robots, and verification.                     |
| `pnpm build:fixture`                                   | Full static fixture build into `dist-fixture/`.                                                           |
| `pnpm build:subpath`                                   | Production build for `/zahra-portfolio/` into `dist-subpath/`.                                            |
| `pnpm preview` / `preview:fixture` / `preview:subpath` | Serve each built output locally.                                                                          |
| `pnpm verify:build`                                    | Re-run static output verification for the configured build.                                               |
| `pnpm test`                                            | Run all Vitest suites.                                                                                    |
| `pnpm test:e2e`                                        | Playwright checks against the production build.                                                           |
| `pnpm test:e2e:fixture`                                | Playwright checks against the populated fixture build.                                                    |
| `pnpm test:e2e:subpath`                                | Playwright checks for base-path deployment.                                                               |
| `pnpm typecheck`                                       | Regenerate production content types/manifest and run `tsc --noEmit`.                                      |
| `pnpm lint`                                            | ESLint across the repository.                                                                             |
| `pnpm format` / `format:check`                         | Prettier write / check.                                                                                   |
| `pnpm generate:og`                                     | Regenerate localized 1200×630 Open Graph cards in `public/images/og/` and `public/images/og-default.png`. |

## Project structure

```text
content/                 Owner-editable content (production)
public/                  Static assets, self-hosted WOFF2 fonts, images
src/
  app/                   Providers, routes, error boundary
  components/            Layout, navigation, content cards, MDX blocks, shadcn/ui
  config/                Site config, feature flags, navigation, i18n
  content/               Runtime content types and Zod schemas
  generated/             Generated manifest/modules/build info (ignored; rebuilt by content:build)
  lib/                   Portfolio queries, routing, SEO, URL/base-path, theme, GitHub
  styles/                Emerald Noir tokens, typography, Markdown, print styles
  locales/               English and Persian UI translations
scripts/                 Content pipeline, build, prerender, static outputs, verification
tests/
  unit/ component/ integration/   Vitest suites
  fixtures/              Isolated fixture content and public assets
  e2e/                   Playwright production, fixture, and subpath specs
docs/                    Design notes, content/deployment guides, review screenshots
```

## Documentation

- [CONTENT_GUIDE.md](CONTENT_GUIDE.md) — editing content, MDX components, feature flags, assets, and validation rules.
- [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md) — visual language, palette, typography, layout, accessibility, and motion.
- [DEPLOYMENT.md](DEPLOYMENT.md) — GitHub Pages root and repository-subpath deployment, environment variables, and CI.
- [docs/screenshots/index.txt](docs/screenshots/index.txt) — captured review screenshots for production, fixture, and subpath builds.
- [.opencode/skills/zahra-portfolio-content/SKILL.md](.opencode/skills/zahra-portfolio-content/SKILL.md) — project skill for agents: importing/editing data, assets, empty states, optional features, and SEO.

## Configuration

Public configuration lives in `src/config/site.ts` (names, portrait/logo opt-ins, résumé PDF, contact links, journal page size, form provider, GitHub settings) and `src/config/features.ts` (feature flags). Never put secrets in `VITE_*` variables. See [.env.example](.env.example) for the build-time variables `SITE_URL`, `BASE_PATH`, and `OUT_DIR`.

## Honest limitations

- The source repository behind the visual reference site could not be accessed publicly (only a redirecting GitHub Pages repository was visible), so this implementation follows the supplied reference assets and visual language rather than copying its source code.
- Production content contains no unverified personal, professional, or contact claims. Empty sections show purposeful empty states until the owner supplies approved content.
- The repository was delivered as files without initializing or pushing git; commits and deployments require explicit owner approval.
