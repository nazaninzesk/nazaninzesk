import { localeDirection, localeToOgLocale, type AppLocale } from "../locales";
import { absoluteAssetUrl, absoluteUrl, normalizeRoutePath } from "../url";

export type SeoType = "website" | "profile" | "article";
export type JsonLdObject = Record<string, unknown>;

export interface SeoImage {
  url: string;
  alt: string;
  width?: number;
  height?: number;
  type?: string;
}

export interface SeoAlternate {
  locale: AppLocale;
  path: string;
}

export interface SeoInput {
  title: string;
  description: string;
  path: string;
  locale: AppLocale;
  siteName: string;
  siteUrl: string;
  basePath: string;
  type?: SeoType;
  noindex?: boolean;
  image?: SeoImage | null;
  alternates?: SeoAlternate[];
  publishedTime?: string | null;
  modifiedTime?: string | null;
  authorName?: string | null;
  articleSection?: string | null;
  articleTags?: string[];
  jsonLd?: JsonLdObject[];
  rss?: { title: string; href: string } | null;
}

export interface SeoMeta {
  title: string;
  description: string;
  canonical: string;
  robots: string;
  locale: AppLocale;
  dir: "ltr" | "rtl";
  type: SeoType;
  siteName: string;
  image: SeoImage | null;
  alternates: SeoAlternate[];
  hreflangs: { hrefLang: string; href: string }[];
  rss: { title: string; href: string } | null;
  publishedTime: string | null;
  modifiedTime: string | null;
  authorName: string | null;
  articleSection: string | null;
  articleTags: string[];
  jsonLd: JsonLdObject[];
}

export const escapeHtml = (value: string): string =>
  value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");

const serializeJsonLd = (value: unknown): string =>
  JSON.stringify(value)
    .replaceAll("<", "\\u003c")
    .replaceAll(">", "\\u003e")
    .replaceAll("&", "\\u0026")
    .replaceAll("\u2028", "\\u2028")
    .replaceAll("\u2029", "\\u2029");

export const buildSeoMeta = (input: SeoInput): SeoMeta => {
  const noindex = Boolean(input.noindex);
  const canonical = absoluteUrl(input.path, input.siteUrl, input.basePath);
  const dedupedAlternates = new Map<AppLocale, SeoAlternate>();
  const alternatesInput =
    input.alternates && input.alternates.length > 0
      ? input.alternates
      : [{ locale: input.locale, path: normalizeRoutePath(input.path) }];
  for (const alternate of alternatesInput) {
    dedupedAlternates.set(alternate.locale, {
      locale: alternate.locale,
      path: normalizeRoutePath(alternate.path),
    });
  }
  const alternates = [...dedupedAlternates.values()].sort((a, b) =>
    a.locale.localeCompare(b.locale),
  );

  const hreflangs: { hrefLang: string; href: string }[] = [];
  if (!noindex) {
    for (const alternate of alternates) {
      hreflangs.push({
        hrefLang: alternate.locale,
        href: absoluteUrl(alternate.path, input.siteUrl, input.basePath),
      });
    }
    const defaultAlternate =
      alternates.find((alternate) => alternate.locale === "en") ?? alternates[0];
    if (defaultAlternate) {
      hreflangs.push({
        hrefLang: "x-default",
        href: absoluteUrl(defaultAlternate.path, input.siteUrl, input.basePath),
      });
    }
  }

  const image: SeoImage | null = input.image
    ? {
        url: absoluteAssetUrl(input.image.url, input.siteUrl, input.basePath),
        alt: input.image.alt,
        ...(input.image.width ? { width: input.image.width } : {}),
        ...(input.image.height ? { height: input.image.height } : {}),
        ...(input.image.type ? { type: input.image.type } : {}),
      }
    : null;

  const rss = input.rss
    ? {
        title: input.rss.title,
        href: absoluteAssetUrl(input.rss.href, input.siteUrl, input.basePath),
      }
    : null;

  return {
    title: input.title,
    description: input.description,
    canonical,
    robots: noindex ? "noindex, nofollow" : "index, follow",
    locale: input.locale,
    dir: localeDirection(input.locale),
    type: input.type ?? "website",
    siteName: input.siteName,
    image,
    alternates,
    hreflangs,
    rss,
    publishedTime: input.publishedTime ?? null,
    modifiedTime: input.modifiedTime ?? null,
    authorName: input.authorName ?? null,
    articleSection: input.articleSection ?? null,
    articleTags: input.articleTags ?? [],
    jsonLd: input.jsonLd ?? [],
  };
};

const attr = (name: string, value: string): string => `${name}="${escapeHtml(value)}"`;

