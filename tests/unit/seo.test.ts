import { describe, expect, it } from "vitest";
import { applySeoToDocument, buildSeoMeta, renderSeoHead } from "@/lib/seo/metadata";
import {
  articleJsonLd,
  breadcrumbJsonLd,
  graph,
  personJsonLd,
  projectJsonLd,
  webSiteJsonLd,
} from "@/lib/seo/jsonld";
import {
  getOgImagePathForRoute,
  getOgImagePathForSection,
  getOgSectionForPath,
  isOgCompatibleImage,
} from "@/config/og-images";
import { getProfile } from "@/lib/portfolio";
import { getTestContent } from "../helpers/content";

const baseInput = {
  title: "About <Zahra> & co",
  description: 'A "quoted" description & more',
  path: "/about/",
  locale: "en" as const,
  siteName: "Zahra Eskandari",
  siteUrl: "https://example.com",
  basePath: "/repo/",
  type: "article" as const,
  image: { url: "/images/og-default.png", alt: "Zahra Eskandari portfolio" },
  alternates: [
    { locale: "fa" as const, path: "/fa/about/" },
    { locale: "en" as const, path: "/about/" },
  ],
  publishedTime: "2026-12-01",
  modifiedTime: "2026-12-02",
  authorName: "Zahra Eskandari",
  rss: { title: "RSS", href: "/rss.xml" },
  jsonLd: [
    {
      "@context": "https://schema.org",
      "@graph": [{ "@type": "Person", name: "</script><script>alert(1)</script>" }],
    },
  ],
};

describe("SEO metadata builder", () => {
  it("builds canonical, hreflang, Open Graph, Twitter, RSS, and JSON-LD metadata", () => {
    const meta = buildSeoMeta(baseInput);
    expect(meta.canonical).toBe("https://example.com/repo/about/");
    expect(meta.robots).toBe("index, follow");
    expect(meta.dir).toBe("ltr");
    expect(meta.hreflangs).toEqual([
      { hrefLang: "en", href: "https://example.com/repo/about/" },
      { hrefLang: "fa", href: "https://example.com/repo/fa/about/" },
      { hrefLang: "x-default", href: "https://example.com/repo/about/" },
    ]);
    expect(meta.image).toEqual({
      url: "https://example.com/repo/images/og-default.png",
      alt: "Zahra Eskandari portfolio",
    });
    expect(meta.rss?.href).toBe("https://example.com/repo/rss.xml");
    expect(meta.type).toBe("article");
    expect(meta.publishedTime).toBe("2026-12-01");
    expect(meta.jsonLd).toHaveLength(1);
  });

  it("emits complete image metadata, locale alternates, author, and article taxonomy tags", () => {
    const meta = buildSeoMeta({
      ...baseInput,
      image: {
        url: "/images/og/about-en.jpg",
        alt: "About — Zahra Eskandari",
        width: 1200,
        height: 630,
        type: "image/jpeg",
      },
      articleSection: "Software testing",
      articleTags: ["Testing", "Quality"],
    });
    expect(meta.image).toEqual({
      url: "https://example.com/repo/images/og/about-en.jpg",
      alt: "About — Zahra Eskandari",
      width: 1200,
      height: 630,
      type: "image/jpeg",
    });
    const html = renderSeoHead(meta);
    expect(html).toContain(
      'property="og:image" content="https://example.com/repo/images/og/about-en.jpg"',
    );
    expect(html).toContain('property="og:image:type" content="image/jpeg"');
    expect(html).toContain('property="og:image:width" content="1200"');
    expect(html).toContain('property="og:image:height" content="630"');
    expect(html).toContain('property="og:image:alt" content="About — Zahra Eskandari"');
    expect(html).toContain(
      'name="twitter:image" content="https://example.com/repo/images/og/about-en.jpg"',
    );
    expect(html).toContain('name="twitter:image:alt" content="About — Zahra Eskandari"');
    expect(html).toContain('property="og:locale" content="en_US"');
    expect(html).toContain('property="og:locale:alternate" content="fa_IR"');
    expect(html).toContain('name="author" content="Zahra Eskandari"');
    expect(html).toContain('property="article:section" content="Software testing"');
    expect(html).toContain('property="article:tag" content="Testing"');
    expect(html).toContain('property="article:tag" content="Quality"');
  });

  it("supports noindex pages without hreflang alternates", () => {
    const meta = buildSeoMeta({ ...baseInput, noindex: true, path: "/404/", alternates: [] });
    expect(meta.robots).toBe("noindex, nofollow");
    expect(meta.hreflangs).toEqual([]);
    expect(meta.canonical).toBe("https://example.com/repo/404/");
    const html = renderSeoHead(meta);
    expect(html).toContain('content="noindex, nofollow"');
    expect(html).not.toContain("hreflang=");
  });

  it("defaults to the current localized path and RTL direction", () => {
    const meta = buildSeoMeta({
      ...baseInput,
      locale: "fa",
      path: "/fa/about/",
      alternates: undefined,
    });
    expect(meta.dir).toBe("rtl");
    expect(meta.hreflangs).toEqual([
      { hrefLang: "fa", href: "https://example.com/repo/fa/about/" },
      { hrefLang: "x-default", href: "https://example.com/repo/fa/about/" },
    ]);
  });

  it("renders escaped head tags and safely serializes JSON-LD", () => {
    const meta = buildSeoMeta(baseInput);
    const html = renderSeoHead(meta);
    expect(html).toMatch(/^<title data-seo-managed="true">About &lt;Zahra&gt; &amp; co<\/title>/);
    expect(html).toContain(
      'name="description" content="A &quot;quoted&quot; description &amp; more"',
    );
    expect(html).toContain('rel="canonical" href="https://example.com/repo/about/"');
    expect(html).toContain('property="og:type" content="article"');
    expect(html).toContain('property="og:url" content="https://example.com/repo/about/"');
    expect(html).toContain('property="article:published_time" content="2026-12-01T00:00:00.000Z"');
    expect(html).toContain('property="article:modified_time" content="2026-12-02T00:00:00.000Z"');
    expect(html).toContain('property="article:author" content="Zahra Eskandari"');
    expect(html).toContain('name="twitter:card" content="summary_large_image"');
    expect(html).toContain('rel="alternate" type="application/rss+xml"');
    expect(html).toContain("application/ld+json");
    expect(html).not.toContain("alert(1)</script>");
    expect(html).not.toContain("</script><script>");
    expect(html).toContain("\\u003c/script\\u003e");

    const withoutTitle = renderSeoHead(meta, { includeTitle: false });
    expect(withoutTitle).not.toContain("<title");
    expect(withoutTitle).toContain('rel="canonical"');
  });

  it("updates managed document metadata without duplicating tags on navigation", () => {
    const first = buildSeoMeta(baseInput);
    applySeoToDocument(first);
    expect(document.title).toBe("About <Zahra> & co");
    expect(document.documentElement.lang).toBe("en");
    expect(document.documentElement.dir).toBe("ltr");
    expect(document.head.querySelectorAll('[data-seo-managed="true"]').length).toBeGreaterThan(8);
    expect(document.head.querySelectorAll('script[type="application/ld+json"]')).toHaveLength(1);
    expect(document.head.querySelectorAll('meta[name="description"]')).toHaveLength(1);
    expect(document.head.querySelector('meta[name="description"]')?.getAttribute("content")).toBe(
      'A "quoted" description & more',
    );

    const second = buildSeoMeta({
      ...baseInput,
      title: "درباره من",
      description: "توضیح صفحه درباره من",
      path: "/fa/about/",
      locale: "fa",
      alternates: undefined,
      jsonLd: [],
    });
    applySeoToDocument(second);
    expect(document.title).toBe("درباره من");
    expect(document.documentElement.lang).toBe("fa");
    expect(document.documentElement.dir).toBe("rtl");
    expect(document.head.querySelectorAll('meta[name="description"]')).toHaveLength(1);
    expect(document.head.querySelectorAll('script[type="application/ld+json"]')).toHaveLength(0);
    expect(document.head.querySelector('link[rel="canonical"]')?.getAttribute("href")).toBe(
      "https://example.com/repo/fa/about/",
    );
  });
});

