import { expect, test } from "@playwright/test";
import { expectCleanPage, expectImagesLoaded, scrollThroughPage, watchPage } from "./helpers";

const BASE = "/zahra-portfolio";
const SITE_URL = "https://example.com";

test.describe("repository-subpath deployment (/zahra-portfolio/)", () => {
  test("home loads with correct base-prefixed assets, fonts, links, and canonical URL", async ({
    page,
  }) => {
    const watch = watchPage(page);
    await page.emulateMedia({ reducedMotion: "reduce" });
    const response = await page.goto(`${BASE}/`, { waitUntil: "networkidle" });
    expect(response?.status()).toBe(200);
    await expect(page.getByRole("heading", { level: 1, name: "Zahra Eskandari" })).toBeVisible();
    await page.evaluate(async () => {
      if (document.fonts?.ready) await document.fonts.ready;
    });

    expect(
      watch.requests.filter(
        (url) => /^https?:/i.test(url) && !url.startsWith(`http://127.0.0.1:4180${BASE}/`),
      ),
      "all requests must stay inside the configured base path",
    ).toEqual([]);
    const external = watch.requests.filter(
      (url) => /^https?:/i.test(url) && !url.startsWith("http://127.0.0.1:"),
    );
    expect(external).toEqual([]);

    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      "href",
      `${SITE_URL}${BASE}/`,
    );
    await expect(page.locator('link[rel="icon"]')).toHaveAttribute("href", `${BASE}/favicon.svg`);
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
      "content",
      `${SITE_URL}${BASE}/images/og/home-en.jpg`,
    );
    const ogImageResponse = await page.request.get(`${BASE}/images/og/home-en.jpg`);
    expect(ogImageResponse.status()).toBe(200);
    expect(ogImageResponse.headers()["content-type"]).toContain("image/jpeg");
    await expect(page.getByRole("banner").locator('[data-brand-name="true"]')).toHaveAttribute(
      "href",
      `${BASE}/`,
    );
    const projectsLink = page
      .getByRole("banner")
      .getByRole("navigation", { name: "Primary navigation" })
      .getByRole("link", { name: "Projects" });
    await expect(projectsLink).toHaveAttribute("href", `${BASE}/projects/`);

    const styles = await page.evaluate(() => ({
      bodyBackground: getComputedStyle(document.body).backgroundColor,
      headingFont: getComputedStyle(document.querySelector("h1") as HTMLElement).fontFamily,
      loraLoaded: document.fonts.check('1em "Lora"'),
      interLoaded: document.fonts.check('1em "Inter"'),
      manropeLoaded: document.fonts.check('1em "Manrope"'),
    }));
    expect(styles.bodyBackground).toBe("rgb(245, 247, 244)");
    expect(styles.headingFont).toContain("Lora");
    expect(styles.loraLoaded).toBe(true);
    expect(styles.interLoaded).toBe(true);
    expect(styles.manropeLoaded).toBe(true);

    await scrollThroughPage(page);
    await expectImagesLoaded(page);
    const heroImage = page.locator(".hero-backdrop-img");
    await expect(heroImage).toHaveAttribute("src", `${BASE}/images/hero/hero-background-2000.webp`);
    expect(
      await heroImage.evaluate((image) => (image as HTMLImageElement).naturalWidth),
    ).toBeGreaterThan(0);

    await projectsLink.click();
    await expect(page).toHaveURL(new RegExp(`${BASE}/projects/$`));
    await expect(page.getByRole("heading", { level: 1, name: "Projects" })).toBeVisible();
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      "href",
      `${SITE_URL}${BASE}/projects/`,
    );
    await expectCleanPage(page, watch);
  });

  test("nested routes, hard refresh, language switch, and localized 404 work under the base path", async ({
    page,
  }) => {
    const watch = watchPage(page);
    await page.emulateMedia({ reducedMotion: "reduce" });
    const aboutResponse = await page.goto(`${BASE}/about/`, { waitUntil: "networkidle" });
    expect(aboutResponse?.status()).toBe(200);
    await expect(page.getByRole("heading", { level: 1, name: "About" })).toBeVisible();
    await page.reload({ waitUntil: "networkidle" });
    await expect(page.getByRole("heading", { level: 1, name: "About" })).toBeVisible();
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      "href",
      `${SITE_URL}${BASE}/about/`,
    );

    await page.getByRole("button", { name: /Choose language/ }).click();
    await page.getByRole("menuitem", { name: /فارسی/ }).click();
    await expect(page).toHaveURL(new RegExp(`${BASE}/fa/about/$`));
    await expect(page.locator("html")).toHaveAttribute("lang", "fa");
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await expect(page.getByRole("heading", { level: 1, name: "درباره من" })).toBeVisible();
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      "href",
      `${SITE_URL}${BASE}/fa/about/`,
    );

    await page.goto(`${BASE}/fa/journal/`, { waitUntil: "networkidle" });
    await expect(page).toHaveURL(new RegExp(`${BASE}/fa/404/$`));
    await expect(
      page.getByRole("heading", { level: 1, name: "این صفحه راهش را گم کرده است." }),
    ).toBeVisible();
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
      "content",
      "noindex, nofollow",
    );
    const homeLink = page.getByRole("link", { name: "بازگشت به صفحه اصلی" });
    await expect(homeLink).toHaveAttribute("href", `${BASE}/fa/`);
    await homeLink.click();
    await expect(page).toHaveURL(new RegExp(`${BASE}/fa/$`));
    await expect(page.getByRole("heading", { level: 1, name: "زهرا اسکندری" })).toBeVisible();

    const disabledResponse = await page.goto(`${BASE}/journal/`, { waitUntil: "domcontentloaded" });
    expect(disabledResponse?.status()).toBe(404);
    await expect(
      page.getByRole("heading", { level: 1, name: "This page has wandered off." }),
    ).toBeVisible();
    await expectCleanPage(page, watch, { allow404Console: true });
  });

  test("sitemap, robots, trailing-slash redirect, and isolation match the configured base path", async ({
    page,
  }) => {
    const sitemapResponse = await page.request.get(`${BASE}/sitemap.xml`);
    expect(sitemapResponse.status()).toBe(200);
    const sitemap = await sitemapResponse.text();
    const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1] ?? "");
    expect(locs.length).toBe(20);
    for (const loc of locs) {
      expect(loc.startsWith(`${SITE_URL}${BASE}/`), loc).toBe(true);
    }
    expect(locs).toContain(`${SITE_URL}${BASE}/`);
    expect(locs).toContain(`${SITE_URL}${BASE}/fa/about/`);
    expect(sitemap).not.toContain("/journal/");
    expect(sitemap).not.toContain("draft");

    const robots = await (await page.request.get(`${BASE}/robots.txt`)).text();
    expect(robots).toContain(`Sitemap: ${SITE_URL}${BASE}/sitemap.xml`);

    const redirect = await page.request.get(BASE, { maxRedirects: 0 });
    expect(redirect.status()).toBe(301);
    expect(redirect.headers().location).toBe(`${BASE}/`);

    const rootResponse = await page.request.get("/");
    expect(rootResponse.status()).toBe(404);
    const rssResponse = await page.request.get(`${BASE}/rss.xml`);
    expect(rssResponse.status()).toBe(404);
  });
});
