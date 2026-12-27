import type { FeatureFlags } from "../../config/features";
import type { ContentManifest } from "../../content/types";
import type { AppLocale } from "../url";
import { localizePath, normalizeRoutePath } from "../url";
import {
  findBookBySlug,
  findJournalBySlug,
  findProjectBySlug,
  getBooks,
  getEducation,
  getExperience,
  getJournalArticles,
  getJournalCategories,
  getJournalTags,
  getPage,
  getProjects,
} from "../portfolio";
import type { ContentFallbackMode } from "../../config/i18n";

export type RouteKind =
  | "home"
  | "about"
  | "projects"
  | "project"
  | "career"
  | "experience"
  | "education"
  | "skills"
  | "resume"
  | "contact"
  | "journal"
  | "article"
  | "journal-category"
  | "journal-tag"
  | "beyond-code"
  | "bookshelf"
  | "book"
  | "privacy";

export interface RouteDescriptor {
  path: string;
  locale: AppLocale;
  kind: RouteKind;
  /** Stable per-kind key used to pair a page with its other-language translation. */
  translationKey: string;
  slug?: string;
  parentPath?: string;
}

const LISTING_PARENT: Partial<Record<RouteKind, string>> = {
  project: "/projects/",
  article: "/journal/",
  "journal-category": "/journal/",
  "journal-tag": "/journal/",
  book: "/bookshelf/",
};

export const routePath = (locale: AppLocale, segment: string): string =>
  localizePath(locale, segment);

export const projectRoutePath = (locale: AppLocale, slug: string): string =>
  localizePath(locale, `/projects/${slug}/`);

export const articleRoutePath = (locale: AppLocale, slug: string): string =>
  localizePath(locale, `/journal/${slug}/`);

export const journalCategoryRoutePath = (locale: AppLocale, slug: string): string =>
  localizePath(locale, `/journal/categories/${slug}/`);

export const journalTagRoutePath = (locale: AppLocale, slug: string): string =>
  localizePath(locale, `/journal/tags/${slug}/`);

export const bookRoutePath = (locale: AppLocale, slug: string): string =>
  localizePath(locale, `/bookshelf/${slug}/`);

/**
 * Deterministic route discovery shared by React Router, static prerendering,
 * sitemap/RSS generation and build verification. Disabled features and
 * unpublished content never produce routes.
 */
export const getAllRoutes = (
  manifest: ContentManifest,
  features: FeatureFlags,
  locales: readonly AppLocale[] = ["en", "fa"],
): RouteDescriptor[] => {
  const routes: RouteDescriptor[] = [];

  for (const locale of locales) {
    const add = (
      kind: RouteKind,
      segment: string,
      translationKey: string,
      extra: Pick<RouteDescriptor, "slug" | "parentPath"> = {},
    ) => {
      routes.push({
        path: localizePath(locale, segment),
        locale,
        kind,
        translationKey,
        ...(extra.slug !== undefined ? { slug: extra.slug } : {}),
        ...(extra.parentPath !== undefined ? { parentPath: extra.parentPath } : {}),
      });
    };

    if (features.home) add("home", "/", "home");
    if (features.about && getPage(manifest, locale, "about")) {
      add("about", "/about/", "about", { parentPath: localizePath(locale, "/") });
    }
    if (features.projects) {
      add("projects", "/projects/", "projects", { parentPath: localizePath(locale, "/") });
      for (const project of getProjects(manifest, locale)) {
        add("project", `/projects/${project.slug}/`, project.translationKey, {
          slug: project.slug,
          parentPath: localizePath(locale, "/projects/"),
        });
      }
    }
    if (features.career) add("career", "/career/", "career");
    if (features.experience) add("experience", "/experience/", "experience");
    if (features.education) add("education", "/education/", "education");
    if (features.skills) add("skills", "/skills/", "skills");
    if (features.resume) add("resume", "/resume/", "resume");
    if (features.contact) add("contact", "/contact/", "contact");
    if (getPage(manifest, locale, "privacy")) add("privacy", "/privacy/", "privacy");

    if (features.journal) {
      const articles = getJournalArticles(manifest, locale);
      if (articles.length > 0) {
        add("journal", "/journal/", "journal");
        for (const article of articles) {
          add("article", `/journal/${article.slug}/`, article.translationKey, {
            slug: article.slug,
            parentPath: localizePath(locale, "/journal/"),
          });
        }
        for (const category of getJournalCategories(articles)) {
          add("journal-category", `/journal/categories/${category}/`, category, {
            slug: category,
            parentPath: localizePath(locale, "/journal/"),
          });
        }
        for (const tag of getJournalTags(articles)) {
          add("journal-tag", `/journal/tags/${tag}/`, tag, {
            slug: tag,
            parentPath: localizePath(locale, "/journal/"),
          });
        }
      }
    }

    if (features.beyondCode && getPage(manifest, locale, "beyond-code")) {
      add("beyond-code", "/beyond-code/", "beyond-code");
    }

    if (features.bookshelf) {
      const books = getBooks(manifest, locale);
      if (books.length > 0) {
        add("bookshelf", "/bookshelf/", "bookshelf");
        for (const book of books) {
          add("book", `/bookshelf/${book.slug}/`, book.translationKey, {
            slug: book.slug,
            parentPath: localizePath(locale, "/bookshelf/"),
          });
        }
      }
    }
  }

  return routes.sort((a, b) => a.path.localeCompare(b.path));
};

export const findRouteByPath = (
  path: string,
  routes: readonly RouteDescriptor[],
): RouteDescriptor | null => {
  const normalized = normalizeRoutePath(path);
  return routes.find((route) => route.path === normalized) ?? null;
};

