# Project Rules — Zahra Eskandari Portfolio

## Purpose

Static bilingual (English/Persian RTL) portfolio for Zahra Eskandari, built with Vite + React 19 + TypeScript + Tailwind v4 + MDX and deployed to GitHub Pages. Production content is intentionally minimal and must never include invented professional, personal, contact, or visual claims.

## Source of truth

- Site-wide configuration: `src/config/site.ts` (name, portrait mode, logo, résumé PDF, contact, GitHub, OG fallback, journal page size) and `src/config/features.ts` (feature flags).
- Content: `content/` (validated by `src/content/schemas.ts` and `scripts/lib/content-pipeline.ts`). Field details and MDX components: `CONTENT_GUIDE.md`; starter files: `content/templates/`.
- Design tokens and rules: `src/styles/themes.css`, `src/styles/globals.css`, `DESIGN_SYSTEM.md`.
- Routes/redirects/prerender behavior: `src/lib/routing/route-manifest.ts`, `src/app/routes.tsx`, `scripts/prerender.ts`.
- SEO metadata/JSON-LD/OG cards: `src/lib/seo/`, `src/components/seo/Seo.tsx`, `src/config/og-images.ts`, `scripts/generate-og.ts`, `scripts/lib/static-output.ts`, `scripts/lib/verify.ts`.
- Build pipeline: `scripts/build.ts` and `scripts/lib/`.
- Visual/authored reference material in `examples/` is read-only and excluded from production.

Do not edit generated files (`src/generated/`, `.site-public/`, `dist*/`) by hand; change the source and run `pnpm content:build` or `pnpm build`.

## Project skill

| Skill                     | Path                                                | Use when                                                                                                                                                                                |
| ------------------------- | --------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `zahra-portfolio-content` | `.opencode/skills/zahra-portfolio-content/SKILL.md` | Adding/importing/editing owner data or assets, activating features or empty states/portrait placeholder, creating custom same-style artwork, or completing SEO/OG metadata for content. |

OpenCode discovers this project skill automatically. Any other agent must read the `SKILL.md` workflow before content, asset, feature, placeholder, or SEO changes.

## Commands

- `pnpm dev` — local dev server on port 3031.
- `pnpm validate:content` — content/schema/link validation without building.
- `pnpm content:build` — regenerate `src/generated/` and `.site-public/`.
- `pnpm build` — production static build with prerender, static outputs, and verification.
- `pnpm verify:build` — re-verify the configured build output.
- `pnpm generate:og` — regenerate 26 localized 1200×630 Open Graph cards in `public/images/og/` and `public/images/og-default.png`.
- `pnpm build:fixture` / `pnpm test:e2e:fixture` — populated test-only dataset and fixture browser checks.
- `pnpm build:subpath` / `pnpm test:e2e:subpath` — repository-subpath deployment checks.
- `pnpm typecheck`, `pnpm lint`, `pnpm format:check`, `pnpm test`, `pnpm test:e2e`.

Run the relevant checks before reporting completion. Ports are explicit: 3031 dev, 3032 fixture dev, 4174 production preview, 4176 fixture preview, 4180 subpath preview.

## Content map — what goes where

Content entries are authored under `content/`, validated at build, and only published entries are copied to output. Default new entries to `draft: true` until verified/approved. Each entry has one file per locale with a shared `translationKey`; use the matching starter from `content/templates/`. Fields not listed here are in `src/content/schemas.ts`.

