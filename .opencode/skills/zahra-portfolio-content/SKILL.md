---
name: zahra-portfolio-content
description: Add, import, edit, or publish portfolio content and assets the project way. Use when the owner asks to update her data or resume, add or edit projects, experience, education, certifications, skills, journal posts, books, Beyond Code interests, pages or profile; activate optional features, the portrait placeholder, or designed empty states; create custom artwork in the Emerald Noir style; or complete SEO/meta/OG images for new or existing content.
---

# Zahra Portfolio Content & Visuals — ZahraEskandari

## Purpose

Add or update real owner content in this bilingual static portfolio with correct localization, privacy, empty-state/placeholder handling, visual consistency, and complete SEO—without publishing drafts or inventing facts.

## When to use

- The owner wants to add, import, edit, translate, publish, or unpublish any portfolio data.
- The owner asks about the missing-photo state, the built-in portrait placeholder, or empty-section designs.
- The owner wants custom artwork in the same Emerald Noir style.
- The owner adds posts, projects, books, pages, or skills and metadata/OG/SEO must be completed.
- An optional feature (Journal, Bookshelf, Beyond Code, global search, contact form, GitHub integration) should be enabled or disabled.

## Preconditions

- Read the root `AGENTS.md` content map and rules first; it is authoritative for where content belongs.
- Inspect existing files and `content/templates/` before creating anything. Do not duplicate existing entries.
- Facts come from the owner or approved source material. If a required detail is missing, leave the entry `draft: true`, omit the claim, or ask—never fabricate.
- Never edit generated outputs (`src/generated/`, `.site-public/`, `dist*/`). Change source/content and rebuild.

## Workflow

### 1. Add or edit content

1. Identify the system and target files from the content map in `AGENTS.md`. Entries live at `content/<kind>/<slug>/{en,fa}.{md,mdx}`; pages at `content/pages/<page>/<locale>.mdx`; profile at `content/profile/<locale>.md`; skills in `content/skills/skills.json`.
2. Copy the matching template from `content/templates/` if starting a new entry. Keep the same folder/slug and shared `translationKey` for both locales.
3. Fill frontmatter according to `src/content/schemas.ts`. Use `YYYY-MM-DD` dates and `YYYY-MM` ranges; slugs use lowercase letters, numbers, and single hyphens.
4. Write the body in the entry's locale. Do not add an H1 inside body MDX; start with an introduction and use H2/H3 structure so the table of contents works.
5. Put entry-owned images/PDFs in that entry's `assets/` folder and reference them as `./assets/file.ext` (or with a leading `/` public path). Write meaningful alt text and captions.
6. Keep `draft: true` until the entry is verified and approved. Journal posts with a future `publishedAt` are automatically treated as scheduled and excluded.
7. For a new language, add the corresponding localized file. If only English exists, the Persian language switch falls back according to `src/config/i18n.ts`.
8. Add related slugs (`relatedProjects`, `relatedArticles`, `projects`) only after the target is published and cross-links are valid.

### 2. Use or activate empty states and placeholders

1. Production defaults remain photo-free, logo-free, and minimal. Never enable a placeholder, feature, or asset without the owner's request.
2. When the owner mentions missing photos/visuals/content, **tell her a designed empty state is available** (for the portrait: the built-in neutral botanical placeholder) and leave the choice open: keep the photo-free/empty state, enable the built-in placeholder, add an approved real photo/content, or ask the agent to create custom artwork in the same style. Ask before switching.
3. To activate the built-in portrait placeholder, change only `site.portrait.mode` in `src/config/site.ts` from `"off"` to `"placeholder"`. The default neutral artwork is `public/images/portrait-placeholder.svg`; localized alt copy comes from `home.portraitPlaceholderAlt` unless `site.portrait.alt` overrides it.
4. For a real photo, use `mode: "photo"` with a local `src` and non-empty `alt.en`/`alt.fa`; explain that the alt must honestly describe the photo.
5. For custom placeholder artwork, create a local SVG/image using the Emerald Noir palette and typography rules in `DESIGN_SYSTEM.md`. Avoid baked-in fake names, fixture labels, logos not supplied by the owner, or claims that the placeholder is a real photograph. If replacing the default asset, keep the same path/format contract or update `PORTRAIT_PLACEHOLDER_SRC` and regenerate/verify.
6. Other empty sections use `src/components/common/EmptyState.tsx` with localized title/body. Keep messages honest and helpful, and only enable features when content/config is real.

