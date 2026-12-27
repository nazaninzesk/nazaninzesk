import type { AppLocale } from "../lib/locales";

export const OG_IMAGE_WIDTH = 1200;
export const OG_IMAGE_HEIGHT = 630;
export const OG_IMAGE_TYPE = "image/jpeg";

export const OG_SECTIONS = [
  "home",
  "about",
  "projects",
  "career",
  "experience",
  "education",
  "skills",
  "resume",
  "contact",
  "privacy",
  "journal",
  "bookshelf",
  "beyond-code",
] as const;

export type OgSection = (typeof OG_SECTIONS)[number];

const OG_SECTION_SET = new Set<string>(OG_SECTIONS);

/** Map an app route (localized or not) to the section card used for its Open Graph image. */
export const getOgSectionForPath = (path: string): OgSection | null => {
  const clean = (path.split(/[?#]/, 1)[0] ?? "/").trim() || "/";
  if (clean === "/fa" || clean === "/fa/") return "home";
  const withoutLocale = clean.startsWith("/fa/") ? clean.slice(3) : clean;
  const segment = withoutLocale.split("/").filter(Boolean)[0] ?? "home";
  return OG_SECTION_SET.has(segment) ? (segment as OgSection) : null;
};

export const getOgImagePathForSection = (section: OgSection, locale: AppLocale): string =>
  `/images/og/${section}-${locale}.jpg`;

export const getOgImagePathForRoute = (path: string, locale: AppLocale): string | null => {
  const section = getOgSectionForPath(path);
  return section ? getOgImagePathForSection(section, locale) : null;
};

/** Social crawlers broadly support raster images; SVG covers fall back to generated cards. */
export const isOgCompatibleImage = (url: string | null | undefined): url is string =>
  Boolean(url && /.(?:png|jpe?g|webp)(?:[?#].*)?$/i.test(url));

export const ogImageMimeType = (url: string | null | undefined): string | undefined => {
  if (!url) return undefined;
  const clean = url.split(/[?#]/, 1)[0]?.toLowerCase() ?? "";
  if (clean.endsWith(".png")) return "image/png";
  if (clean.endsWith(".jpg") || clean.endsWith(".jpeg")) return "image/jpeg";
  if (clean.endsWith(".webp")) return "image/webp";
  return undefined;
};