| System / content             | Location and format                                                                           | What belongs there                                                                                                                                                                                                                                                      | Activation / notes                                                                                                                                              |
| ---------------------------- | --------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Profile                      | `content/profile/en.md`, `content/profile/fa.md`                                              | Localized professional title, eyebrow, summary, intro, optional headline/tagline/availability/location/languages, `updatedAt`. Both locales are required.                                                                                                               | Always published; powers hero, about context, résumé, structured data.                                                                                          |
| Static pages                 | `content/pages/<page>/<locale>.mdx`                                                           | Markdown/MDX copy with frontmatter `title`, `description`, optional `eyebrow`, `updatedAt`, `draft`, `seo`.                                                                                                                                                             | `about` and `privacy` are required in both locales. `beyond-code` also requires `features.beyondCode`.                                                          |
| Projects                     | `content/projects/<slug>/<locale>.mdx`                                                        | Project case studies: title, description, category, status, projectType, dates, featured order, cover, technologies, repository/demo links, optional GitHub repo; MDX body using Overview, Role, Architecture, Implementation, Testing, Lessons sections from template. | Requires `features.projects`. Supports filters, detail pages, related projects, CreativeWork JSON-LD.                                                           |
| Journal                      | `content/journal/<slug>/<locale>.mdx`                                                         | Articles and learning notes: title, description, optional excerpt, `publishedAt`, `updatedAt`, category, tags, featured, cover, body with H2/H3 headings, code, callouts, references.                                                                                   | Requires `features.journal`. Future `publishedAt` is scheduled; `draft: true` and scheduled entries are excluded. `journalSearch`/`journalRSS` gate search/RSS. |
| Bookshelf                    | `content/bookshelf/<slug>/<locale>.mdx`                                                       | Books read/reading/want to read/paused: title, author, originalTitle, language, genre, cover, status, started/completed dates, rating 1–5, favorite, description, related article slugs, reading notes in body.                                                         | Requires `features.bookshelf`. Seeds Book/Review-style detail pages, filters, related reading.                                                                  |
| Beyond Code                  | `content/pages/beyond-code/<locale>.mdx`                                                      | Interests and life outside code using `<BentoGrid>`, `<InterestCard>`, quotes, and callouts; localized title/description.                                                                                                                                               | Requires `features.beyondCode` plus published page in both locales as needed.                                                                                   |
| Experience                   | `content/experience/<key>/<locale>.md`                                                        | Roles, internships, research, academic work: position, organization, employmentType, start/end (`YYYY-MM`), current, location, workArrangement, description, responsibilities, achievements, technologies, relatedProjects.                                             | Requires `features.experience`; related projects must be published.                                                                                             |
| Education                    | `content/education/<key>/<locale>.md`                                                         | Degrees: institution, degree, fieldOfStudy, dates, current, location, description, coursework, projects, certificateUrl/certificateImage.                                                                                                                               | Requires `features.education`; related projects must be published.                                                                                              |
| Certifications               | `content/certifications/<key>/<locale>.md`                                                    | Verified certifications: name, issuer, issuedAt, expiresAt, credentialUrl, description.                                                                                                                                                                                 | Shown inside Education/Career/Résumé views; enable `features.education` where displayed. Never list unverified credentials.                                     |
| Skills catalog               | `content/skills/skills.json`                                                                  | JSON with `version: 1`, `coreSkills` (array of skill name strings), and `categories`: each `{ id, title: {en,fa}, description?: {en,fa}, skills: [{ name, description?, level?: familiar/learning/practiced/proficient, relatedProjects: string[], icon?: string }] }`. | Requires `features.skills`; connects skills to projects and resume; no unverified ratings claims.                                                               |
| Portrait / logo / résumé PDF | `src/config/site.ts` + `public/images/` or `public/documents/`                                | `portrait.mode`: `off` (default) / `placeholder` (built-in neutral botanical art) / `photo` (requires local `src` + localized `alt`). `logo` requires local `src` + localized `alt`. `resumePdf` requires local file.                                                   | Portrait and logo default off. Only enable with owner intent; missing/invalid assets warn and fall back.                                                        |
| Entry assets                 | `content/<kind>/<slug>/assets/`                                                               | Images, diagrams, PDFs referenced from that entry's frontmatter/body (e.g. `./assets/cover.webp`).                                                                                                                                                                      | Copied to `/content-assets/.../assets/` only for published entries. Site-wide assets live in `public/`.                                                         |
| GitHub cache                 | `content/github-cache.json`                                                                   | Optional generated metadata for selected public repositories (`pnpm exec tsx scripts/fetch-github.ts`; optional `GITHUB_TOKEN` for rate limits).                                                                                                                        | Authored content is primary; requires `features.githubIntegration`, `github.username`, non-empty `selectedRepositories`.                                        |
| Not authored directly        | `src/generated/`, `.site-public/`, `dist*/`, `sitemap.xml`, `robots.txt`, RSS, search indexes | Manifest, MDX modules, prerendered HTML, copied assets, feeds, indexes, OG copies.                                                                                                                                                                                      | Regenerate via content/build commands; never hand-edit.                                                                                                         |

