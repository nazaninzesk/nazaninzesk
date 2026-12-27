import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import type { FeatureFlags } from "../../src/config/features";
import { getOgImagePathForRoute } from "../../src/config/og-images";
import type { SiteConfig } from "../../src/config/site";
import type { ContentManifest, JournalEntry } from "../../src/content/types";
import { humanizeSlug } from "../../src/lib/i18n";
import type { AppLocale } from "../../src/lib/locales";
import {
  getBooks,
  getJournalArticles,
  getPage,
  getProjects,
  getSkillCategories,
} from "../../src/lib/portfolio";
import {
  articleRoutePath,
  bookRoutePath,
  getRouteAlternates,
  getRouteLastModified,
  projectRoutePath,
  type RouteDescriptor,
} from "../../src/lib/routing/route-manifest";
import { absoluteAssetUrl, absoluteUrl, localizePath } from "../../src/lib/url";

export interface TranslationBundle {
  journal: {
    seoTitle: string;
    seoDescription: string;
    rss: string;
    title: string;
    description: string;
    readMore: string;
  };
  home: { seoTitle: string; seoDescription: string };
  nav: Record<string, string>;
  projects: { title: string; seoTitle: string; seoDescription: string; description: string };
  career: { seoTitle: string; seoDescription: string; title: string; description: string };
  experience: { seoTitle: string; seoDescription: string; title: string; description: string };
  education: { seoTitle: string; seoDescription: string; title: string; description: string };
  skills: { seoTitle: string; seoDescription: string; title: string; description: string };
  resume: { seoTitle: string; seoDescription: string };
  contact: { seoTitle: string; seoDescription: string; title: string; description: string };
  about: { seoTitle: string; seoDescription: string };
  beyondCode: { seoTitle: string; seoDescription: string };
  bookshelf: {
    seoTitle: string;
    seoDescription: string;
    title: string;
    description: string;
    filterAll: string;
    favorites: string;
  };
  privacy: { fallbackTitle: string; fallbackDescription: string };
  taxonomies: { categories: Record<string, string>; tags: Record<string, string> };
}

export interface SearchDocument {
  id: string;
  title: string;
  description: string;
  keywords: string;
  group: "pages" | "projects" | "journal" | "skills" | "books";
  url: string;
  locale: AppLocale;
}

export interface StaticOutputOptions {
  rootDir: string;
  outDir: string;
  manifest: ContentManifest;
  features: FeatureFlags;
  routes: readonly RouteDescriptor[];
  site: SiteConfig;
  siteUrl: string;
  basePath: string;
}

export interface StaticOutputResult {
  sitemap: string;
  robots: string;
  rssFiles: string[];
  searchFiles: string[];
}

export const escapeXml = (value: string): string =>
  value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");

const loadTranslations = (rootDir: string, locale: AppLocale): TranslationBundle =>
  JSON.parse(
    readFileSync(join(rootDir, "src", "locales", locale, "translation.json"), "utf8"),
  ) as TranslationBundle;

const categoryLabel = (translations: TranslationBundle, slug: string): string =>
  translations.taxonomies.categories[slug] ?? humanizeSlug(slug);

const tagLabel = (translations: TranslationBundle, slug: string): string =>
  translations.taxonomies.tags[slug] ?? humanizeSlug(slug);

const writeOutputFile = (outDir: string, relativeFile: string, content: string): void => {
  const target = join(outDir, relativeFile);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, content);
};

export const generateSitemap = (
  routes: readonly RouteDescriptor[],
  manifest: ContentManifest,
  siteUrl: string,
  basePath: string,
): string => {
  const lines: string[] = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">',
  ];
  const sorted = [...routes].sort((a, b) => a.path.localeCompare(b.path));
  for (const route of sorted) {
    const alternates = Object.values(getRouteAlternates(route, routes)).sort((a, b) =>
      a.locale.localeCompare(b.locale),
    );
    const defaultAlternate =
      alternates.find((alternate) => alternate.locale === "en") ?? alternates[0];
    const lastmod = getRouteLastModified(route, manifest);
    lines.push("  <url>");
    lines.push(`    <loc>${escapeXml(absoluteUrl(route.path, siteUrl, basePath))}</loc>`);
    if (lastmod) lines.push(`    <lastmod>${escapeXml(lastmod)}</lastmod>`);
    for (const alternate of alternates) {
      lines.push(
        `    <xhtml:link rel="alternate" hreflang="${alternate.locale}" href="${escapeXml(absoluteUrl(alternate.path, siteUrl, basePath))}" />`,
      );
    }
    if (defaultAlternate) {
      lines.push(
        `    <xhtml:link rel="alternate" hreflang="x-default" href="${escapeXml(absoluteUrl(defaultAlternate.path, siteUrl, basePath))}" />`,
      );
    }
    const ogImage = getOgImagePathForRoute(route.path, route.locale);
    if (ogImage) {
      lines.push("    <image:image>");
      lines.push(
        `      <image:loc>${escapeXml(absoluteAssetUrl(ogImage, siteUrl, basePath))}</image:loc>`,
      );
      lines.push("    </image:image>");
    }
    lines.push("  </url>");
  }
  lines.push("</urlset>");
  return `${lines.join("\n")}\n`;
};

