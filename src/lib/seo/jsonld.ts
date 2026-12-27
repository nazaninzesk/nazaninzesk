import type { ContentManifest, ProfileEntry } from "@/content/types";
import { getConfiguredSocialLinks } from "@/config/social-links";
import type { SiteConfig } from "@/config/site";
import type { AppLocale } from "../locales";
import { localeToHtmlLang } from "../locales";
import { getAllSkills } from "../portfolio";
import { absoluteUrl } from "../url";

export type JsonLdObject = Record<string, unknown>;

export const personJsonLd = (
  site: SiteConfig,
  manifest: ContentManifest,
  profile: ProfileEntry | null,
  locale: AppLocale,
  siteUrl: string,
  basePath: string,
): JsonLdObject => {
  const otherName = site.localizedNames[locale === "en" ? "fa" : "en"];
  const homeUrl = absoluteUrl(locale === "fa" ? "/fa/" : "/", siteUrl, basePath);
  const sameAs = getConfiguredSocialLinks(site)
    .filter((link) => link.external)
    .map((link) => link.href);
  const knowsAbout = Array.from(new Set(getAllSkills(manifest.skills).map((skill) => skill.name)));
  const knowsLanguage = (profile?.languages ?? []).map((language) => language.name).filter(Boolean);
  return {
    "@type": "Person",
    "@id": `${homeUrl}#person`,
    name: site.localizedNames[locale],
    alternateName: otherName,
    url: homeUrl,
    ...(profile ? { jobTitle: profile.title, description: profile.summary } : {}),
    ...(sameAs.length > 0 ? { sameAs } : {}),
    ...(knowsAbout.length > 0 ? { knowsAbout } : {}),
    ...(knowsLanguage.length > 0 ? { knowsLanguage } : {}),
  };
};

export const webSiteJsonLd = (
  site: SiteConfig,
  locale: AppLocale,
  siteUrl: string,
  basePath: string,
): JsonLdObject => {
  const homeUrl = absoluteUrl(locale === "fa" ? "/fa/" : "/", siteUrl, basePath);
  return {
    "@type": "WebSite",
    "@id": `${homeUrl}#website`,
    name: site.localizedNames[locale],
    url: homeUrl,
    inLanguage: locale === "fa" ? "fa-IR" : "en",
    publisher: { "@id": `${homeUrl}#person` },
  };
};

export const breadcrumbJsonLd = (
  items: { name: string; path: string }[],
  siteUrl: string,
  basePath: string,
): JsonLdObject => ({
  "@type": "BreadcrumbList",
  itemListElement: items.map((item, index) => ({
    "@type": "ListItem",
    position: index + 1,
    name: item.name,
    item: absoluteUrl(item.path, siteUrl, basePath),
  })),
});

export const projectJsonLd = (input: {
  title: string;
  description: string;
  absoluteUrl: string;
  author: JsonLdObject;
  technologies: string[];
  startedAt: string | null;
  completedAt: string | null;
  repository: string | null;
  demo: string | null;
  absoluteImageUrl: string | null;
  locale: AppLocale;
}): JsonLdObject => ({
  "@type": "CreativeWork",
  name: input.title,
  description: input.description,
  url: input.absoluteUrl,
  inLanguage: localeToHtmlLang(input.locale),
  author: input.author,
  ...(input.technologies.length > 0 ? { keywords: input.technologies.join(", ") } : {}),
  ...(input.startedAt ? { dateCreated: input.startedAt } : {}),
  ...(input.completedAt ? { datePublished: input.completedAt } : {}),
  ...(input.repository ? { codeRepository: input.repository } : {}),
  ...(input.demo ? { sameAs: [input.demo] } : {}),
  ...(input.absoluteImageUrl ? { image: input.absoluteImageUrl } : {}),
});

export const articleJsonLd = (input: {
  title: string;
  description: string;
  absoluteUrl: string;
  author: JsonLdObject;
  publishedAt: string;
  updatedAt: string | null;
  section: string;
  tags: string[];
  absoluteImageUrl: string | null;
  siteName: string;
  locale: AppLocale;
}): JsonLdObject => ({
  "@type": "BlogPosting",
  headline: input.title,
  description: input.description,
  url: input.absoluteUrl,
  mainEntityOfPage: { "@type": "WebPage", "@id": input.absoluteUrl },
  datePublished: input.publishedAt,
  dateModified: input.updatedAt ?? input.publishedAt,
  inLanguage: localeToHtmlLang(input.locale),
  author: input.author,
  publisher: { "@type": "Person", name: input.siteName },
  articleSection: input.section,
  ...(input.tags.length > 0 ? { keywords: input.tags.join(", ") } : {}),
  ...(input.absoluteImageUrl ? { image: input.absoluteImageUrl } : {}),
});

export const graph = (...nodes: (JsonLdObject | null | undefined)[]): JsonLdObject[] => [
  {
    "@context": "https://schema.org",
    "@graph": nodes.filter((node): node is JsonLdObject => Boolean(node)),
  },
];