## Designed empty states and placeholder rules

- Existing empty states are intentional, not bugs: `EmptyState` (`src/components/common/EmptyState.tsx`) renders honest localized messages in sparse sections, and the built-in portrait placeholder (`public/images/portrait-placeholder.svg`) provides a neutral botanical arch preview in the hero/About portrait frame.
- Activate the built-in portrait empty state with one config change: `site.portrait.mode: "placeholder"` in `src/config/site.ts`. It requires no photo file and uses localized alt text from `home.portraitPlaceholderAlt` unless `site.portrait.alt` overrides it. Production default stays `"off"`.
- Do not silently enable placeholders, logos, features, or demo content. When the owner asks about a missing photo, empty section, or visual, proactively tell her the designed empty state/placeholder exists and leave her options open: keep it empty/photo-free, enable the built-in placeholder, supply an approved real image/content, or have the agent create custom artwork in the same Emerald Noir style. Ask which she wants.
- An agent may create custom same-style placeholder artwork on request using the palette/typography in `DESIGN_SYSTEM.md` and local assets. Keep it honest (no fake photo claims, fixture/fictional text, or unauthorized logos), write meaningful alt text in both locales, and verify contrast/render/build.
- Empty/loading/disabled states must remain accessible and honest; do not add invented preview copy or enable a feature only to make a page look populated.

## Content and privacy rules

- Keep unverified projects, experience, education, certifications, journal posts, books, and skills as `draft: true` or omit them. Never fill production `content/` from `tests/fixtures/content/`.
- Do not publish the visual reference mockup, its fictional facts, or fixture content. Drafts, scheduled posts, and unpublished assets must stay out of routes, HTML, sitemap, RSS, search indexes, and copied assets.
- Production defaults remain photo-free and logo-free. Portrait/logo assets require explicit owner opt-in; `photo` mode requires valid local paths and localized alt text, while `placeholder` mode uses the built-in neutral artwork.
- Optional features (Journal, Bookshelf, Beyond Code, GitHub integration, global search, contact form, analytics) stay disabled unless requested and backed by real content or provider configuration.
- Referenced internal links, slugs, related content, and asset paths must resolve; the content build rejects broken references and duplicate slugs/translation keys.

## SEO guide and checklist

### What is automatic

Every published route receives managed metadata from `PageSeo`/`Seo`:

- Unique page title, meta description, robots (`index, follow` or `noindex, nofollow` for 404/opted-out content), canonical URL, hreflang alternates (en/fa + x-default), author meta.
- Open Graph and Twitter summary-large-image tags with localized 1200×630 section cards from `public/images/og/<section>-<locale>.jpg` (or a raster content cover when supplied), including `og:image:type/width/height/alt`, `og:locale:alternate`, and article metadata (`published_time`, `modified_time`, `author`, `section`, `tag`).
- JSON-LD graph: Person + WebSite on home, ProfilePage on About, BreadcrumbList site-wide, CreativeWork for projects, BlogPosting for journal articles, Book for bookshelf items, with raster fallback images when covers are SVG.
- `sitemap.xml` includes every published route, lastmod, hreflang alternates, and `<image:image>` section-card entries; `robots.txt` references the absolute sitemap; RSS/search indexes (when enabled) include only published entries.
- Build verification checks canonical, hreflang/alternates, OG/Twitter tags, JSON-LD, `og:image` absolute URL/base-path/file existence, card dimensions, sitemap images, and fixture/draft exclusion.