export const generateRobots = (siteUrl: string, basePath: string): string =>
  `User-agent: *\nAllow: /\n\nSitemap: ${absoluteAssetUrl("/sitemap.xml", siteUrl, basePath)}\n`;

export const generateRss = (
  locale: AppLocale,
  articles: readonly JournalEntry[],
  translations: TranslationBundle,
  site: SiteConfig,
  siteUrl: string,
  basePath: string,
): string | null => {
  if (articles.length === 0) return null;
  const journalPath = localizePath(locale, "/journal/");
  const feedPath = locale === "fa" ? "/fa/rss.xml" : "/rss.xml";
  const feedUrl = absoluteAssetUrl(feedPath, siteUrl, basePath);
  const journalUrl = absoluteUrl(journalPath, siteUrl, basePath);
  const sorted = [...articles].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
  const latest = sorted[0];
  const buildDate = new Date(
    `${latest?.updatedAt ?? latest?.publishedAt ?? new Date().toISOString().slice(0, 10)}T00:00:00.000Z`,
  );
  const lines: string[] = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
    "  <channel>",
    `    <title>${escapeXml(`${translations.journal.seoTitle} — ${site.localizedNames[locale]}`)}</title>`,
    `    <link>${escapeXml(journalUrl)}</link>`,
    `    <description>${escapeXml(translations.journal.seoDescription)}</description>`,
    `    <language>${locale === "fa" ? "fa-IR" : "en"}</language>`,
    `    <lastBuildDate>${buildDate.toUTCString()}</lastBuildDate>`,
    `    <atom:link href="${escapeXml(feedUrl)}" rel="self" type="application/rss+xml" />`,
  ];
  for (const article of sorted) {
    const link = absoluteUrl(articleRoutePath(locale, article.slug), siteUrl, basePath);
    const pubDate = new Date(`${article.publishedAt}T00:00:00.000Z`).toUTCString();
    lines.push("    <item>");
    lines.push(`      <title>${escapeXml(article.title)}</title>`);
    lines.push(`      <link>${escapeXml(link)}</link>`);
    lines.push(`      <guid isPermaLink="true">${escapeXml(link)}</guid>`);
    lines.push(`      <pubDate>${pubDate}</pubDate>`);
    lines.push(
      `      <description>${escapeXml(article.excerpt ?? article.description)}</description>`,
    );
    lines.push(
      `      <category>${escapeXml(categoryLabel(translations, article.category))}</category>`,
    );
    for (const tag of article.tags) {
      lines.push(`      <category>${escapeXml(tagLabel(translations, tag))}</category>`);
    }
    lines.push("    </item>");
  }
  lines.push("  </channel>");
  lines.push("</rss>");
  return `${lines.join("\n")}\n`;
};

