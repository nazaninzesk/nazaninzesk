// @vitest-environment node
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  getAllRoutes,
  getRouteAlternates,
  getRouteLastModified,
  getLanguageSwitchTarget,
  routeToOutputFile,
  checkContentReferences,
} from "@/lib/routing/route-manifest";
import {
  buildSearchDocuments,
  generateRobots,
  generateRss,
  generateSitemap,
  writeStaticOutputs,
  type TranslationBundle,
} from "../../scripts/lib/static-output";
import { getTestContent } from "../helpers/content";

const fixture = getTestContent("fixture");
const production = getTestContent("production");
const fixtureRoutes = getAllRoutes(fixture.manifest, fixture.features);
const productionRoutes = getAllRoutes(production.manifest, production.features);
const translations: Record<"en" | "fa", TranslationBundle> = {
  en: JSON.parse(
    readFileSync(join(process.cwd(), "src/locales/en/translation.json"), "utf8"),
  ) as TranslationBundle,
  fa: JSON.parse(
    readFileSync(join(process.cwd(), "src/locales/fa/translation.json"), "utf8"),
  ) as TranslationBundle,
};

describe("route generation and feature gating", () => {
  it("generates only enabled pages for the honest production site", () => {
    expect(productionRoutes).toHaveLength(20);
    expect(productionRoutes.map((route) => route.kind).sort()).toEqual(
      [
        "about",
        "about",
        "career",
        "career",
        "contact",
        "contact",
        "education",
        "education",
        "experience",
        "experience",
        "home",
        "home",
        "privacy",
        "privacy",
        "projects",
        "projects",
        "resume",
        "resume",
        "skills",
        "skills",
      ].sort(),
    );
    expect(productionRoutes.some((route) => route.path.includes("journal"))).toBe(false);
    expect(productionRoutes.some((route) => route.path.includes("bookshelf"))).toBe(false);
    expect(productionRoutes.some((route) => route.path.includes("beyond-code"))).toBe(false);
  });

  it("never creates empty optional pages just because a feature flag is true", () => {
    const routes = getAllRoutes(production.manifest, {
      ...production.features,
      journal: true,
      journalSearch: true,
      journalRSS: true,
      bookshelf: true,
      beyondCode: true,
    });
    expect(routes).toHaveLength(20);
    expect(routes.some((route) => route.kind === "journal" || route.kind === "bookshelf")).toBe(
      false,
    );
    expect(routes.some((route) => route.kind === "beyond-code")).toBe(false);
  });

  it("generates all published fixture routes and excludes drafts and scheduled posts", () => {
    expect(fixtureRoutes).toHaveLength(56);
    expect(new Set(fixtureRoutes.map((route) => route.path)).size).toBe(fixtureRoutes.length);
    const paths = fixtureRoutes.map((route) => route.path);
    expect(paths).toContain("/journal/understanding-software-testing/");
    expect(paths).toContain("/fa/journal/understanding-software-testing/");
    expect(paths).toContain("/journal/categories/software-testing/");
    expect(paths).toContain("/journal/tags/learning/");
    expect(paths).toContain("/bookshelf/the-quiet-workshop/");
    expect(paths).toContain("/fa/beyond-code/");
    expect(paths).toContain("/fa/projects/focus-board/");
    expect(paths.some((path) => /draft|scheduled|future/.test(path))).toBe(false);
    expect(paths).toContain("/journal/learning-notes/");
    expect(paths).not.toContain("/fa/journal/learning-notes/");
  });

  it("omits the Persian journal when only English articles exist", () => {
    const enOnlyJournal = {
      ...fixture.manifest,
      journal: fixture.manifest.journal.filter((article) => article.locale === "en"),
    };
    const routes = getAllRoutes(enOnlyJournal, {
      ...fixture.features,
      bookshelf: false,
      beyondCode: false,
    });
    expect(routes.some((route) => route.locale === "en" && route.kind === "journal")).toBe(true);
    expect(routes.some((route) => route.locale === "fa" && route.kind === "journal")).toBe(false);
    expect(routes.some((route) => route.locale === "fa" && route.kind === "article")).toBe(false);
  });

  it("maps output files for root and nested localized routes", () => {
    expect(routeToOutputFile("/")).toBe("index.html");
    expect(routeToOutputFile("/about/")).toBe("about/index.html");
    expect(routeToOutputFile("/fa/journal/learning-notes/")).toBe(
      "fa/journal/learning-notes/index.html",
    );
  });
});