### Content SEO requirements

- Fill a unique `title`, factual `description` (roughly 50–160 characters), lowercase-hyphen `slug`, and shared `translationKey`. Use `seo.title`, `seo.description`, or `seo.noindex` only for intentional overrides.
- MDX bodies must not include an H1; the page title renders the single H1. Structure content with H2/H3 headings so the TOC and semantic outline work.
- Every image needs meaningful localized alt text; use raster covers (PNG/JPEG/WebP, ideally ≥1200×630) for the best social preview. SVG covers are allowed on-page but `og:image`/JSON-LD image fall back to the section card.
- Fill relevant relationships and metadata: technologies, repository/demo URLs, category/tags for articles, related projects/articles, ratings/dates/status where the schema supports them. Do not stuff keywords or invent claims.
- Keep `draft: true` until approved; journal posts with future `publishedAt` are excluded until the build date passes.
- If the owner name, profile/page titles, or localized section titles/descriptions change, run `pnpm generate:og` and keep `public/images/og/*` and `public/images/og-default.png` updated.
- Set real deployment origins before launch: `SITE_URL` must be the actual HTTPS origin (not `https://example.com`) and `BASE_PATH` must match root or repository-subpath hosting.

### SEO checklist for a new post, project, book, or page

1. Copy the matching template; use correct folder/locale filenames and frontmatter schema.
2. Write title/description/excerpt/dates/category/tags/relations as applicable; keep both locales in sync where available.
3. Add localized alt text for every image and a raster cover when available; keep SVG covers acceptable via fallback.
4. Write structured body content (no H1), valid internal links, and honest claims.
5. Keep `draft: true` until verified; set `draft: false` only for approved content and ensure any scheduled date is intentional.
6. Enable the matching feature flag only when real content/config exists.
7. Run `pnpm validate:content`, `pnpm typecheck`, `pnpm test`, `pnpm build`, and `pnpm verify:build`. Confirm `SITE_URL`/`BASE_PATH` and inspect generated metadata/OG URLs and RSS/search/sitemap exclusions.
8. Run Lighthouse SEO against production preview and relevant fixture routes after SEO-affecting changes; target **100**. Check by-eye RTL/theme/OG card rendering when visuals or copy changed.

## Implementation rules

- Use semantic design tokens from `src/styles/themes.css`; do not introduce raw palette hexes in components. Reuse shadcn/ui primitives in `src/components/ui/` and existing MDX components in `src/components/mdx/`.
- Keep Persian RTL behavior intact: use logical CSS properties, localize visible strings in both `src/locales/en/translation.json` and `src/locales/fa/translation.json`, and preserve `lang`/`dir` handling.
- Respect `BASE_PATH` through the URL helpers in `src/lib/url.ts` and `assetUrl`/`withBase`; never hard-code root-relative internal links or asset URLs in components.
- Keep client-bundle growth intentional. Mermaid is conditionally bundled via `INCLUDE_MERMAID`; do not import it eagerly elsewhere.
- Preserve accessibility behavior: keyboard operation, focus management, accessible names that include visible text, and reduced-motion scoping (do not add a universal transition override that breaks Mermaid measurement).

## Initial setup and page freshness tracking

This table is the persistent memory for which pages/content are current, which are intentionally waiting for owner data, and which are disabled. At the start of setup or content work, read it and mark any row affected by the change `needs-review`. Before reporting completion, update every affected row with its new status and ISO review date. Never rely on chat memory for freshness.

### Status meanings

