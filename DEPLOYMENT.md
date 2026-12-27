# Deployment Guide

The site is a fully static build output directory. It works at a domain root or under a repository subpath, and it is designed for GitHub Pages (including custom domains).

## Environment variables

| Variable    | Default               | Purpose                                                                                                                                                          |
| ----------- | --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `SITE_URL`  | `https://example.com` | Canonical origin (no trailing slash), used for canonical URLs, Open Graph, sitemap, RSS, and `robots.txt`. Set this to the real public origin before publishing. |
| `BASE_PATH` | `/`                   | Public path prefix. Use `/` for root/user/custom-domain sites, or `/<repo>/` for project pages (e.g. `/zahra-portfolio/`).                                       |
| `OUT_DIR`   | `dist`                | Output directory name.                                                                                                                                           |

These are build-time public variables, not secrets. Never place tokens, API keys, or private data in `VITE_*` variables.

Local examples:

```bash
# Production build at custom root domain
SITE_URL=https://zahra.example pnpm build

# Repository subpath build
SITE_URL=https://example.github.io BASE_PATH=/zahra-portfolio/ pnpm build
```

`pnpm build:subpath` runs the subpath configuration into `dist-subpath/` for local verification.

## What the build produces

`pnpm build` (via `scripts/build.ts`):

1. Validates content, copies only published assets to `.site-public/`, and generates `src/generated/` (manifest, MDX modules, build info, brand assets).
2. Runs Vite to produce the client bundle and an SSR bundle.
3. Prerenders every enabled route to `<route>/index.html` using an isolated Node worker, plus root and Persian `404.html` handling.
4. Writes `sitemap.xml`, `robots.txt`, and (when enabled and content exists) localized RSS feeds and search indexes.
5. Verifies every expected HTML file exists, internal/CSS references resolve under the configured base path, no draft/fixture/reference strings leaked into production, and required metadata/outputs are present.

The build fails on content validation errors or verification failures. The Mermaid package is only bundled when published content uses `<MermaidDiagram>`.

## GitHub Pages — repository subpath (project site)

Use this mode when the repository is published at `https://<owner>.github.io/<repo>/` (for example `https://omidnw.github.io/ZahraEskandari/`).

- Set repository variable `SITE_URL=https://<owner>.github.io`
- Set repository variable `BASE_PATH=/<repo>/` (or leave `BASE_PATH` unset and let `.github/workflows/deploy.yml` derive `/<repo>/` for non-`<owner>.github.io` repositories)

In GitHub: **Settings → Pages → Build and deployment → Source: GitHub Actions**. Then push to `main` (or run the Deploy workflow manually).

## GitHub Pages — user/root site

Use this when the repository is named `<owner>.github.io`, or when a custom domain serves the site at the root.

- `SITE_URL=https://<owner>.github.io` (or the custom domain origin)
- `BASE_PATH=/`

For a custom domain, add the domain in **Settings → Pages → Custom domain** and configure DNS with GitHub's documented records. Keep `SITE_URL` equal to the canonical origin (for example `https://zahra.example`).

The deploy workflow resolves defaults automatically:

- `SITE_URL` → repository variable, otherwise `https://<owner>.github.io`
- `BASE_PATH` → repository variable, otherwise `/` for `<owner>.github.io` repositories and `/<repo>/` for all other repositories

## CI and deploy workflows

- `.github/workflows/ci.yml` runs on pushes and pull requests: format check, lint, typecheck (which rebuilds production content), Vitest, production build + `verify:build`, and Playwright suites for production, fixture, and subpath builds. Failure reports are uploaded as artifacts.
- `.github/workflows/deploy.yml` runs on pushes to `main` and manual dispatch: builds with the resolved `SITE_URL`/`BASE_PATH`, uploads the Pages artifact from `dist/`, and deploys it with the official GitHub Pages actions.

Required secrets: none. Optional repository variables: `SITE_URL`, `BASE_PATH`.

## SEO and social artifacts

The build verifies canonical URLs, hreflang alternates, Open Graph/Twitter tags, JSON-LD, sitemap entries (including section Open Graph images), and the presence of every referenced `og:image` file under the configured base path. Localized 1200×630 cards live in `public/images/og/` and `public/images/og-default.png`; they are committed source assets, not build output. Run `pnpm generate:og` after changing localized section copy, profile/page content, or the owner name.

Before publishing, set `SITE_URL` to the real public origin (never leave `https://example.com`) and confirm `BASE_PATH` matches the hosting mode. Text-only content changes do not require regenerating OG cards unless titles/descriptions changed.

## Local production verification

```bash
pnpm build
pnpm preview                 # http://127.0.0.1:4174/
pnpm verify:build

pnpm build:subpath
pnpm preview:subpath         # http://127.0.0.1:4180/zahra-portfolio/
```

For browser tests:

```bash
pnpm exec playwright install chromium
pnpm test:e2e
pnpm build:fixture && pnpm test:e2e:fixture
pnpm build:subpath && pnpm test:e2e:subpath
```

## Post-deploy checklist

- `SITE_URL` and `BASE_PATH` match the real public URL; canonical, Open Graph/Twitter metadata, sitemap images, `robots.txt`, and RSS URLs use that origin and prefix.
- `pnpm generate:og` was run after copy changes, and `public/images/og/*` cards match the current localized titles and descriptions.
- Optional features are enabled only when real content/configuration exists.
- Contact links, résumé PDF, and any portrait/logo assets are approved and present.
- Draft and scheduled content remain unpublished; production HTML contains no fixture banner or fixture strings.
- A hard refresh works on nested routes and missing URLs return the themed 404 page.
- Lighthouse/axe review and manual keyboard/RTL/theme checks pass on the deployed site.