describe("language alternates and fallback behavior", () => {
  const focusEn = fixtureRoutes.find(
    (route) => route.locale === "en" && route.path === "/projects/focus-board/",
  );
  const campusEn = fixtureRoutes.find(
    (route) => route.locale === "en" && route.path === "/projects/campus-notes/",
  );
  const articleEn = fixtureRoutes.find(
    (route) => route.locale === "en" && route.path === "/journal/understanding-software-testing/",
  );
  const categoryFa = fixtureRoutes.find(
    (route) => route.locale === "fa" && route.path === "/fa/journal/categories/software-testing/",
  );

  it("pairs translated routes and leaves untranslated entries single-locale", () => {
    expect(focusEn).toBeDefined();
    if (focusEn) {
      expect(Object.keys(getRouteAlternates(focusEn, fixtureRoutes)).sort()).toEqual(["en", "fa"]);
      expect(getRouteAlternates(focusEn, fixtureRoutes).fa?.path).toBe("/fa/projects/focus-board/");
    }
    expect(campusEn).toBeDefined();
    if (campusEn) {
      expect(Object.keys(getRouteAlternates(campusEn, fixtureRoutes))).toEqual(["en"]);
    }
    expect(articleEn).toBeDefined();
    if (articleEn) {
      expect(getRouteAlternates(articleEn, fixtureRoutes).fa?.path).toBe(
        "/fa/journal/understanding-software-testing/",
      );
    }
    expect(categoryFa).toBeDefined();
    if (categoryFa) {
      expect(getRouteAlternates(categoryFa, fixtureRoutes).en?.path).toBe(
        "/journal/categories/software-testing/",
      );
    }
  });

  it("switches language while preserving the page when a translation exists", () => {
    expect(
      getLanguageSwitchTarget("/projects/focus-board/", "fa", fixtureRoutes, "localized-home"),
    ).toBe("/fa/projects/focus-board/");
    expect(getLanguageSwitchTarget("/fa/about/", "en", fixtureRoutes, "localized-home")).toBe(
      "/about/",
    );
    expect(
      getLanguageSwitchTarget(
        "/journal/understanding-software-testing/",
        "fa",
        fixtureRoutes,
        "localized-home",
      ),
    ).toBe("/fa/journal/understanding-software-testing/");
  });

  it("falls back safely when no translation exists", () => {
    expect(
      getLanguageSwitchTarget("/projects/campus-notes/", "fa", fixtureRoutes, "localized-home"),
    ).toBe("/fa/");
    expect(getLanguageSwitchTarget("/projects/campus-notes/", "fa", fixtureRoutes, "listing")).toBe(
      "/fa/projects/",
    );
    expect(
      getLanguageSwitchTarget("/journal/learning-notes/", "fa", fixtureRoutes, "listing"),
    ).toBe("/fa/journal/");
    expect(getLanguageSwitchTarget("/does-not-exist/", "fa", fixtureRoutes, "localized-home")).toBe(
      "/fa/",
    );
    expect(getLanguageSwitchTarget("/does-not-exist/", "fa", fixtureRoutes, "listing")).toBe(
      "/fa/",
    );
  });
});

describe("content references and last-modified metadata", () => {
  it("validates project and article references inside published content", () => {
    expect(checkContentReferences(fixture.manifest)).toEqual([]);
    const broken = {
      ...fixture.manifest,
      experience: fixture.manifest.experience.map((entry, index) =>
        index === 0 ? { ...entry, relatedProjects: ["missing-project"] } : entry,
      ),
    };
    const issues = checkContentReferences(broken);
    expect(issues).toHaveLength(1);
    expect(issues[0]?.message).toContain('relatedProjects references "missing-project"');
  });

  it("derives lastmod values from published metadata", () => {
    const article = fixtureRoutes.find(
      (route) => route.path === "/journal/understanding-software-testing/",
    );
    expect(article && getRouteLastModified(article, fixture.manifest)).toBe("2026-12-01");
    const structuring = fixtureRoutes.find(
      (route) => route.path === "/journal/structuring-react-projects/",
    );
    expect(structuring && getRouteLastModified(structuring, fixture.manifest)).toBe("2026-10-08");
    const focus = fixtureRoutes.find((route) => route.path === "/projects/focus-board/");
    expect(focus && getRouteLastModified(focus, fixture.manifest)).toBe("2026-04-20");
    const about = fixtureRoutes.find((route) => route.path === "/about/");
    expect(about && getRouteLastModified(about, fixture.manifest)).toBe("2026-12-16");
    const category = fixtureRoutes.find((route) => route.kind === "journal-category");
    expect(category && getRouteLastModified(category, fixture.manifest)).toBeNull();
  });
});