- `current` — reviewed against the implementation/configuration and published content (both locales where applicable) on the listed date.
- `needs-owner-data` — honest published baseline/empty state; not a broken draft, but must be updated when the owner supplies approved facts or assets.
- `needs-review` — a dependency (config, feature flag, copy, asset, or service) changed after the last review; update before shipping.
- `disabled` — feature is off and not built; review and update dependent pages/privacy before enabling.

### Page and content status (last reviewed 2026-12-31)

| Page / area                                       | Source                                                                                                                                                  | Status                      | Update triggers and required follow-up                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Home and shared identity                          | `content/profile/{en,fa}.md`, `src/config/site.ts`, `src/features/home/Hero.tsx`                                                                        | `current`                   | Approved role/summary/availability/location/portrait/contact/social changes. Update both locales; if name, title, or summary changes run `pnpm generate:og`; re-review About, Contact, Résumé, and Privacy.                                                                                                                                                                                                                                                                                                                                                          |
| About                                             | `content/pages/about/{en,fa}.mdx`, `AboutPage.tsx`                                                                                                      | `current`                   | Approved personal story, background, portrait, or links. Update both locales and `updatedAt`; re-review Privacy if adding third-party services/embeds.                                                                                                                                                                                                                                                                                                                                                                                                               |
| Privacy policy                                    | `content/pages/privacy/{en,fa}.mdx`                                                                                                                     | `current`                   | **Mandatory review during every initial setup and whenever** storage keys (`zahra-theme`, `zahra-ambient-motion`), theme/season/day-night detection, animations, analytics, contact form/provider, embedded media, third-party scripts/links, hosting, or data handling changes. Update both locales and `updatedAt` before/with enabling the feature.                                                                                                                                                                                                               |
| Contact                                           | `src/features/contact/ContactPage.tsx`, `site.contact.*`, `site.contactForm`                                                                            | `current`                   | Add approved email/GitHub/LinkedIn or a real contact-form provider. Enabling the form requires provider name/endpoint and a Privacy policy update first.                                                                                                                                                                                                                                                                                                                                                                                                             |
| Projects                                          | `content/projects/<slug>/{en,fa}.mdx`                                                                                                                   | `needs-owner-data`          | Verified project case studies, covers, technologies, repository/demo links. Update both locales, run `pnpm generate:og`, and review related Experience/Education/Skills/Career links.                                                                                                                                                                                                                                                                                                                                                                                |
| Career overview                                   | Derived from Experience/Education/Skills/Certifications (`CareerPage.tsx`)                                                                              | `current`                   | Re-review when any underlying collection changes; check both locales, links, and empty previews.                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| Experience                                        | `content/experience/<key>/{en,fa}.md`                                                                                                                   | `current`                   | Approved roles/internships/research. Update both locales, `relatedProjects`, Career, and Résumé.                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| Education and Certifications                      | `content/education/<key>/{en,fa}.md`, `content/certifications/<key>/{en,fa}.md`                                                                         | `current`                   | Verified degrees, coursework, projects, certificates. Update both locales, About/Career/Résumé, and never add unverified credentials.                                                                                                                                                                                                                                                                                                                                                                                                                                |
| Skills                                            | `content/skills/skills.json`, `SkillsPage.tsx`                                                                                                          | `current`                   | Verified skills/levels/icons and `relatedProjects`. Update localized titles/descriptions, Home/Career/Résumé, and linked project slugs.                                                                                                                                                                                                                                                                                                                                                                                                                              |
| Résumé                                            | `ResumePage.tsx`, `site.resumePdf`, profile/experience/education/certifications/skills/projects                                                         | `current`                   | Any underlying content change or approved PDF replacement. Update `site.resumePdf` only with owner approval, check print layout, and review Profile/Home CTA.                                                                                                                                                                                                                                                                                                                                                                                                        |
| Journal (list, articles, taxonomies, RSS, search) | `content/journal/<slug>/{en,fa}.mdx`, feature flags                                                                                                     | `disabled`                  | Before enabling: publish approved posts, set flags, update Privacy if embeds/third-party services are used; verify sitemap/RSS/search exclude drafts/scheduled. Section OG cards already exist.                                                                                                                                                                                                                                                                                                                                                                      |
| Bookshelf                                         | `content/bookshelf/<slug>/{en,fa}.mdx`, feature flags                                                                                                   | `disabled`                  | Before enabling: publish approved books/notes/covers, set `features.bookshelf`, check related articles and Privacy if external services are added.                                                                                                                                                                                                                                                                                                                                                                                                                   |
| Beyond Code                                       | `content/pages/beyond-code/{en,fa}.mdx`, feature flags                                                                                                  | `disabled`                  | Before enabling: publish approved localized page content and set `features.beyondCode`; verify links/empty-state behavior.                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| Optional services and assets                      | `src/config/features.ts`, `src/config/site.ts` (portrait, logo, global search, GitHub integration, analytics, contact form)                             | `disabled` / portrait `off` | Each activation needs owner intent. Portrait `placeholder` needs Home/About review; photo/logo need local assets and localized alt; contact form/analytics need Privacy update first; GitHub integration only uses build-time cache; verify and mark affected rows.                                                                                                                                                                                                                                                                                                  |
| SEO, Open Graph, sitemap, RSS, search metadata    | `src/config/og-images.ts`, `public/images/og/*`, `scripts/generate-og.ts`, `PageSeo`                                                                    | `current`                   | Run `pnpm generate:og` after localized title/description/name/profile/page copy changes; verify metadata, sitemap images, RSS/search exclusions, and base path after any config/content change.                                                                                                                                                                                                                                                                                                                                                                      |
| Seasonal ambient background                       | `src/lib/ambient-motion.ts`, `src/app/AmbientMotionProvider.tsx`, `src/components/layout/AmbientBackground.tsx`, `src/styles/ambient.css`, `Footer.tsx` | `current`                   | Update when hemisphere/season/day-night logic, seasonal particle shapes, ground accumulation/vignette thresholds (spring blossom, summer sunflower, autumn pumpkin, winter snowman), click reactions (flowers/tree/leaf burst/snow puff), slow single-projectile three-hop randomized trajectory with 500ms landing holds, click-to-return hit/wobble response, and relocation behavior for every seasonal vignette, particle palettes, reduced-motion handling, footer switch, or storage key changes; keep Privacy, DESIGN_SYSTEM, tests, and screenshots in sync. |
| Footer and shared navigation                      | `src/components/layout/Footer.tsx`, navigation config, locale files                                                                                     | `current`                   | Update when features, contact/social links, legal pages, service labels, or footer controls (including the ambient motion switch) change; localize both locales and check accessible names.                                                                                                                                                                                                                                                                                                                                                                          |
| GitHub profile README (external repo)             | `<username>/README.md` on GitHub                                                                                                                        | `needs-owner-data`          | Manually sync when published profile, projects, skills, writing, contact, or portfolio URL changes; never include private setup notes.                                                                                                                                                                                                                                                                                                                                                                                                                               |

