# Content Guide

All published content is authored as Markdown/MDX or JSON under `content/` and validated at build time. `src/generated/` and `.site-public/` are build output and must not be edited directly.

## Content map

| Content                                                  | Location                                         | Format                 |
| -------------------------------------------------------- | ------------------------------------------------ | ---------------------- |
| Profile (required, both locales)                         | `content/profile/en.md`, `content/profile/fa.md` | Markdown frontmatter   |
| Pages (about and privacy required; beyond-code optional) | `content/pages/<page>/<locale>.mdx`              | MDX                    |
| Projects                                                 | `content/projects/<entry>/<locale>.mdx`          | MDX                    |
| Journal articles                                         | `content/journal/<entry>/<locale>.mdx`           | MDX                    |
| Bookshelf                                                | `content/bookshelf/<entry>/<locale>.mdx`         | MDX                    |
| Experience                                               | `content/experience/<entry>/<locale>.md`         | Markdown + frontmatter |
| Education                                                | `content/education/<entry>/<locale>.md`          | Markdown + frontmatter |
| Certifications                                           | `content/certifications/<entry>/<locale>.md`     | Markdown + frontmatter |
| Skills catalog                                           | `content/skills/skills.json`                     | JSON                   |
| Entry assets                                             | `content/<kind>/<entry>/assets/`                 | Images, PDFs, diagrams |

Use the starter files in `content/templates/` for new entries. Each localized file declares `locale: en` or `locale: fa` and a shared `translationKey` so the language switcher can map between translations. Use the same folder name and slug for both locales when possible.

## Publishing rules

- New projects, articles, books, experience, education, and certifications should keep `draft: true` until the details are verified and approved for publication.
- A journal article is also treated as scheduled when `publishedAt` is later than the build date; scheduled and draft articles are excluded from every output.
- Drafts and scheduled entries are excluded from routes, indexes, cards, sitemap, RSS, search indexes, and copied content assets. They still participate in slug/translation-key collision checks so publishing later cannot create duplicates.
- Do not describe placeholder, draft, or fixture data as real credentials. Blank lines in existing production content, empty arrays, and `null` fields are deliberate.
- Required published pages/profiles: both profile files; `about` and `privacy` pages in both locales. If you disable a feature, remove or disable its content references accordingly.

## Frontmatter essentials

Date fields use `YYYY-MM-DD`; experience and education ranges use `YYYY-MM`. Slugs are lowercase letters, numbers, and single hyphens. Every entry accepts an optional `seo` block:

```yaml
seo:
  title: null
  description: null
  noindex: false
```

Common fields:

- **Profile**: `locale`, `title`, `eyebrow`, `headline`, `summary`, `intro`, `tagline`, `availability` (`available` | `open` | `not-available` | `null`), `location`, `languages`, `updatedAt`.
- **Page**: `locale`, `translationKey`, `title`, `description`, optional `slug`, `eyebrow`, `updatedAt`, `draft`.
- **Project**: `locale`, `translationKey`, `title`, `description`, `category`, `status` (`planned` | `in-progress` | `completed` | `maintained` | `archived`), `projectType`, `startedAt`, `completedAt`, `featured`, `featuredOrder`, `draft`, `cover`, `technologies`, `repository`, `demo`, optional `githubRepo`.
- **Journal**: `locale`, `translationKey`, `title`, `description`, `excerpt`, `publishedAt`, `updatedAt`, `category`, `tags`, `draft`, `featured`, `cover`.
- **Book**: `locale`, `translationKey`, `title`, `author`, `originalTitle`, `language`, `genre`, `cover`, `status` (`want-to-read` | `reading` | `completed` | `paused`), `startedAt`, `completedAt`, `rating`, `favorite`, `relatedArticles`, `description`, `draft`.
- **Experience**: `position`, `organization`, `employmentType`, `startDate`, `endDate` (must be empty when `current: true`), `current`, `location`, `workArrangement`, `description`, `responsibilities`, `achievements`, `technologies`, `relatedProjects`, `draft`.
- **Education**: `institution`, `degree`, `fieldOfStudy`, `startDate`, `endDate`, `current`, `location`, `description`, `coursework`, `projects`, `certificateUrl`, `certificateImage`, `draft`.
- **Certification**: `name`, `issuer`, `issuedAt`, `expiresAt`, `credentialUrl`, `description`, `draft`.

`content/skills/skills.json` has the shape:

```json
{
  "version": 1,
  "coreSkills": ["TypeScript", "Playwright"],
  "categories": [
    {
      "id": "development",
      "title": { "en": "Development", "fa": "توسعه" },
      "description": { "en": "Building and maintaining web applications.", "fa": "..." },
      "skills": [
        {
          "name": "TypeScript",
          "description": { "en": "Typed JavaScript for application code.", "fa": "..." },
          "level": "practiced",
          "relatedProjects": ["project-slug"],
          "icon": "code"
        }
      ]
    }
  ]
}
```

`coreSkills` contains skill name strings. Skill `level` is one of `familiar`, `learning`, `practiced`, or `proficient` (or `null`).

See the schema definitions in `src/content/schemas.ts` for the exact accepted fields and constraints.

## Images and assets