export const buildSearchDocuments = (
  manifest: ContentManifest,
  features: FeatureFlags,
  routes: readonly RouteDescriptor[],
  locale: AppLocale,
  translations: TranslationBundle,
): SearchDocument[] => {
  const docs: SearchDocument[] = [];
  const hasPath = (segment: string) =>
    routes.some((route) => route.locale === locale && route.path === localizePath(locale, segment));
  const add = (
    id: string,
    title: string,
    description: string,
    group: SearchDocument["group"],
    url: string,
    keywords = "",
  ) => {
    docs.push({ id: `${locale}:${id}`, title, description, keywords, group, url, locale });
  };

  const profile = manifest.profiles[locale] ?? manifest.profiles.en;
  if (hasPath("/")) {
    add(
      "page:home",
      translations.home.seoTitle,
      profile?.summary ?? translations.home.seoDescription,
      "pages",
      localizePath(locale, "/"),
      profile?.title ?? "",
    );
  }
  const about = getPage(manifest, locale, "about");
  if (hasPath("/about/") && about) {
    add("page:about", about.title, about.description, "pages", localizePath(locale, "/about/"));
  }
  if (hasPath("/projects/")) {
    add(
      "page:projects",
      translations.projects.title,
      translations.projects.description,
      "pages",
      localizePath(locale, "/projects/"),
    );
  }
  if (hasPath("/career/")) {
    add(
      "page:career",
      translations.career.title,
      translations.career.description,
      "pages",
      localizePath(locale, "/career/"),
    );
  }
  if (hasPath("/experience/")) {
    add(
      "page:experience",
      translations.experience.title,
      translations.experience.description,
      "pages",
      localizePath(locale, "/experience/"),
    );
  }
  if (hasPath("/education/")) {
    add(
      "page:education",
      translations.education.title,
      translations.education.description,
      "pages",
      localizePath(locale, "/education/"),
    );
  }
  if (hasPath("/skills/")) {
    add(
      "page:skills",
      translations.skills.title,
      translations.skills.description,
      "pages",
      localizePath(locale, "/skills/"),
    );
  }
  if (hasPath("/resume/")) {
    add(
      "page:resume",
      translations.resume.seoTitle,
      translations.resume.seoDescription,
      "pages",
      localizePath(locale, "/resume/"),
    );
  }
  if (hasPath("/contact/")) {
    add(
      "page:contact",
      translations.contact.title,
      translations.contact.seoDescription,
      "pages",
      localizePath(locale, "/contact/"),
    );
  }
  const privacy = getPage(manifest, locale, "privacy");
  if (hasPath("/privacy/") && privacy) {
    add(
      "page:privacy",
      privacy.title,
      privacy.description,
      "pages",
      localizePath(locale, "/privacy/"),
    );
  }
  if (hasPath("/journal/")) {
    add(
      "page:journal",
      translations.journal.title,
      translations.journal.seoDescription,
      "pages",
      localizePath(locale, "/journal/"),
    );
  }
  const beyond = getPage(manifest, locale, "beyond-code");
  if (hasPath("/beyond-code/") && beyond) {
    add(
      "page:beyond-code",
      beyond.title,
      beyond.description,
      "pages",
      localizePath(locale, "/beyond-code/"),
    );
  }
  if (hasPath("/bookshelf/")) {
    add(
      "page:bookshelf",
      translations.bookshelf.title,
      translations.bookshelf.description,
      "pages",
      localizePath(locale, "/bookshelf/"),
    );
  }

  if (features.projects) {
    for (const project of getProjects(manifest, locale)) {
      add(
        `project:${project.slug}`,
        project.title,
        project.description,
        "projects",
        projectRoutePath(locale, project.slug),
        [project.category, ...project.technologies].join(" "),
      );
    }
  }

  if (features.journal) {
    for (const article of getJournalArticles(manifest, locale)) {
      add(
        `journal:${article.slug}`,
        article.title,
        article.excerpt ?? article.description,
        "journal",
        articleRoutePath(locale, article.slug),
        [article.category, ...article.tags].join(" "),
      );
    }
  }

  if (features.skills && hasPath("/skills/")) {
    for (const category of getSkillCategories(manifest.skills, locale)) {
      for (const skill of category.skills) {
        const description =
          (skill.description ? skill.description[locale] || skill.description.en : "") ||
          category.title[locale] ||
          category.title.en;
        add(
          `skill:${category.id}:${skill.name}`,
          skill.name,
          description,
          "skills",
          `${localizePath(locale, "/skills/")}?category=${encodeURIComponent(category.id)}`,
          [category.title.en, category.title.fa, ...skill.relatedProjects].join(" "),
        );
      }
    }
  }

  if (features.bookshelf && hasPath("/bookshelf/")) {
    for (const book of getBooks(manifest, locale)) {
      add(
        `book:${book.slug}`,
        book.title,
        book.description,
        "books",
        bookRoutePath(locale, book.slug),
        [book.author, ...book.genre].join(" "),
      );
    }
  }

  return docs;
};

export const writeStaticOutputs = (options: StaticOutputOptions): StaticOutputResult => {
  const { outDir, manifest, features, routes, site, siteUrl, basePath, rootDir } = options;
  const sitemap = generateSitemap(routes, manifest, siteUrl, basePath);
  const robots = generateRobots(siteUrl, basePath);
  writeOutputFile(outDir, "sitemap.xml", sitemap);
  writeOutputFile(outDir, "robots.txt", robots);

  const translationsByLocale: Record<AppLocale, TranslationBundle> = {
    en: loadTranslations(rootDir, "en"),
    fa: loadTranslations(rootDir, "fa"),
  };
  const rssFiles: string[] = [];
  if (features.journal && features.journalRSS) {
    for (const locale of ["en", "fa"] as const) {
      const translations = translationsByLocale[locale];
      const articles = getJournalArticles(manifest, locale);
      const xml = generateRss(locale, articles, translations, site, siteUrl, basePath);
      if (xml) {
        const relativeFile = locale === "fa" ? "fa/rss.xml" : "rss.xml";
        writeOutputFile(outDir, relativeFile, xml);
        rssFiles.push(relativeFile);
      }
    }
  }

  const searchFiles: string[] = [];
  if (features.globalSearch) {
    for (const locale of ["en", "fa"] as const) {
      const docs = buildSearchDocuments(
        manifest,
        features,
        routes,
        locale,
        translationsByLocale[locale],
      );
      const relativeFile = `search-index.${locale}.json`;
      writeOutputFile(outDir, relativeFile, `${JSON.stringify(docs)}\n`);
      searchFiles.push(relativeFile);
    }
  }

  return { sitemap, robots, rssFiles, searchFiles };
};