### Initial setup page-update procedure

1. Read the tracker and list affected rows; mark them `needs-review` while working. If a dependency changes, include every downstream page (for example, profile changes touch Home, About, Contact, Résumé, Privacy, and OG cards).
2. Gather only approved facts/assets. Update both locale files where they exist, keep `draft: true` on unverified entries, and refresh `updatedAt` on pages/profiles that were revised.
3. **Review the Privacy policy in every setup pass.** Verify it against the actual implementation: `localStorage` keys (`zahra-theme`, `zahra-ambient-motion`), first-visit `prefers-color-scheme` saving, local date/time-zone/locale use for seasonal motion, self-hosted fonts/images/scripts, static feeds/search files, hosting provider logs, contact channels/form provider, analytics state, and any embeds or third-party services. Update both privacy locales and `updatedAt`; never claim a practice that is not implemented or omit one that is.
4. Update dependent public pages (Home/Profile, About, Contact, Career, Experience, Education, Skills, Résumé, Projects/Journal/Bookshelf/Beyond Code when enabled, footer/navigation) and the external GitHub profile README when identity/project/contact data changes.
5. If localized names, titles, descriptions, or profile/page copy changed, run `pnpm generate:og`. Then run the relevant checks: `pnpm validate:content`, `pnpm typecheck`, `pnpm test`, `pnpm build`, `pnpm verify:build`, and Playwright/Lighthouse checks when content, SEO, or behavior changed.
6. Update the tracker rows with the new status and review date. Mark `current` only after both locales and the implementation agree and checks pass; keep `needs-owner-data` while real owner facts are still pending, and leave disabled features `disabled`.