export const renderSeoHead = (meta: SeoMeta, options: { includeTitle?: boolean } = {}): string => {
  const lines: string[] = [];
  const managed = 'data-seo-managed="true"';
  if (options.includeTitle !== false) {
    lines.push(`<title ${managed}>${escapeHtml(meta.title)}</title>`);
  }
  lines.push(
    `<meta ${managed} ${attr("name", "description")} ${attr("content", meta.description)} />`,
  );
  lines.push(`<meta ${managed} ${attr("name", "robots")} ${attr("content", meta.robots)} />`);
  lines.push(`<link ${managed} rel="canonical" ${attr("href", meta.canonical)} />`);
  for (const alternate of meta.hreflangs) {
    lines.push(
      `<link ${managed} rel="alternate" ${attr("hreflang", alternate.hrefLang)} ${attr("href", alternate.href)} />`,
    );
  }
  lines.push(`<meta ${managed} property="og:site_name" ${attr("content", meta.siteName)} />`);
  lines.push(`<meta ${managed} property="og:type" ${attr("content", meta.type)} />`);
  lines.push(`<meta ${managed} property="og:title" ${attr("content", meta.title)} />`);
  lines.push(`<meta ${managed} property="og:description" ${attr("content", meta.description)} />`);
  lines.push(`<meta ${managed} property="og:url" ${attr("content", meta.canonical)} />`);
  lines.push(
    `<meta ${managed} property="og:locale" ${attr("content", localeToOgLocale(meta.locale))} />`,
  );
  for (const alternate of meta.alternates) {
    if (alternate.locale === meta.locale) continue;
    lines.push(
      `<meta ${managed} property="og:locale:alternate" ${attr("content", localeToOgLocale(alternate.locale))} />`,
    );
  }
  if (meta.image) {
    lines.push(`<meta ${managed} property="og:image" ${attr("content", meta.image.url)} />`);
    if (meta.image.type) {
      lines.push(
        `<meta ${managed} property="og:image:type" ${attr("content", meta.image.type)} />`,
      );
    }
    if (meta.image.width) {
      lines.push(
        `<meta ${managed} property="og:image:width" ${attr("content", String(meta.image.width))} />`,
      );
    }
    if (meta.image.height) {
      lines.push(
        `<meta ${managed} property="og:image:height" ${attr("content", String(meta.image.height))} />`,
      );
    }
    lines.push(`<meta ${managed} property="og:image:alt" ${attr("content", meta.image.alt)} />`);
  }
  if (meta.type === "article") {
    if (meta.publishedTime) {
      lines.push(
        `<meta ${managed} property="article:published_time" ${attr("content", `${meta.publishedTime}T00:00:00.000Z`)} />`,
      );
    }
    if (meta.modifiedTime) {
      lines.push(
        `<meta ${managed} property="article:modified_time" ${attr("content", `${meta.modifiedTime}T00:00:00.000Z`)} />`,
      );
    }
    if (meta.authorName) {
      lines.push(
        `<meta ${managed} property="article:author" ${attr("content", meta.authorName)} />`,
      );
    }
    if (meta.articleSection) {
      lines.push(
        `<meta ${managed} property="article:section" ${attr("content", meta.articleSection)} />`,
      );
    }
    for (const tag of meta.articleTags) {
      lines.push(`<meta ${managed} property="article:tag" ${attr("content", tag)} />`);
    }
  }
  if (meta.authorName) {
    lines.push(`<meta ${managed} name="author" ${attr("content", meta.authorName)} />`);
  }
  lines.push(`<meta ${managed} name="twitter:card" content="summary_large_image" />`);
  lines.push(`<meta ${managed} name="twitter:title" ${attr("content", meta.title)} />`);
  lines.push(`<meta ${managed} name="twitter:description" ${attr("content", meta.description)} />`);
  if (meta.image) {
    lines.push(`<meta ${managed} name="twitter:image" ${attr("content", meta.image.url)} />`);
    lines.push(`<meta ${managed} name="twitter:image:alt" ${attr("content", meta.image.alt)} />`);
  }
  if (meta.rss) {
    lines.push(
      `<link ${managed} rel="alternate" type="application/rss+xml" ${attr("title", meta.rss.title)} ${attr("href", meta.rss.href)} />`,
    );
  }
  for (const jsonLd of meta.jsonLd) {
    lines.push(`<script ${managed} type="application/ld+json">${serializeJsonLd(jsonLd)}</script>`);
  }
  return lines.join("\n");
};

/** Client-side navigations update the same managed tags that prerendering emitted. */
export const applySeoToDocument = (meta: SeoMeta): void => {
  if (typeof document === "undefined") return;
  document.title = meta.title;
  document.documentElement.lang = meta.locale === "fa" ? "fa" : "en";
  document.documentElement.dir = localeDirection(meta.locale);
  document.head.querySelectorAll('[data-seo-managed="true"]').forEach((node) => node.remove());
  const template = document.createElement("template");
  template.innerHTML = renderSeoHead(meta, { includeTitle: false });
  document.head.append(template.content);
};