describe("Open Graph card helpers", () => {
  it("maps localized routes and content detail paths to section cards", () => {
    expect(getOgSectionForPath("/")).toBe("home");
    expect(getOgSectionForPath("/fa/")).toBe("home");
    expect(getOgSectionForPath("/about/")).toBe("about");
    expect(getOgSectionForPath("/fa/privacy/")).toBe("privacy");
    expect(getOgSectionForPath("/projects/focus-board/")).toBe("projects");
    expect(getOgSectionForPath("/fa/journal/understanding-software-testing/")).toBe("journal");
    expect(getOgSectionForPath("/bookshelf/the-quiet-workshop/")).toBe("bookshelf");
    expect(getOgSectionForPath("/beyond-code/")).toBe("beyond-code");
    expect(getOgSectionForPath("/unknown-custom-route/")).toBeNull();
    expect(getOgImagePathForSection("projects", "fa")).toBe("/images/og/projects-fa.jpg");
    expect(getOgImagePathForRoute("/fa/projects/focus-board/", "fa")).toBe(
      "/images/og/projects-fa.jpg",
    );
    expect(getOgImagePathForRoute("/unknown-custom-route/", "en")).toBeNull();
  });

  it("accepts only raster images that social crawlers support", () => {
    expect(isOgCompatibleImage("/content-assets/cover.webp")).toBe(true);
    expect(isOgCompatibleImage("/images/og/about-en.jpg")).toBe(true);
    expect(isOgCompatibleImage("/images/og-default.png")).toBe(true);
    expect(isOgCompatibleImage("/content-assets/cover.svg")).toBe(false);
    expect(isOgCompatibleImage(null)).toBe(false);
  });
});