## GitHub Pages and GitHub profile setup

Only run git init/add/commit/push, workflow dispatch, or deployment after the owner explicitly approves that action. These steps are the playbook for an approved setup.

### Repository names and URL mapping

| Goal                         | Repository name                          | Public URL                                         | `SITE_URL`                     | `BASE_PATH` |
| ---------------------------- | ---------------------------------------- | -------------------------------------------------- | ------------------------------ | ----------- |
| User site at the domain root | `<username>.github.io`                   | `https://<username>.github.io/`                    | `https://<username>.github.io` | `/`         |
| Project site under a subpath | `<repo>` (for example `zahra-portfolio`) | `https://<username>.github.io/<repo>/`             | `https://<username>.github.io` | `/<repo>/`  |
| Profile page README          | `<username>`                             | `https://github.com/<username>` (not a Pages site) | —                              | —           |

- A repository named `<username>.github.io` publishes at the **root** `https://<username>.github.io/`, not at `/<username>/`.
- To get exactly `https://<username>.github.io/<username>/`, the Pages repository must be named `<username>`. That name is also GitHub's special profile README repository. Decide deliberately whether to combine them or keep a separate root/subpath site; recommended: profile README in `<username>`, and the portfolio in `<username>.github.io` (root) or a separate repo such as `zahra-portfolio` at `/<repo>/`.
- The GitHub Pages workflow uses the repository's default branch `main` and the GitHub Actions source; no `gh-pages` branch is needed.

### First-time GitHub Pages setup

1. **Create the repository on GitHub** with the chosen name from the table above. Keep it public for public Pages sites. If the local workspace is not a git repo yet, initialize and push only after approval:
   ```bash
   git init -b main
   git add .
   git commit -m "chore: initial portfolio"
   git remote add origin https://github.com/<username>/<repo>.git
   git push -u origin main
   ```
   If a remote or history already exists, integrate carefully; never force-push without explicit approval.
2. **Set build variables** in GitHub: **Settings → Secrets and variables → Actions → Variables → New repository variable**.
   - For `<username>.github.io`: `SITE_URL=https://<username>.github.io`, `BASE_PATH=/`
   - For `<repo>` project site: `SITE_URL=https://<username>.github.io`, `BASE_PATH=/<repo>/`
   - No secrets are required. The deploy workflow already resolves defaults: `BASE_PATH=/` for `<username>.github.io` repos and `/<repo>/` for other repos, with `SITE_URL` falling back to `https://<username>.github.io`. Set the variables explicitly so the public origin is never mistaken for `https://example.com`.
   - For a custom domain, set `SITE_URL=https://your.domain`, `BASE_PATH=/`, configure the domain and DNS in **Settings → Pages**, and add `public/CNAME` only if following GitHub's CNAME instructions for that setup.
