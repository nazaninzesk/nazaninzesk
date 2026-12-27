export type AppLocale = "en" | "fa";

const ABSOLUTE_PROTOCOL = /^(?:[a-z][a-z\d+.-]*:|\/\/)/i;

/** Normalize a deployment base path to a leading and trailing slash. */
export const normalizeBasePath = (value: string | null | undefined): string => {
  let raw = (value ?? "/").trim();
  if (!raw || raw === "/") return "/";
  if (!raw.startsWith("/")) raw = `/${raw}`;
  raw = raw.replace(/\/{2,}/g, "/");
  if (!raw.endsWith("/")) raw = `${raw}/`;
  return raw;
};

/** Normalize the canonical site origin (no trailing slash). */
export const normalizeSiteUrl = (value: string | null | undefined): string => {
  let raw = (value ?? "").trim();
  if (!raw) raw = "https://example.com";
  if (!/^https?:\/\//i.test(raw)) raw = `https://${raw}`;
  let parsed: URL;
  try {
    parsed = new URL(raw);
  } catch {
    throw new Error(`Invalid SITE_URL: "${value}". Use an absolute http(s) URL.`);
  }
  const pathname = parsed.pathname === "/" ? "" : parsed.pathname.replace(/\/+$/, "");
  return `${parsed.origin}${pathname}`;
};

/** Canonical internal route format: leading and trailing slash, no query/hash. */
export const normalizeRoutePath = (value: string): string => {
  let raw = value.trim();
  if (!raw || raw === "/") return "/";
  const withoutQuery = raw.split(/[?#]/, 1)[0] ?? "";
  raw = withoutQuery.replace(/\/{2,}/g, "/");
  if (!raw.startsWith("/")) raw = `/${raw}`;
  if (!raw.endsWith("/")) raw = `${raw}/`;
  return raw;
};

export const isExternalUrl = (value: string): boolean => ABSOLUTE_PROTOCOL.test(value.trim());

/** Prefix a public asset path with the configured deployment base path. */
export const withBase = (basePath: string | null | undefined, path: string): string => {
  const value = path.trim();
  if (!value || isExternalUrl(value) || value.startsWith("#")) return value;
  const base = normalizeBasePath(basePath);
  const relative = value.replace(/^\/+/, "");
  if (base === "/") return `/${relative}`;
  if (value.startsWith(base)) return value;
  return `${base}${relative}`;
};

/** Build an absolute URL for sitemap, canonical, hreflang, RSS and JSON-LD. */
export const absoluteUrl = (
  routePath: string,
  siteUrl: string | null | undefined,
  basePath: string | null | undefined,
): string => {
  const origin = normalizeSiteUrl(siteUrl);
  const base = normalizeBasePath(basePath);
  const route = normalizeRoutePath(routePath);
  const basePrefix = base === "/" ? "" : base.slice(0, -1);
  return `${origin}${basePrefix}${route}`;
};

/** Build an absolute URL for a public asset/file path without adding a trailing slash. */
export const absoluteAssetUrl = (
  assetPath: string,
  siteUrl: string | null | undefined,
  basePath: string | null | undefined,
): string => {
  const value = assetPath.trim();
  if (/^https?:\/\//i.test(value)) return value;
  const origin = normalizeSiteUrl(siteUrl);
  const base = normalizeBasePath(basePath);
  const relative = value.replace(/^\/+/, "");
  return `${origin}${base}${relative}`;
};

/** Add the Persian prefix to an internal route path. */
export const localizePath = (locale: AppLocale, path: string): string => {
  const route = normalizeRoutePath(path);
  if (locale === "fa") {
    return route === "/" ? "/fa/" : `/fa${route}`;
  }
  return route;
};

/** Remove a locale prefix from a router pathname (base path is already removed by React Router). */
export const stripLocalePrefix = (pathname: string): { locale: AppLocale; path: string } => {
  const clean = pathname || "/";
  if (clean === "/fa" || clean === "/fa/") return { locale: "fa", path: "/" };
  if (clean.startsWith("/fa/")) {
    return { locale: "fa", path: normalizeRoutePath(clean.slice(3)) };
  }
  return { locale: "en", path: normalizeRoutePath(clean) };
};

export const getBasePath = (): string => {
  if (typeof __SITE_BASE__ !== "undefined") return normalizeBasePath(__SITE_BASE__);
  if (typeof process !== "undefined" && process.env.BASE_PATH) {
    return normalizeBasePath(process.env.BASE_PATH);
  }
  return "/";
};

export const getSiteUrl = (): string => {
  if (typeof __SITE_URL__ !== "undefined") return normalizeSiteUrl(__SITE_URL__);
  if (typeof process !== "undefined" && process.env.SITE_URL) {
    return normalizeSiteUrl(process.env.SITE_URL);
  }
  return normalizeSiteUrl("https://example.com");
};

/** Value for React Router's basename; undefined means the site is served at root. */
export const getRouterBasename = (basePath = getBasePath()): string | undefined => {
  const normalized = normalizeBasePath(basePath);
  return normalized === "/" ? undefined : normalized;
};

export const assetUrl = (path: string, basePath = getBasePath()): string =>
  withBase(basePath, path);

export const isPathWithinBase = (path: string, basePath: string): string | null => {
  const base = normalizeBasePath(basePath);
  if (base === "/") return path.startsWith("/") ? path : null;
  const baseWithoutSlash = base.slice(0, -1);
  if (path === baseWithoutSlash) return "/";
  return path.startsWith(base) ? `/${path.slice(base.length)}` : null;
};