- Put entry-owned assets in that entry's `assets/` folder and reference them relatively, for example `cover: "./assets/cover.webp"` or `![Alt](./assets/diagram.svg)`.
- Site-wide public assets live in `public/` and are referenced with root-relative paths such as `/images/profile.webp`. The build respects `BASE_PATH` automatically.
- Only assets belonging to published entries are copied to `/content-assets/<kind>/<locale>/<slug>/assets/`.
- Images require meaningful alternative text. External URLs are allowed for links but brand assets and content images should be local.
- Internal Markdown links must resolve to an enabled, published route or public asset; otherwise the content build fails.
- `<MermaidDiagram>` is bundled only when at least one published entry uses it.

## MDX components

MDX entries can use standard Markdown (GFM tables, task lists, code fences) plus these components, registered in `src/components/mdx/MdxContent.tsx`:

- `<Callout variant="note|info|tip|warning" title="...">...</Callout>`, plus `<Note>`, `<Tip>`, `<Warning>`.
- `<Quote cite="...">...</Quote>`, `<Details summary="...">...</Details>`, `<References items={[{ label, href?, note? }]} />`.
- `<CodeBlock language="ts" code="..." />` or fenced code blocks; Shiki highlighting uses high-contrast light/dark themes and a copy button.
- `<CodeTabs tabs={[{ label, language, code }]} />`.
- `<Figure src="./assets/x.svg" alt="..." caption="..." />`, `<Image src="..." alt="..." caption="..." />`, and Markdown images with an optional title.
- `<Gallery images={[{ src, alt, caption? }]} columns={2|3} />` with an accessible lightbox.
- `<MermaidDiagram chart="flowchart LR; ..." caption="..." />`.
- `<VideoEmbed src="https://..." title="..." />`, `<DownloadLink href="./assets/file.pdf">...</DownloadLink>`.
- `<BentoGrid>`, `<InterestCard title="..." icon="book-open" meta="...">...</InterestCard>`, `<Timeline items={...} />`, `<TechnologyBadge>`, `<ExternalLink href="...">`, `<ProjectCard slug="..." />`, `<BookCard slug="..." />`.

The full list of icon names and prop shapes is defined in `src/components/mdx/ContentBlocks.tsx` and `Media.tsx`.

## Enabling optional features

Edit `src/config/features.ts` (and `src/config/site.ts` for associated data):

- **Journal**: `journal: true`; enable `journalSearch` and `journalRSS` as needed, then add published articles. Add `beyondCode: true` only after publishing `content/pages/beyond-code/<locale>.mdx`.
- **Bookshelf**: `bookshelf: true` after adding at least one published book.
- **Global search**: `globalSearch: true`. Search indexes are generated per locale at build time and only include enabled, published routes.
- **GitHub integration**: set `features.githubIntegration = true`, fill `site.github.username`, `profileUrl`, and `selectedRepositories`, then run `pnpm exec tsx scripts/fetch-github.ts` (or let the build refresh it; set an optional `GITHUB_TOKEN` environment variable to raise API rate limits) to populate `content/github-cache.json`. The build falls back to authored content if refresh fails or cache is missing.
- **Contact form**: configure `site.contactForm.providerName` and `endpoint` (a real provider endpoint) and set `features.contactForm = true`. Without a provider, the contact page shows only configured channels or an honest empty state.
- **Portrait**: set `site.portrait.mode` in `src/config/site.ts`:
  - `"off"` (default) keeps the hero and About page photo-free.
  - `"placeholder"` activates the built-in neutral botanical artwork at `public/images/portrait-placeholder.svg` with localized placeholder alt text. No photo file is needed; set `site.portrait.alt` only if you want custom alt copy, or replace the SVG with custom artwork in the same Emerald Noir style.
  - `"photo"` uses an approved local image at `site.portrait.src` and requires non-empty `site.portrait.alt.en` and `site.portrait.alt.fa`. Missing files or alt text fall back to the photo-free hero with a build warning.
- **Logo**: set `site.logo.enabled = true` with a local `src` and localized descriptive `alt` text. Missing files produce warnings and fall back to the plain-text site name.
- **Résumé PDF**: place the approved PDF in `public/documents/` and set `site.resumePdf = { enabled: true, src: "/documents/your-file.pdf" }`.
- **Analytics**: intentionally not wired to a provider. Keep disabled unless a privacy-reviewed provider is added.

## Search, social cards, and metadata

Every route renders a title, meta description, robots tag, canonical URL, hreflang alternates, Open Graph/Twitter metadata, and JSON-LD. Page-specific 1200×630 Open Graph cards are generated in `public/images/og/<section>-<locale>.jpg` (for example `projects-en.jpg`, `home-fa.jpg`) and referenced automatically by `PageSeo`; `public/images/og-default.png` is the fallback.

- Run `pnpm generate:og` after changing localized section titles/descriptions, the owner name, or profile/page copy so the social cards stay current.
- Content covers are used as `og:image` only when they are raster images (PNG/JPEG/WebP). SVG covers fall back to the relevant section card.
- Use the optional `seo` frontmatter block (`title`, `description`, `noindex`) to override generated metadata. Keep descriptions specific, factual, and roughly 50–160 characters.
- See the complete SEO checklist in `AGENTS.md`.

## Validation and previews

```bash
pnpm validate:content   # validate without building
pnpm build              # fails on invalid content or broken internal links
pnpm dev:fixture        # view the populated fixture dataset at http://127.0.0.1:3032/
```

Fixture content under `tests/fixtures/content/` is test data only and must never be copied into `content/` for production. Fixture builds include a visible "Test fixture build" banner and are compiled out of production bundles.