### 3. Enable optional features

Follow `CONTENT_GUIDE.md` and `src/config/features.ts`. Typical sequence: add published localized content first, configure `src/config/site.ts`, set the feature flag, then validate and build. Never turn on a feature that has no approved content or provider configuration. Disabled features must leave no routes, nav links, sitemap entries, feeds, search entries, or assets.

### 4. Complete SEO for new or changed content

1. Each entry needs a unique, factual `title`, `description` (roughly 50–160 characters), and slug. Use `seo.title`, `seo.description`, or `seo.noindex` only as an override.
2. Provide a raster cover image (PNG/JPEG/WebP, ideally at least 1200×630) for strong social previews; SVG covers are supported on-page but `og:image` and JSON-LD image will fall back to the generated section card.
3. Include accurate dates, author/profile context, category, tags, technologies, repository/demo URLs, and related links where the schema supports them. JSON-LD is generated automatically for Person, WebSite, ProfilePage, BreadcrumbList, CreativeWork, BlogPosting, and Book.
4. Run `pnpm generate:og` when localized section titles/descriptions, the owner name, or profile/page copy changed so the 26 section cards (and default OG image) stay current.
5. Build and verify that HTML metadata, `og:image` files, sitemap image entries, RSS/search indexes (when enabled), canonical/hreflang URLs, and base-path prefixes are correct.

### 5. Validate before reporting completion

```bash
pnpm validate:content
pnpm format:check
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm verify:build
```

For enabled content/features also run the relevant Playwright suite (`pnpm test:e2e`, `pnpm test:e2e:fixture`, `pnpm test:e2e:subpath` after their builds). When visual or content copy changed, check representative screenshots or run a browser pass. Report exactly what changed and what was not verified; never claim a published draft or unbuilt change.

## Rules

- Preserve the owner's voice and facts; never copy fixture content into `content/`.
- Keep English and Persian content in sync where both exist, and localize new UI/SEO strings in both locale JSON files.
- Preserve production defaults: photo-free, logo-free, minimal honest content; optional features off until requested.
- Use semantic tokens and existing components; no raw palette hex values in app components.
- Changing `localStorage` keys, network behavior, animations, or services requires updating both Privacy pages, the `AGENTS.md` freshness tracker, and relevant docs in the same change. Current local preference keys are `zahra-theme` and `zahra-ambient-motion`.
- Do not run destructive git or filesystem operations, commit, push, or deploy without explicit approval.

## Common mistakes

- Editing `src/generated/` or `.site-public/` instead of `content/` and rebuilding.
- Publishing an entry without checking `draft: false` and real dates.
- Writing an H1 in MDX body (the page already renders the title H1).
- Pointing an image outside `assets/` or using an absolute remote path in content frontmatter.
- Using an SVG cover and expecting social crawlers to render it; use raster covers or accept the section card fallback.
- Forgetting to update both locales or run `pnpm generate:og` after copy changes.
- Enabling a portrait placeholder or optional feature without asking and without checking the result.

## Validation

- Content validates via `pnpm validate:content` and the build's content pipeline; disabled/draft/scheduled content must not appear in routes, HTML, sitemap, RSS, search, or copied assets.
- Tests cover schema/frontmatter, route gating, SEO metadata, OG helpers, portrait modes, and fixture exclusion.
- Build verification confirms every route's metadata, `og:image` file, sitemap image entry, and canonical/base-path URL.
- Lighthouse SEO should remain **100** on sampled production and fixture routes; use `pnpm preview` + Lighthouse with the production build after SEO-affecting changes.