3. **Enable GitHub Pages**: **Settings → Pages → Build and deployment → Source: GitHub Actions**. Do not choose a branch; the workflow uploads `dist/` as the Pages artifact.
4. **Make sure Actions can deploy**: the included `.github/workflows/deploy.yml` requests `pages: write` and `id-token: write`. Confirm **Settings → Actions → General** allows GitHub Actions and workflow runs on `main`; approve the `github-pages` environment if GitHub asks.
5. **Run the deploy**: push to `main` (which triggers the workflow) or open **Actions → Deploy to GitHub Pages → Run workflow**. The workflow runs `pnpm build` with the resolved `SITE_URL`/`BASE_PATH`, uploads `dist/`, and deploys it. The deploy job output shows the live `page_url`.
6. **Verify the live site**: open the URL from the table, hard-refresh a nested route such as `/about/` and `/fa/`, confirm assets load under the base path, check the canonical/OG URLs use the real origin and prefix, and verify `/sitemap.xml`, `/robots.txt`, and OG images return 200. The CI workflow (`.github/workflows/ci.yml`) runs format, lint, typecheck, tests, build verification, and Playwright suites on pushes and pull requests.
7. **Local rehearsal**: run `SITE_URL=https://<username>.github.io BASE_PATH=/ pnpm build` for root or `SITE_URL=https://<username>.github.io BASE_PATH=/<repo>/ OUT_DIR=dist-subpath pnpm build` for a subpath. `pnpm build:subpath` is the local test preset for `/zahra-portfolio/`; use the explicit `BASE_PATH` command when the GitHub repo has a different name.

### GitHub profile page (README.md and profile elements)

1. **Create the profile README repository**: create a **public** repository named exactly `<username>` (same spelling/casing as the GitHub login). If it already exists, use it. The special profile README is the root `README.md` on the default branch of that repo (a private repo or missing README will not render on the profile).
2. **Arrange the profile elements** in GitHub:
   - **Public profile settings** (avatar menu → Settings → Public profile): approved avatar/name, short bio, location, website = the deployed portfolio URL, and only approved social links.
   - **Pinned repositories** (profile → Customize your pins): pin only published, real repositories that match the portfolio projects; do not pin draft/unverified work.
   - **Profile README** (`https://github.com/<username>/<username>` → `README.md`): a concise landing page that links to the portfolio. Keep it honest and consistent with `content/`; it is separate from the portfolio project's own `README.md`.
3. **Suggested profile README layout** (use only approved facts; sync when portfolio content changes):
   ```markdown
   # Hi, I'm Zahra Eskandari

   Early-career software engineer — short approved role/summary from the portfolio profile.

   [Portfolio](https://<username>.github.io/) · [About](https://<username>.github.io/about/) · [Résumé](https://<username>.github.io/resume/)

   ## About

   A few honest sentences taken from the published profile/about content.

   ## Selected projects

   - [Project name](https://<username>.github.io/projects/project-slug/) — one-line approved description and stack.

   ## Skills

   Only skills published in `content/skills/skills.json`; link to the portfolio skills page.

   ## Writing and reading (optional)

   Links to published Journal articles or Bookshelf notes when those features are enabled.

   ## Connect

   Only contact channels configured in `src/config/site.ts` and approved by the owner.
   ```
4. **Keep it truthful and private by default**: do not add invented metrics, unverified credentials, fixture text, or third-party stat/badge cards that track visitors without the owner's approval. Plain Markdown links are preferred; if the owner wants badges or dynamic cards, ask first.
5. **Profile vs. portfolio READMEs**: the portfolio repository's root `README.md` documents the project; the profile page is driven by the separate `<username>/README.md`. Do not copy private setup notes into the profile README. If the owner specifically chooses the single-repo setup for `https://<username>.github.io/<username>/`, remember that same repo's `README.md` is both the profile README and project root—keep it public-safe and portfolio-focused.

## Safety and git

- Do not commit, push, deploy, or discard user changes without explicit approval.
- Do not delete or rewrite unrelated content. Treat `examples/`, `content/`, and existing edits as owner work.