describe("sitemap, RSS, and search static outputs", () => {
  it("builds an absolute sitemap with alternates and deployment base path", () => {
    const sitemap = generateSitemap(
      fixtureRoutes,
      fixture.manifest,
      "https://example.com",
      "/repo/",
    );
    const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
    expect(locs).toHaveLength(fixtureRoutes.length);
    expect(locs).toContain("https://example.com/repo/");
    expect(locs).toContain("https://example.com/repo/about/");
    expect(locs).toContain("https://example.com/repo/fa/journal/understanding-software-testing/");
    expect(sitemap).toContain(
      'hreflang="fa" href="https://example.com/repo/fa/projects/focus-board/"',
    );
    expect(sitemap).toContain(
      'hreflang="x-default" href="https://example.com/repo/journal/understanding-software-testing/"',
    );
    expect(sitemap).not.toContain('campus-notes/" hreflang="fa"');
    expect(sitemap).not.toContain("draft");
    expect(sitemap).not.toContain("scheduled");
    expect(sitemap).toContain("<lastmod>2026-12-01</lastmod>");
    expect(sitemap).toContain('xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"');
    const imageLocs = [...sitemap.matchAll(/<image:loc>([^<]+)<\/image:loc>/g)].map(
      (match) => match[1],
    );
    expect(imageLocs).toHaveLength(fixtureRoutes.length);
    expect(imageLocs).toContain("https://example.com/repo/images/og/projects-en.jpg");
    expect(imageLocs).toContain("https://example.com/repo/images/og/journal-fa.jpg");
    expect(imageLocs).toContain("https://example.com/repo/images/og/bookshelf-en.jpg");
  });

  it("builds robots.txt pointing at the absolute sitemap URL", () => {
    expect(generateRobots("https://example.com", "/repo/")).toBe(
      "User-agent: *\nAllow: /\n\nSitemap: https://example.com/repo/sitemap.xml\n",
    );
  });

  it("builds RSS feeds from published articles only", () => {
    const enXml = generateRss(
      "en",
      fixture.manifest.journal.filter((article) => article.locale === "en"),
      translations.en,
      fixture.site,
      "https://example.com",
      "/repo/",
    );
    expect(enXml).not.toBeNull();
    expect(enXml).toContain("<language>en</language>");
    expect(enXml).toContain("Understanding Software Testing");
    expect(enXml).toContain("https://example.com/repo/journal/understanding-software-testing/");
    expect(enXml).toContain("<category>Software testing</category>");
    expect(enXml).not.toContain("Draft Article Sentinel");
    expect(enXml).not.toContain("Scheduled Article Sentinel");
    expect(
      generateRss("en", [], translations.en, fixture.site, "https://example.com", "/repo/"),
    ).toBeNull();
    const faXml = generateRss(
      "fa",
      fixture.manifest.journal.filter((article) => article.locale === "fa"),
      translations.fa,
      fixture.site,
      "https://example.com",
      "/repo/",
    );
    expect(faXml).toContain("<language>fa-IR</language>");
    expect(faXml).toContain("درک آزمون نرم‌افزار");
    expect(faXml).toContain("https://example.com/repo/fa/rss.xml");
  });

  it("generates locale-aware search documents for published content only", () => {
    const enDocs = buildSearchDocuments(
      fixture.manifest,
      fixture.features,
      fixtureRoutes,
      "en",
      translations.en,
    );
    const faDocs = buildSearchDocuments(
      fixture.manifest,
      fixture.features,
      fixtureRoutes,
      "fa",
      translations.fa,
    );
    const routePaths = new Set(fixtureRoutes.map((route) => route.path));
    expect(enDocs.length).toBeGreaterThan(20);
    expect(faDocs.length).toBeGreaterThan(15);
    for (const doc of enDocs) {
      expect(doc.locale).toBe("en");
      expect(routePaths.has(doc.url.split(/[?#]/, 1)[0] ?? doc.url)).toBe(true);
    }
    for (const doc of faDocs) {
      expect(doc.locale).toBe("fa");
      expect(doc.url.startsWith("/fa/")).toBe(true);
      expect(routePaths.has(doc.url.split(/[?#]/, 1)[0] ?? doc.url)).toBe(true);
    }
    expect(new Set(enDocs.map((doc) => doc.group))).toEqual(
      new Set(["pages", "projects", "journal", "skills", "books"]),
    );
    expect(enDocs.some((doc) => doc.title === "Focus Board")).toBe(true);
    expect(enDocs.some((doc) => doc.title === "Playwright")).toBe(true);
    expect(enDocs.some((doc) => doc.title === "The Quiet Workshop")).toBe(true);
    expect(enDocs.some((doc) => doi(doc).includes("draft") || doi(doc).includes("scheduled"))).toBe(
      false,
    );
    const serialized = JSON.stringify(enDocs);
    expect(serialized).not.toContain("Draft Project Sentinel");
    expect(serialized).not.toContain("Draft Article Sentinel");
    expect(serialized).not.toContain("Scheduled Article Sentinel");
    expect(serialized).not.toContain("draft-project");
    expect(serialized).not.toContain("draft-article");
    expect(serialized).not.toContain("scheduled-article");

    const productionDocs = buildSearchDocuments(
      production.manifest,
      production.features,
      productionRoutes,
      "en",
      translations.en,
    );
    expect(new Set(productionDocs.map((doc) => doc.group))).toEqual(new Set(["pages", "skills"]));
    expect(productionDocs.some((doc) => doc.title === "Projects")).toBe(true);
    expect(productionDocs.some((doc) => doc.title === "Journal")).toBe(false);

    function doi(doc: { id: string; url: string }): string {
      return doc.id.toLowerCase() + " " + doc.url.toLowerCase();
    }
  });

  it("writes RSS and search files only when their features are enabled", () => {
    const temp = mkdtempSync(join(tmpdir(), "zahra-static-output-"));
    try {
      const productionOut = join(temp, "production");
      const productionResult = writeStaticOutputs({
        rootDir: process.cwd(),
        outDir: productionOut,
        manifest: production.manifest,
        features: production.features,
        routes: productionRoutes,
        site: production.site,
        siteUrl: "https://example.com",
        basePath: "/",
      });
      expect(productionResult.rssFiles).toEqual([]);
      expect(productionResult.searchFiles).toEqual([]);
      expect(existsSync(join(productionOut, "sitemap.xml"))).toBe(true);
      expect(existsSync(join(productionOut, "robots.txt"))).toBe(true);
      expect(existsSync(join(productionOut, "rss.xml"))).toBe(false);
      expect(existsSync(join(productionOut, "search-index.en.json"))).toBe(false);
      const robots = readFileSync(join(productionOut, "robots.txt"), "utf8");
      expect(robots).toContain("Sitemap: https://example.com/sitemap.xml");

      const fixtureOut = join(temp, "fixture");
      const fixtureResult = writeStaticOutputs({
        rootDir: process.cwd(),
        outDir: fixtureOut,
        manifest: fixture.manifest,
        features: fixture.features,
        routes: fixtureRoutes,
        site: fixture.site,
        siteUrl: "https://example.com",
        basePath: "/",
      });
      expect(fixtureResult.rssFiles.sort()).toEqual(["fa/rss.xml", "rss.xml"]);
      expect(fixtureResult.searchFiles.sort()).toEqual([
        "search-index.en.json",
        "search-index.fa.json",
      ]);
      for (const file of [...fixtureResult.rssFiles, ...fixtureResult.searchFiles]) {
        expect(existsSync(join(fixtureOut, file))).toBe(true);
      }
      const rss = readFileSync(join(fixtureOut, "rss.xml"), "utf8");
      expect(rss).not.toContain("Draft Article Sentinel");
      expect(rss).not.toContain("Scheduled Article Sentinel");
    } finally {
      rmSync(temp, { recursive: true, force: true });
    }
  });
});