describe("structured data helpers", () => {
  const fixture = getTestContent("fixture");
  const profile = getProfile(fixture.manifest, "en");
  const faProfile = getProfile(fixture.manifest, "fa");
  const siteUrl = "https://example.com";
  const basePath = "/repo/";

  it("describes only configured public person data", () => {
    const person = personJsonLd(fixture.site, fixture.manifest, profile, "en", siteUrl, basePath);
    expect(person["@type"]).toBe("Person");
    expect(person.name).toBe("Zahra Eskandari");
    expect(person.alternateName).toBe("زهرا اسکندری");
    expect(person.url).toBe("https://example.com/repo/");
    expect(person.jobTitle).toBe(profile.title);
    expect(Array.isArray(person.sameAs)).toBe(true);
    expect(person.sameAs).not.toContain("mailto:fixture@example.com");
    expect(Array.isArray(person.knowsAbout)).toBe(true);
    expect(person.knowsAbout).toContain("Playwright");
    expect(JSON.stringify(person)).not.toMatch(/avatar|portrait|image/i);

    const production = getTestContent("production");
    const productionProfile = getProfile(production.manifest, "en");
    const ownerPerson = personJsonLd(
      production.site,
      production.manifest,
      productionProfile,
      "en",
      siteUrl,
      basePath,
    );
    expect(ownerPerson.sameAs).toEqual(["https://github.com/nazaninzesk"]);
    expect(ownerPerson.knowsAbout).toEqual(
      expect.arrayContaining(["Playwright", "Manual Testing", "TypeScript"]),
    );
    expect(ownerPerson.knowsLanguage).toEqual(["English"]);
  });

  it("builds WebSite, breadcrumb, CreativeWork, and BlogPosting nodes", () => {
    const websiteFa = webSiteJsonLd(fixture.site, "fa", siteUrl, basePath);
    expect(websiteFa.url).toBe("https://example.com/repo/fa/");
    expect(websiteFa.inLanguage).toBe("fa-IR");
    expect(websiteFa.name).toBe("زهرا اسکندری");

    const breadcrumbs = breadcrumbJsonLd(
      [
        { name: "Home", path: "/" },
        { name: "About", path: "/about/" },
      ],
      siteUrl,
      basePath,
    );
    expect(breadcrumbs.itemListElement).toEqual([
      { "@type": "ListItem", position: 1, name: "Home", item: "https://example.com/repo/" },
      { "@type": "ListItem", position: 2, name: "About", item: "https://example.com/repo/about/" },
    ]);

    const project = fixture.manifest.projects.find(
      (item) => item.locale === "en" && item.slug === "focus-board",
    )!;
    const work = projectJsonLd({
      title: project.title,
      description: project.description,
      absoluteUrl: "https://example.com/repo/projects/focus-board/",
      author: { "@id": "https://example.com/repo/#person" },
      technologies: project.technologies,
      startedAt: project.startedAt,
      completedAt: project.completedAt,
      repository: project.repository,
      demo: project.demo,
      absoluteImageUrl: "https://example.com/repo/images/focus-board.svg",
      locale: "en",
    });
    expect(work["@type"]).toBe("CreativeWork");
    expect(work.codeRepository).toBe("https://example.com/fixtures/focus-board");
    expect(work.sameAs).toEqual(["https://example.com/fixtures/focus-board-demo"]);
    expect(work.image).toBe("https://example.com/repo/images/focus-board.svg");
    expect(work.datePublished).toBe("2026-04-20");
    expect(work.aggregateRating).toBeUndefined();

    const article = articleJsonLd({
      title: "Understanding Software Testing",
      description: "A useful article",
      absoluteUrl: "https://example.com/repo/journal/understanding-software-testing/",
      author: { "@id": "https://example.com/repo/#person" },
      publishedAt: "2026-11-20",
      updatedAt: null,
      section: "Software testing",
      tags: ["Testing"],
      absoluteImageUrl: "https://example.com/repo/cover.svg",
      siteName: "Zahra Eskandari",
      locale: "en",
    });
    expect(article["@type"]).toBe("BlogPosting");
    expect(article.datePublished).toBe("2026-11-20");
    expect(article.dateModified).toBe("2026-11-20");
    expect(article.inLanguage).toBe("en");
    expect(article.image).toBe("https://example.com/repo/cover.svg");
    expect(article.publisher).toEqual({ "@type": "Person", name: "Zahra Eskandari" });

    const faArticle = articleJsonLd({
      title: "درک آزمون نرم‌افزار",
      description: "توضیح",
      absoluteUrl: "https://example.com/repo/fa/journal/understanding-software-testing/",
      author: { "@id": "https://example.com/repo/fa/#person" },
      publishedAt: "2026-11-20",
      updatedAt: "2026-12-01",
      section: "آزمون نرم‌افزار",
      tags: [],
      absoluteImageUrl: null,
      siteName: "زهرا اسکندری",
      locale: "fa",
    });
    expect(faArticle.inLanguage).toBe("fa");
    expect(faArticle.dateModified).toBe("2026-12-01");
    expect(faArticle.image).toBeUndefined();

    const graphValue = graph(websiteFa, null, breadcrumbs);
    expect(graphValue[0]?.["@context"]).toBe("https://schema.org");
    expect((graphValue[0]?.["@graph"] as unknown[]).length).toBe(2);
    expect(faProfile.locale).toBe("fa");
  });
});
