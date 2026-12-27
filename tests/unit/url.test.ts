import { describe, expect, it } from "vitest";
import {
  absoluteAssetUrl,
  absoluteUrl,
  getRouterBasename,
  localizePath,
  normalizeBasePath,
  normalizeRoutePath,
  normalizeSiteUrl,
  stripLocalePrefix,
  withBase,
} from "@/lib/url";

describe("URL utilities", () => {
  it("normalizes base paths for root, project repositories, and custom inputs", () => {
    expect(normalizeBasePath(undefined)).toBe("/");
    expect(normalizeBasePath("")).toBe("/");
    expect(normalizeBasePath("/")).toBe("/");
    expect(normalizeBasePath("repo")).toBe("/repo/");
    expect(normalizeBasePath("/repo")).toBe("/repo/");
    expect(normalizeBasePath("//repo//sub")).toBe("/repo/sub/");
  });

  it("normalizes site URLs and rejects invalid values", () => {
    expect(normalizeSiteUrl(undefined)).toBe("https://example.com");
    expect(normalizeSiteUrl("https://example.com/")).toBe("https://example.com");
    expect(normalizeSiteUrl("example.com")).toBe("https://example.com");
    expect(normalizeSiteUrl("https://example.com/base/")).toBe("https://example.com/base");
    expect(() => normalizeSiteUrl("http://[invalid")).toThrow(/Invalid SITE_URL/);
  });

  it("normalizes internal route paths to a trailing slash without query or hash", () => {
    expect(normalizeRoutePath("")).toBe("/");
    expect(normalizeRoutePath("/")).toBe("/");
    expect(normalizeRoutePath("about")).toBe("/about/");
    expect(normalizeRoutePath("/about?q=1#team")).toBe("/about/");
    expect(normalizeRoutePath("//a//b/")).toBe("/a/b/");
  });

  it("joins deployment base paths with public assets without altering external URLs", () => {
    expect(withBase("/", "/images/hero.webp")).toBe("/images/hero.webp");
    expect(withBase("/repo/", "/images/hero.webp")).toBe("/repo/images/hero.webp");
    expect(withBase("/repo/", "/repo/images/hero.webp")).toBe("/repo/images/hero.webp");
    expect(withBase("/repo/", "https://cdn.example.com/a.png")).toBe(
      "https://cdn.example.com/a.png",
    );
    expect(withBase("/repo/", "#section")).toBe("#section");
    expect(withBase("/repo/", "mailto:someone@example.com")).toBe("mailto:someone@example.com");
  });

  it("builds canonical route and asset URLs for root and subpath deployments", () => {
    expect(absoluteUrl("/", "https://example.com", "/")).toBe("https://example.com/");
    expect(absoluteUrl("/about/", "https://example.com", "/repo/")).toBe(
      "https://example.com/repo/about/",
    );
    expect(absoluteUrl("about", "https://example.com/", "/repo")).toBe(
      "https://example.com/repo/about/",
    );
    expect(absoluteAssetUrl("/rss.xml", "https://example.com", "/repo/")).toBe(
      "https://example.com/repo/rss.xml",
    );
    expect(absoluteAssetUrl("/images/og.png", "https://example.com", "/")).toBe(
      "https://example.com/images/og.png",
    );
    expect(
      absoluteAssetUrl("https://cdn.example.com/og.png", "https://example.com", "/repo/"),
    ).toBe("https://cdn.example.com/og.png");
  });

  it("localizes paths for English and Persian routes", () => {
    expect(localizePath("en", "/")).toBe("/");
    expect(localizePath("en", "/about/")).toBe("/about/");
    expect(localizePath("fa", "/")).toBe("/fa/");
    expect(localizePath("fa", "/about/")).toBe("/fa/about/");
    expect(localizePath("fa", "/journal/categories/testing/")).toBe(
      "/fa/journal/categories/testing/",
    );
  });

  it("detects locale prefixes without confusing ordinary paths", () => {
    expect(stripLocalePrefix("/")).toEqual({ locale: "en", path: "/" });
    expect(stripLocalePrefix("/about/")).toEqual({ locale: "en", path: "/about/" });
    expect(stripLocalePrefix("/fa")).toEqual({ locale: "fa", path: "/" });
    expect(stripLocalePrefix("/fa/")).toEqual({ locale: "fa", path: "/" });
    expect(stripLocalePrefix("/fa/about/")).toEqual({ locale: "fa", path: "/about/" });
    expect(stripLocalePrefix("/fabric/")).toEqual({ locale: "en", path: "/fabric/" });
  });

  it("computes React Router basenames", () => {
    expect(getRouterBasename("/")).toBeUndefined();
    expect(getRouterBasename("/repo/")).toBe("/repo/");
  });
});
