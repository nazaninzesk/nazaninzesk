import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { extname, join, relative, resolve, sep } from "node:path";
import type { FeatureFlags } from "../../src/config/features";
import type { SiteConfig } from "../../src/config/site";
import {
  OG_IMAGE_HEIGHT,
  OG_IMAGE_WIDTH,
  getOgImagePathForRoute,
} from "../../src/config/og-images";
import type { ContentManifest } from "../../src/content/types";
import { getJournalArticles } from "../../src/lib/portfolio";
import {
  getAllRoutes,
  getRouteLastModified,
  routeToOutputFile,
} from "../../src/lib/routing/route-manifest";
import {
  absoluteAssetUrl,
  absoluteUrl,
  normalizeBasePath,
  normalizeSiteUrl,
} from "../../src/lib/url";

export class BuildVerificationError extends Error {
  readonly errors: string[];
  constructor(errors: string[]) {
    super(
      `Static build verification failed with ${errors.length} error(s):\n${errors.map((error) => `  - ${error}`).join("\n")}`,
    );
    this.name = "BuildVerificationError";
    this.errors = errors;
  }
}

export interface VerifyBuildOptions {
  rootDir: string;
  outDir: string;
  manifest: ContentManifest;
  features: FeatureFlags;
  siteUrl: string;
  basePath: string;
  fixture: boolean;
  /** Owner-approved contact channels; their values are allowed in production output. */
  contact?: SiteConfig["contact"];
}

export interface VerifyBuildResult {
  htmlFiles: number;
  routes: number;
  checkedReferences: number;
  warnings: string[];
}

const TEXT_EXTENSIONS = new Set([".html", ".js", ".mjs", ".css", ".json", ".xml", ".txt", ".svg"]);
const ASSET_EXTENSIONS = new Set([
  ".html",
  ".js",
  ".mjs",
  ".css",
  ".json",
  ".xml",
  ".txt",
  ".svg",
  ".png",
  ".jpg",
  ".jpeg",
  ".webp",
  ".avif",
  ".gif",
  ".ico",
  ".woff2",
  ".woff",
  ".pdf",
]);

const FORBIDDEN_PRODUCTION_STRINGS = [
  "DRAFT_PROJECT_SENTINEL_DO_NOT_PUBLISH",
  "DRAFT_ARTICLE_SENTINEL_DO_NOT_PUBLISH",
  "SCHEDULED_ARTICLE_SENTINEL_DO_NOT_PUBLISH",
  "FIXTURE ARTWORK",
  "__fixtures__",
  "fixture-resume.pdf",
  "fixture@example.com",
  "Nazanin",
  "nazanin",
  "TaskFlow",
  "Pixora",
  "DevTracker",
  "Amirkabir",
  "Tehran Polytechnic",
  "Zahra-Eskandari-OpenCode-Concept-Design",
  "hero-section-background",
];

const walkFiles = (dir: string, base = dir): string[] => {
  const files: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true }).sort((a, b) =>
    a.name.localeCompare(b.name),
  )) {
    const fullPath = join(dir, entry.name);
    if (entry.isDirectory()) files.push(...walkFiles(fullPath, base));
    else if (entry.isFile()) files.push(fullPath);
  }
  return files;
};

const decodeHtmlEntities = (value: string): string =>
  value
    .replaceAll("&amp;", "&")
    .replaceAll("&quot;", '"')
    .replaceAll("&#39;", "'")
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">");