export const getRouteAlternates = (
  route: RouteDescriptor,
  routes: readonly RouteDescriptor[],
): Partial<Record<AppLocale, RouteDescriptor>> => {
  const result: Partial<Record<AppLocale, RouteDescriptor>> = {};
  for (const candidate of routes) {
    if (
      candidate.kind === route.kind &&
      candidate.translationKey === route.translationKey &&
      (candidate.path === route.path || candidate.locale !== route.locale)
    ) {
      result[candidate.locale] = candidate;
    }
  }
  return result;
};

export const getAlternateLinksForPath = (
  path: string,
  routes: readonly RouteDescriptor[],
): { locale: AppLocale; path: string }[] => {
  const route = findRouteByPath(path, routes);
  if (!route) return [];
  return Object.values(getRouteAlternates(route, routes))
    .map((alternate) => ({ locale: alternate.locale, path: alternate.path }))
    .sort((a, b) => a.locale.localeCompare(b.locale));
};

export const getLocalizedHomePath = (locale: AppLocale): string => localizePath(locale, "/");

export const getLanguageFallbackPath = (
  targetLocale: AppLocale,
  routes: readonly RouteDescriptor[],
  currentRoute: RouteDescriptor | null,
  mode: ContentFallbackMode,
): string | null => {
  const home = routes.find((route) => route.locale === targetLocale && route.kind === "home");
  if (!currentRoute || mode === "localized-home") return home?.path ?? null;

  const listingSegment = LISTING_PARENT[currentRoute.kind];
  if (listingSegment) {
    const listing = routes.find(
      (route) =>
        route.locale === targetLocale && route.path === localizePath(targetLocale, listingSegment),
    );
    if (listing) return listing.path;
  }
  return home?.path ?? null;
};

/** Resolve the best URL for switching language; returns null when no valid target exists. */
export const getLanguageSwitchTarget = (
  currentPath: string,
  targetLocale: AppLocale,
  routes: readonly RouteDescriptor[],
  mode: ContentFallbackMode,
): string | null => {
  const currentRoute = findRouteByPath(currentPath, routes);
  const direct = currentRoute ? getRouteAlternates(currentRoute, routes)[targetLocale] : undefined;
  if (direct) return direct.path;
  return getLanguageFallbackPath(targetLocale, routes, currentRoute, mode);
};

export const routeToOutputFile = (path: string): string => {
  const normalized = normalizeRoutePath(path);
  return normalized === "/" ? "index.html" : `${normalized.slice(1)}index.html`;
};

export const getRouteLastModified = (
  route: RouteDescriptor,
  manifest: ContentManifest,
): string | null => {
  const locale = route.locale;
  const profile = manifest.profiles[locale] ?? manifest.profiles.en;

  switch (route.kind) {
    case "project": {
      const project = route.slug ? findProjectBySlug(manifest, locale, route.slug) : null;
      return project?.completedAt ?? project?.startedAt ?? null;
    }
    case "article": {
      const article = route.slug ? findJournalBySlug(manifest, locale, route.slug) : null;
      return article ? (article.updatedAt ?? article.publishedAt) : null;
    }
    case "book": {
      const book = route.slug ? findBookBySlug(manifest, locale, route.slug) : null;
      return book?.completedAt ?? book?.startedAt ?? null;
    }
    case "about":
    case "privacy":
    case "beyond-code": {
      return getPage(manifest, locale, route.kind)?.updatedAt ?? null;
    }
    case "home":
    case "resume":
    case "career":
      return profile?.updatedAt ?? null;
    default:
      return null;
  }
};

/** Validate that referenced slugs/translation keys point to published content in the same locale. */
export const checkContentReferences = (
  manifest: ContentManifest,
): { file: string; message: string }[] => {
  const issues: { file: string; message: string }[] = [];
  for (const locale of ["en", "fa"] as const) {
    const projectKeys = new Set(
      manifest.projects.filter((p) => p.locale === locale).map((p) => p.translationKey),
    );
    const articleKeys = new Set(
      manifest.journal.filter((a) => a.locale === locale).map((a) => a.translationKey),
    );
    for (const entry of manifest.experience.filter((e) => e.locale === locale)) {
      for (const key of entry.relatedProjects) {
        if (!projectKeys.has(key)) {
          issues.push({
            file: `experience:${entry.id}`,
            message: `relatedProjects references "${key}", which is not a published project in ${locale}`,
          });
        }
      }
    }
    for (const entry of manifest.education.filter((e) => e.locale === locale)) {
      for (const key of entry.projects) {
        if (!projectKeys.has(key)) {
          issues.push({
            file: `education:${entry.id}`,
            message: `projects references "${key}", which is not a published project in ${locale}`,
          });
        }
      }
    }
    for (const entry of manifest.bookshelf.filter((b) => b.locale === locale)) {
      for (const key of entry.relatedArticles) {
        if (!articleKeys.has(key)) {
          issues.push({
            file: `bookshelf:${entry.id}`,
            message: `relatedArticles references "${key}", which is not a published article in ${locale}`,
          });
        }
      }
    }
  }
  const anyLocaleProjectKeys = new Set(manifest.projects.map((project) => project.translationKey));
  for (const category of manifest.skills.categories) {
    for (const skill of category.skills) {
      for (const key of skill.relatedProjects) {
        if (!anyLocaleProjectKeys.has(key)) {
          issues.push({
            file: "content/skills/skills.json",
            message: `Skill "${skill.name}" references project "${key}", which is not published in any locale`,
          });
        }
      }
    }
  }
  return issues;
};

export const getExperienceSlugsByLocale = (manifest: ContentManifest, locale: AppLocale) =>
  getExperience(manifest, locale).map((entry) => entry.id);

export const getEducationSlugsByLocale = (manifest: ContentManifest, locale: AppLocale) =>
  getEducation(manifest, locale).map((entry) => entry.id);
