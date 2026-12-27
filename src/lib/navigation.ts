import type { FeatureFlags } from "../config/features";
import {
  careerNavigation,
  footerCareerPaths,
  footerExplorePaths,
  primaryNavigation,
  type NavDefinition,
} from "../config/navigation";
import type { ContentManifest } from "../content/types";
import { getBooks, getJournalArticles, getPage } from "./portfolio";
import { localizePath, normalizeRoutePath, type AppLocale } from "./url";

export interface ResolvedNavItem extends NavDefinition {
  href: string;
}

export const isNavActive = (pathname: string, href: string): boolean => {
  const current = normalizeRoutePath(pathname);
  const target = normalizeRoutePath(href);
  if (target === "/" || target === "/fa/") return current === target;
  return current === target || current.startsWith(target);
};

const withHref = (item: NavDefinition, locale: AppLocale): ResolvedNavItem => ({
  ...item,
  href: localizePath(locale, item.path),
});

export const getVisiblePrimaryNavigation = (
  locale: AppLocale,
  features: FeatureFlags,
  manifest: ContentManifest,
): ResolvedNavItem[] =>
  primaryNavigation
    .filter((item) => {
      switch (item.id) {
        case "home":
          return features.home;
        case "about":
          return features.about && getPage(manifest, locale, "about") !== null;
        case "projects":
          return features.projects;
        case "career":
          return features.career;
        case "journal":
          return features.journal && getJournalArticles(manifest, locale).length > 0;
        case "contact":
          return features.contact;
        default:
          return false;
      }
    })
    .map((item) => withHref(item, locale));

export const getVisibleCareerNavigation = (
  locale: AppLocale,
  features: FeatureFlags,
): ResolvedNavItem[] =>
  careerNavigation
    .filter((item) => {
      switch (item.id) {
        case "career-overview":
          return features.career;
        case "experience":
          return features.experience;
        case "education":
          return features.education;
        case "skills":
          return features.skills;
        default:
          return false;
      }
    })
    .map((item) => withHref(item, locale));

export const getVisibleFooterExplore = (
  locale: AppLocale,
  features: FeatureFlags,
  manifest: ContentManifest,
): ResolvedNavItem[] =>
  footerExplorePaths
    .filter((item) => {
      switch (item.id) {
        case "about":
          return features.about && getPage(manifest, locale, "about") !== null;
        case "projects":
          return features.projects;
        case "journal":
          return features.journal && getJournalArticles(manifest, locale).length > 0;
        case "bookshelf":
          return features.bookshelf && getBooks(manifest, locale).length > 0;
        case "beyond-code":
          return features.beyondCode && getPage(manifest, locale, "beyond-code") !== null;
        default:
          return false;
      }
    })
    .map((item) => withHref(item, locale));

export const getVisibleFooterCareer = (
  locale: AppLocale,
  features: FeatureFlags,
): ResolvedNavItem[] =>
  footerCareerPaths
    .filter((item) => {
      switch (item.id) {
        case "career":
          return features.career;
        case "experience":
          return features.experience;
        case "education":
          return features.education;
        case "skills":
          return features.skills;
        case "resume":
          return features.resume;
        default:
          return false;
      }
    })
    .map((item) => withHref(item, locale));