export const verifyBuildOutputs = (options: VerifyBuildOptions): VerifyBuildResult => {
  const { outDir, manifest, features, fixture, contact } = options;
  const siteUrl = normalizeSiteUrl(options.siteUrl);
  const basePath = normalizeBasePath(options.basePath);
  const routes = getAllRoutes(manifest, features);
  const errors: string[] = [];
  const warnings: string[] = [];
  let checkedReferences = 0;

  if (!existsSync(outDir)) {
    throw new BuildVerificationError([`Output directory does not exist: ${outDir}`]);
  }

  const allFiles = walkFiles(outDir);
  const relativeFiles = allFiles.map((file) => relative(outDir, file).replaceAll(sep, "/"));
  const htmlFiles = allFiles.filter((file) => extname(file) === ".html");
  const resolveOutFile = (urlPath: string): string | null => {
    const normalized = urlPath.startsWith("/") ? urlPath : `/${urlPath}`;
    const target = resolve(outDir, `.${normalized}`);
    const rootWithSep = `${resolve(outDir)}${sep}`;
    if (!target.startsWith(rootWithSep) && target !== resolve(outDir)) return null;
    return target;
  };

  // Required root files
  for (const required of ["index.html", "404.html", "sitemap.xml", "robots.txt"]) {
    if (!existsSync(join(outDir, required)))
      errors.push(`Missing required output file: ${required}`);
  }
  if (!existsSync(join(outDir, "assets"))) errors.push("Missing built assets directory: assets/");
  for (const file of relativeFiles) {
    if (/\.(?:md|mdx)$/i.test(file))
      errors.push(`Source Markdown/MDX file leaked into production output: ${file}`);
    const ext = extname(file).toLowerCase();
    if (ext && !ASSET_EXTENSIONS.has(ext)) warnings.push(`Unexpected file type in output: ${file}`);
  }

  const indexHtml = existsSync(join(outDir, "index.html"))
    ? readFileSync(join(outDir, "index.html"), "utf8")
    : "";
  if (indexHtml && /<div id="root">\s*<\/div>/.test(indexHtml))
    errors.push("index.html was not prerendered (root is empty)");
  if (!/<title>[^<]+<\/title>/.test(indexHtml))
    errors.push("index.html is missing a prerendered title");
  if (!/rel="canonical"/.test(indexHtml)) errors.push("index.html is missing a canonical link");
  if (!/type="application\/ld\+json"/.test(indexHtml))
    errors.push("index.html is missing JSON-LD structured data");

  const fourOhFour = existsSync(join(outDir, "404.html"))
    ? readFileSync(join(outDir, "404.html"), "utf8")
    : "";
  if (fourOhFour) {
    if (!/content="noindex, nofollow"/.test(fourOhFour)) errors.push("404.html must be noindex");
    if (/<div id="root">\s*<\/div>/.test(fourOhFour))
      errors.push("404.html was not prerendered (root is empty)");
  }

  const checkReferenceUrl = (ref: string, sourceDescription: string, baseUrl: string): void => {
    const trimmed = ref.trim();
    if (
      !trimmed ||
      trimmed.startsWith("#") ||
      trimmed.startsWith("data:") ||
      trimmed.startsWith("blob:")
    )
      return;
    if (/^javascript:/i.test(trimmed)) {
      errors.push(`${sourceDescription}: javascript: URL is not allowed (${trimmed})`);
      return;
    }
    if (/^(?:[a-z][a-z\d+.-]*:|\/\/)/i.test(trimmed)) return;
    let url: URL;
    try {
      url = new URL(trimmed, baseUrl);
    } catch {
      errors.push(`${sourceDescription}: invalid URL "${ref}"`);
      return;
    }
    if (url.origin !== "https://build.invalid") return;
    checkedReferences += 1;
    if (!url.pathname.startsWith(basePath)) {
      errors.push(
        `${sourceDescription}: reference "${ref}" does not include base path "${basePath}"`,
      );
      return;
    }
    const relativePath = url.pathname.slice(basePath.length);
    const candidates = [
      relativePath === "" ? "index.html" : relativePath,
      relativePath.endsWith("/") ? `${relativePath}index.html` : `${relativePath}/index.html`,
    ];
    if (relativePath.endsWith("/")) candidates.unshift(`${relativePath}index.html`);
    const found = candidates.some((candidate) => {
      const file = resolveOutFile(candidate);
      return file !== null && existsSync(file) && statSync(file).isFile();
    });
    if (!found) {
      errors.push(`${sourceDescription}: broken internal reference "${ref}" -> ${url.pathname}`);
    }
  };

  // Every published route has a fully prerendered HTML file.
  for (const route of routes) {
    const relativeFile = routeToOutputFile(route.path);
    const absoluteFile = join(outDir, relativeFile);
    if (!existsSync(absoluteFile)) {
      errors.push(`Missing prerendered page for route ${route.path} (${relativeFile})`);
      continue;
    }
    const html = readFileSync(absoluteFile, "utf8");
    const expectedLang = route.locale === "fa" ? "fa" : "en";
    const expectedDir = route.locale === "fa" ? "rtl" : "ltr";
    if (!new RegExp(`<html[^>]*lang="${expectedLang}"[^>]*dir="${expectedDir}"`).test(html)) {
      errors.push(`${relativeFile}: expected <html lang="${expectedLang}" dir="${expectedDir}">`);
    }
    if (/<div id="root">\s*<\/div>/.test(html))
      errors.push(`${relativeFile}: root element is empty`);
    if (!/<title>[^<]+<\/title>/.test(html)) errors.push(`${relativeFile}: missing title`);
    if (!/<meta[^>]*name="description"[^>]*content="[^"]+"/.test(html)) {
      errors.push(`${relativeFile}: missing meta description`);
    }
    const canonical = absoluteUrl(route.path, siteUrl, basePath);
    const canonicalPattern = new RegExp(
      `<link[^>]*rel="canonical"[^>]*href="${canonical.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}"`,
    );
    if (!canonicalPattern.test(html)) {
      errors.push(`${relativeFile}: canonical URL mismatch (expected ${canonical})`);
    }
    if (
      !/<meta[^>]*property="og:title"/.test(html) ||
      !/<meta[^>]*property="og:description"/.test(html)
    ) {
      errors.push(`${relativeFile}: missing Open Graph metadata`);
    }
    if (
      !/<meta[^>]*name="twitter:card"[^>]*content="summary_large_image"/.test(html) ||
      !/<meta[^>]*name="twitter:image"[^>]*content="https?:\/\/[^"]+"/.test(html)
    ) {
      errors.push(`${relativeFile}: missing Twitter card metadata`);
    }
    if (!/<meta[^>]*property="og:image:alt"[^>]*content="[^"]+"/.test(html)) {
      errors.push(`${relativeFile}: missing og:image:alt`);
    }
    const ogImageMatch = html.match(
      /<meta[^>]*property="og:image"[^>]*content="([^"]+)"|content="([^"]+)"[^>]*property="og:image"/,
    );
    const ogImageUrl = ogImageMatch?.[1] ?? ogImageMatch?.[2] ?? null;
    if (!ogImageUrl) {
      errors.push(`${relativeFile}: missing og:image`);
    } else {
      try {
        const ogUrl = new URL(ogImageUrl.replaceAll("&amp;", "&"));
        const expectedOrigin = normalizeSiteUrl(siteUrl);
        const basePrefix = normalizeBasePath(basePath);
        if (ogUrl.origin !== new URL(expectedOrigin).origin) {
          errors.push(`${relativeFile}: og:image uses an unexpected origin: ${ogImageUrl}`);
        } else if (!ogUrl.pathname.startsWith(basePrefix)) {
          errors.push(
            `${relativeFile}: og:image does not include base path "${basePrefix}": ${ogImageUrl}`,
          );
        } else {
          const relativeOg = ogUrl.pathname.slice(basePrefix.length);
          const ogFile = resolveOutFile(relativeOg);
          if (!ogFile || !existsSync(ogFile) || !statSync(ogFile).isFile()) {
            errors.push(`${relativeFile}: og:image file is missing from output: ${ogImageUrl}`);
          }
        }
      } catch {
        errors.push(`${relativeFile}: og:image is not a valid absolute URL: ${ogImageUrl}`);
      }
    }
    const routeOg = getOgImagePathForRoute(route.path, route.locale);
    if (routeOg) {
      const ogFile = resolveOutFile(routeOg);
      if (!ogFile || !existsSync(ogFile)) {
        errors.push(`${relativeFile}: missing section Open Graph card ${routeOg}`);
      }
      const expectedRouteOgUrl = absoluteAssetUrl(routeOg, siteUrl, basePath);
      if (ogImageUrl === expectedRouteOgUrl) {
        if (
          !new RegExp(`<meta[^>]*property="og:image:width"[^>]*content="${OG_IMAGE_WIDTH}"`).test(
            html,
          ) ||
          !new RegExp(`<meta[^>]*property="og:image:height"[^>]*content="${OG_IMAGE_HEIGHT}"`).test(
            html,
          ) ||
          !/<meta[^>]*property="og:image:type"[^>]*content="image\/jpeg"/.test(html)
        ) {
          errors.push(
            `${relativeFile}: missing ${OG_IMAGE_WIDTH}×${OG_IMAGE_HEIGHT} section OG image metadata`,
          );
        }
      }
    }
    if (!/type="application\/ld\+json"/.test(html))
      errors.push(`${relativeFile}: missing JSON-LD structured data`);
    if (!/<div id="root"><[a-z]/.test(html))
      errors.push(`${relativeFile}: body was not server-rendered`);

    const pageBase = `https://build.invalid${basePath}${route.path === "/" ? "" : route.path.slice(1)}`;
    const baseUrl = new URL(pageBase.endsWith("/") ? pageBase : `${pageBase}/`).href;
    for (const match of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
      if (match[1]) checkReferenceUrl(decodeHtmlEntities(match[1]), relativeFile, baseUrl);
    }
    for (const match of html.matchAll(/srcset="([^"]+)"/g)) {
      const value = decodeHtmlEntities(match[1] ?? "");
      for (const candidate of value.split(",")) {
        const urlPart = candidate.trim().split(/\s+/)[0];
        if (urlPart) checkReferenceUrl(urlPart, relativeFile, baseUrl);
      }
    }
  }

  // Also validate references in 404.html and asset URLs inside built CSS.
  if (fourOhFour) {
    const baseUrl = `https://build.invalid${basePath}`;
    for (const match of fourOhFour.matchAll(/(?:href|src)="([^"]+)"/g)) {
      if (match[1]) checkReferenceUrl(decodeHtmlEntities(match[1]), "404.html", baseUrl);
    }
  }
  for (const cssFile of allFiles.filter((file) => extname(file) === ".css")) {
    const css = readFileSync(cssFile, "utf8");
    const relativeCss = relative(outDir, cssFile).replaceAll(sep, "/");
    const cssUrl = `https://build.invalid${basePath}${relativeCss}`;
    for (const match of css.matchAll(/url\(\s*(['"]?)([^'")]+)\1\s*\)/g)) {
      if (match[2]) {
        checkedReferences += 1;
        const ref = match[2].trim();
        if (ref.startsWith("data:") || /^https?:/i.test(ref)) continue;
        const resolved = new URL(ref, cssUrl);
        if (!resolved.pathname.startsWith(basePath)) {
          errors.push(`${relativeCss}: url(${ref}) does not include base path "${basePath}"`);
          continue;
        }
        const relativeAsset = resolved.pathname.slice(basePath.length);
        const assetFile = resolveOutFile(relativeAsset);
        if (!assetFile || !existsSync(assetFile)) {
          errors.push(`${relativeCss}: broken CSS asset url(${ref})`);
        }
      }
    }
  }

  // No output should expose the reference mockup or fixture material in production.
  if (!fixture) {
    // The configured public origin and base path are deployment values, not content claims.
    // Strip them before scanning so a repository name that overlaps a forbidden reference
    // term in its GitHub Pages URL does not fail the content guard.
    const stripDeploymentPaths = (value: string): string => {
      let stripped = value.replaceAll(siteUrl, "");
      if (basePath !== "/") {
        stripped = stripped.replaceAll(basePath, "/");
        stripped = stripped.replaceAll(basePath.slice(0, -1), "");
      }
      for (const approvedValue of [contact?.email, contact?.github, contact?.linkedin]) {
        const trimmed = approvedValue?.trim();
        if (!trimmed) continue;
        stripped = stripped.replaceAll(trimmed, "");
        // Contact and résumé pages also print links without their protocol and trailing slash.
        const displayForm = trimmed.replace(/^https?:\/\//i, "").replace(/\/+$/, "");
        if (displayForm && displayForm !== trimmed) {
          stripped = stripped.replaceAll(displayForm, "");
        }
      }
      return stripped;
    };
    const forbiddenRegexes: { label: string; regex: RegExp }[] = [
      ...FORBIDDEN_PRODUCTION_STRINGS.map((value) => ({
        label: value,
        regex:
          value === "NZE" ? /\bNZE\b/ : new RegExp(value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")),
      })),
      { label: "concept-design reference filename", regex: /image\.webp/i },
    ];
    for (const file of allFiles) {
      const rel = relative(outDir, file).replaceAll(sep, "/");
      if (/logo|monogram|avatar|nazanin|concept-design/i.test(rel)) {
        errors.push(`Unapproved brand/reference asset in production output: ${rel}`);
      }
      if (!TEXT_EXTENSIONS.has(extname(file).toLowerCase())) continue;
      const content = stripDeploymentPaths(readFileSync(file, "utf8"));
      for (const { label, regex } of forbiddenRegexes) {
        if (regex.test(content)) {
          errors.push(
            `Forbidden reference/fixture text "${label}" found in production output: ${rel}`,
          );
          break;
        }
      }
    }
    for (const dirName of ["__fixtures__"]) {
      if (existsSync(join(outDir, dirName)))
        errors.push(`Fixture directory leaked into production output: ${dirName}`);
    }
  } else {
    const fixtureHome = existsSync(join(outDir, "index.html"))
      ? readFileSync(join(outDir, "index.html"), "utf8")
      : "";
    if (!fixtureHome.includes('data-fixture-banner="true"')) {
      errors.push("Fixture build is missing its visible fixture banner on the homepage");
    }
    if (!fixtureHome.includes("__fixtures__/test-portrait.svg")) {
      errors.push("Fixture build is missing the optional portrait test asset on the homepage");
    }
  }

  // Disabled optional features must not leave routes or output behind.
  const disabledProbes: string[] = [];
  if (!features.journal) disabledProbes.push("/journal/", "/fa/journal/");
  if (!features.bookshelf) disabledProbes.push("/bookshelf/", "/fa/bookshelf/");
  if (!features.beyondCode) disabledProbes.push("/beyond-code/", "/fa/beyond-code/");
  for (const probe of disabledProbes) {
    const outputFile = join(outDir, routeToOutputFile(probe));
    if (existsSync(outputFile)) errors.push(`Disabled feature route was generated: ${probe}`);
  }

  // Sitemap: exact published route set, absolute URLs, no drafts or disabled content.
  const sitemapPath = join(outDir, "sitemap.xml");
  if (existsSync(sitemapPath)) {
    const sitemap = readFileSync(sitemapPath, "utf8");
    const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) =>
      decodeHtmlEntities(match[1] ?? ""),
    );
    const expectedLocs = routes.map((route) => absoluteUrl(route.path, siteUrl, basePath));
    const expectedSet = new Set(expectedLocs);
    if (locs.length !== expectedSet.size) {
      errors.push(
        `Sitemap contains ${locs.length} URLs; expected exactly ${expectedSet.size} published routes`,
      );
    }
    for (const loc of locs) {
      if (!expectedSet.has(loc)) errors.push(`Sitemap contains unexpected URL: ${loc}`);
    }
    for (const expected of expectedSet) {
      if (!locs.includes(expected)) errors.push(`Sitemap is missing published URL: ${expected}`);
    }
    for (const disabledPath of disabledProbes) {
      if (sitemap.includes(`${basePath === "/" ? "" : basePath.slice(0, -1)}${disabledPath}`)) {
        errors.push(`Sitemap references disabled route: ${disabledPath}`);
      }
    }
    for (const route of routes) {
      const lastmod = getRouteLastModified(route, manifest);
      if (lastmod && !new RegExp(`<lastmod>${lastmod}</lastmod>`).test(sitemap)) {
        errors.push(`Sitemap is missing lastmod ${lastmod} for ${route.path}`);
      }
      const routeOg = getOgImagePathForRoute(route.path, route.locale);
      if (routeOg) {
        const expectedImageLoc = absoluteAssetUrl(routeOg, siteUrl, basePath);
        if (!sitemap.includes(`<image:loc>${expectedImageLoc}</image:loc>`)) {
          errors.push(`Sitemap is missing Open Graph image for ${route.path}`);
        }
      }
    }
  }

  const robotsPath = join(outDir, "robots.txt");
  if (existsSync(robotsPath)) {
    const robots = readFileSync(robotsPath, "utf8");
    const expectedSitemap = absoluteAssetUrl("/sitemap.xml", siteUrl, basePath);
    if (!robots.includes(`Sitemap: ${expectedSitemap}`)) {
      errors.push(`robots.txt is missing Sitemap: ${expectedSitemap}`);
    }
  }

  // RSS
  const expectedRss: string[] = [];
  if (features.journal && features.journalRSS) {
    for (const locale of ["en", "fa"] as const) {
      if (getJournalArticles(manifest, locale).length > 0) {
        expectedRss.push(locale === "fa" ? "fa/rss.xml" : "rss.xml");
      }
    }
    for (const file of expectedRss) {
      const rssPath = join(outDir, file);
      if (!existsSync(rssPath)) {
        errors.push(`Missing RSS feed: ${file}`);
        continue;
      }
      const rss = readFileSync(rssPath, "utf8");
      const locale = file.startsWith("fa/") ? "fa" : "en";
      for (const article of getJournalArticles(manifest, locale)) {
        if (!rss.includes(article.title.replaceAll("&", "&amp;")) && !rss.includes(article.title)) {
          errors.push(`RSS feed ${file} is missing article: ${article.title}`);
        }
      }
      for (const marker of ["DRAFT_ARTICLE_SENTINEL", "SCHEDULED_ARTICLE_SENTINEL"]) {
        if (rss.includes(marker))
          errors.push(`RSS feed ${file} contains unpublished content marker ${marker}`);
      }
    }
  }
  for (const feed of ["rss.xml", "fa/rss.xml"]) {
    if (existsSync(join(outDir, feed)) && !expectedRss.includes(feed)) {
      errors.push(`Unexpected RSS feed generated: ${feed}`);
    }
  }

  // Optional search index
  const searchFiles = ["search-index.en.json", "search-index.fa.json"];
  if (features.globalSearch) {
    const routePaths = new Set(routes.map((route) => route.path));
    for (const file of searchFiles) {
      const searchPath = join(outDir, file);
      if (!existsSync(searchPath)) {
        errors.push(`Missing search index: ${file}`);
        continue;
      }
      try {
        const docs = JSON.parse(readFileSync(searchPath, "utf8")) as {
          url?: string;
          title?: string;
          locale?: string;
          group?: string;
        }[];
        if (!Array.isArray(docs)) throw new Error("not an array");
        const expectedLocale = file.endsWith(".fa.json") ? "fa" : "en";
        for (const doc of docs) {
          if (!doc.url || !doc.title || doc.locale !== expectedLocale) {
            errors.push(`Malformed search document in ${file}`);
            break;
          }
          const pathname = doc.url.split(/[?#]/, 1)[0] ?? doc.url;
          if (!routePaths.has(pathname)) {
            errors.push(`Search index ${file} points to unpublished route: ${doc.url}`);
          }
        }
      } catch (error) {
        errors.push(
          `Invalid search index ${file}: ${error instanceof Error ? error.message : String(error)}`,
        );
      }
    }
  } else {
    for (const file of searchFiles) {
      if (existsSync(join(outDir, file)))
        errors.push(`Search index generated while globalSearch is disabled: ${file}`);
    }
  }

  // Page titles and descriptions should be unique across localized routes.
  const seenTitles = new Map<string, string>();
  const seenDescriptions = new Map<string, string>();
  for (const route of routes) {
    const file = join(outDir, routeToOutputFile(route.path));
    if (!existsSync(file)) continue;
    const html = readFileSync(file, "utf8");
    const title = /<title>([^<]*)<\/title>/.exec(html)?.[1];
    const desc = /<meta[^>]*name="description"[^>]*content="([^"]+)"/.exec(html)?.[1];
    if (title) {
      if (seenTitles.has(title))
        errors.push(
          `Duplicate page title "${title}" on ${route.path} and ${seenTitles.get(title)}`,
        );
      seenTitles.set(title, route.path);
    }
    if (desc) {
      if (seenDescriptions.has(desc))
        errors.push(
          `Duplicate meta description shared by ${route.path} and ${seenDescriptions.get(desc)}`,
        );
      seenDescriptions.set(desc, route.path);
    }
  }

  if (errors.length > 0) throw new BuildVerificationError(errors);
  return { htmlFiles: htmlFiles.length, routes: routes.length, checkedReferences, warnings };
};
