import { expect, test } from "@playwright/test";
import {
  assertUniqueH1,
  checkAxe,
  expectCleanPage,
  expectImagesLoaded,
  expectNoHorizontalOverflow,
  gotoPrepared,
  scrollThroughPage,
  watchPage,
} from "./helpers";

const SITE_URL = "https://example.com";

test.describe("production portfolio — default photo-free, logo-free static site", () => {
  test("home page is complete, honest, photo-free, logo-free, and makes no unauthorized requests", async ({
    page,
  }) => {
    const watch = watchPage(page);
    await gotoPrepared(page, "/", { expectStatus: 200 });
    await expect(page.getByRole("heading", { level: 1, name: "Zahra Eskandari" })).toBeVisible();
    await expect(page).toHaveTitle(/Zahra Eskandari/);
    await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", /\S/);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", `${SITE_URL}/`);
    await expect(page.locator('meta[property="og:title"]')).toHaveAttribute(
      "content",
      /Zahra Eskandari/,
    );
    await expect(page.locator('script[type="application/ld+json"]')).toHaveCount(1);
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.locator("html")).toHaveAttribute("dir", "ltr");

    const header = page.getByRole("banner");
    const brand = header.locator('[data-brand-name="true"]');
    await expect(brand).toHaveText("Zahra Eskandari");
    await expect(brand.locator("img")).toHaveCount(0);
    await expect(header.locator("img")).toHaveCount(0);
    await expect(page.locator("[data-portrait-image]")).toHaveCount(0);
    await expect(page.locator('img[src*="__fixtures__"]')).toHaveCount(0);
    await expect(page.locator("[data-fixture-banner]")).toHaveCount(0);
    await expect(page.locator('[data-social="github"]').first()).toHaveAttribute(
      "href",
      "https://github.com/nazaninzesk",
    );
    await expect(page.locator('[data-social="email"]').first()).toHaveAttribute(
      "href",
      "mailto:nazaninzesk@gmail.com",
    );
    await expect(page.getByText("Open to conversations")).toHaveCount(0);

    const nav = header.getByRole("navigation", { name: "Primary navigation" });
    await expect(nav.getByRole("link", { name: "Home" })).toHaveAttribute("href", "/");
    await expect(nav.getByRole("link", { name: "Home" })).toHaveAttribute("aria-current", "page");
    await expect(nav.getByRole("link", { name: "About" })).toHaveAttribute("href", "/about/");
    await expect(nav.getByRole("link", { name: "Projects" })).toHaveAttribute("href", "/projects/");
    await expect(nav.getByRole("button", { name: /Career/ })).toBeVisible();
    await expect(nav.getByRole("link", { name: "Contact" })).toHaveAttribute("href", "/contact/");
    await expect(page.getByRole("link", { name: "Journal" })).toHaveCount(0);
    await expect(page.getByRole("link", { name: "Bookshelf" })).toHaveCount(0);
    await expect(page.getByRole("link", { name: "Beyond Code" })).toHaveCount(0);
    await expect(header.getByRole("link", { name: "Resume" })).toHaveAttribute("href", "/resume/");

    await expect(page.getByText("Software Developer & QA Engineer").first()).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "The first case studies are taking shape." }),
    ).toBeVisible();
    await expect(page.locator("[data-project-card]")).toHaveCount(0);
    await expect(page.locator('[data-home-section="skills"]')).toBeVisible();
    await expect(
      page.locator('[data-home-section="skills"] [data-home-skill-category]'),
    ).toHaveCount(4);
    await expect(page.locator('[data-home-section="skills"] [data-skill-chip]')).toHaveCount(21);
    await expect(page.locator('[data-home-section="career"]')).toBeVisible();
    await expect(page.locator('[data-home-section="education"]')).toBeVisible();
    await expect(page.getByRole("heading", { name: "Latest from the journal" })).toHaveCount(0);
    await expect(page.getByRole("link", { name: /Download résumé/ })).toHaveCount(0);

    await scrollThroughPage(page);
    await expectImagesLoaded(page);
    await expectNoHorizontalOverflow(page, "home desktop");
    const html = await page.content();
    expect(html).not.toMatch(
      /Nazanin|\bNZE\b|TaskFlow|Pixora|DevTracker|Amirkabir|Tehran Polytechnic/,
    );
    expect(
      watch.requests.some((url) => /__fixtures__|fixture-resume|search-index|rss\.xml/.test(url)),
    ).toBe(false);
    await expectCleanPage(page, watch);
  });

  test("all enabled routes support direct navigation, canonical metadata, and hard refresh", async ({
    page,
  }) => {
    test.setTimeout(120_000);
    const routes = [
      { path: "/", h1: "Zahra Eskandari", lang: "en", dir: "ltr" },
      { path: "/about/", h1: "About", lang: "en", dir: "ltr" },
      { path: "/projects/", h1: "Projects", lang: "en", dir: "ltr" },
      { path: "/career/", h1: "Career overview", lang: "en", dir: "ltr" },
      { path: "/experience/", h1: "Experience", lang: "en", dir: "ltr" },
      { path: "/education/", h1: "Education", lang: "en", dir: "ltr" },
      { path: "/skills/", h1: "Technical skills", lang: "en", dir: "ltr" },
      { path: "/resume/", h1: "Zahra Eskandari", lang: "en", dir: "ltr" },
      { path: "/contact/", h1: "Let’s connect", lang: "en", dir: "ltr" },
      { path: "/privacy/", h1: "Privacy policy", lang: "en", dir: "ltr" },
      { path: "/fa/", h1: "زهرا اسکندری", lang: "fa", dir: "rtl" },
      { path: "/fa/about/", h1: "درباره من", lang: "fa", dir: "rtl" },
      { path: "/fa/projects/", h1: "پروژه‌ها", lang: "fa", dir: "rtl" },
      { path: "/fa/contact/", h1: "در ارتباط باشیم", lang: "fa", dir: "rtl" },
    ];
    for (const route of routes) {
      const response = await gotoPrepared(page, route.path, { expectStatus: 200 });
      expect(response?.status()).toBe(200);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(route.h1);
      await assertUniqueH1(page, route.path);
      await expect(page.locator("html")).toHaveAttribute("lang", route.lang);
      await expect(page.locator("html")).toHaveAttribute("dir", route.dir);
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
        "href",
        new URL(route.path, SITE_URL).href,
      );
      const routeLocale = route.path.startsWith("/fa/") ? "fa" : "en";
      const routeWithoutLocale = route.path.replace(/^\/fa\//, "").replace(/^\/+/, "");
      const routeSection = routeWithoutLocale ? routeWithoutLocale.split("/")[0] : "home";
      await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
        "content",
        `${SITE_URL}/images/og/${routeSection}-${routeLocale}.jpg`,
      );
      await expect(page.locator('meta[property="og:image:width"]')).toHaveAttribute(
        "content",
        "1200",
      );
      await expect(page.locator('meta[property="og:image:height"]')).toHaveAttribute(
        "content",
        "630",
      );
      await expect(page.locator('meta[property="og:image:type"]')).toHaveAttribute(
        "content",
        "image/jpeg",
      );
      await expect(page.locator('meta[property="og:image:alt"]')).toHaveAttribute("content", /.+/);
      const refreshed = await page.reload({ waitUntil: "networkidle" });
      expect(refreshed?.status(), `reload status for ${route.path}`).toBe(200);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(route.h1);
    }
  });

  test("client-side navigation, career dropdown, and browser history work", async ({ page }) => {
    const watch = watchPage(page);
    await gotoPrepared(page, "/");
    const header = page.getByRole("banner");
    const nav = header.getByRole("navigation", { name: "Primary navigation" });

    await nav.getByRole("link", { name: "Projects" }).click();
    await expect(page).toHaveURL(/\/projects\/$/);
    await expect(page.getByRole("heading", { level: 1, name: "Projects" })).toBeVisible();
    await expect(nav.getByRole("link", { name: "Projects" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    await expect(page.getByRole("heading", { name: "No projects published yet" })).toBeVisible();

    await nav.getByRole("link", { name: "About" }).click();
    await expect(page).toHaveURL(/\/about\/$/);
    await expect(page.getByRole("heading", { level: 1, name: "About" })).toBeVisible();
    await expect(nav.getByRole("link", { name: "About" })).toHaveAttribute("aria-current", "page");
    await expect(page.getByRole("main")).toBeFocused();

    await page.goBack();
    await expect(page).toHaveURL(/\/projects\/$/);
    await expect(page.getByRole("heading", { level: 1, name: "Projects" })).toBeVisible();
    await page.goForward();
    await expect(page).toHaveURL(/\/about\/$/);
    await expect(page.getByRole("heading", { level: 1, name: "About" })).toBeVisible();

    const careerTrigger = nav.getByRole("button", { name: /Career/ });
    await careerTrigger.click();
    await expect(careerTrigger).toHaveAttribute("aria-expanded", "true");
    await expect(nav.getByRole("link", { name: "Career overview" })).toHaveAttribute(
      "href",
      "/career/",
    );
    await expect(nav.getByRole("link", { name: "Experience" })).toHaveAttribute(
      "href",
      "/experience/",
    );
    await expect(nav.getByRole("link", { name: "Education" })).toHaveAttribute(
      "href",
      "/education/",
    );
    await expect(nav.getByRole("link", { name: "Technical skills" })).toHaveAttribute(
      "href",
      "/skills/",
    );
    await nav.getByRole("link", { name: "Experience" }).click();
    await expect(page).toHaveURL(/\/experience\/$/);
    await expect(page.getByRole("heading", { level: 1, name: "Experience" })).toBeVisible();
    await expect(careerTrigger).toHaveAttribute("aria-expanded", "false");

    await header.getByRole("link", { name: "Resume" }).click();
    await expect(page).toHaveURL(/\/resume\/$/);
    await expect(page.getByRole("heading", { level: 1, name: "Zahra Eskandari" })).toBeVisible();
    await expectCleanPage(page, watch);
  });

  test("Career link opens the Career page and the chevron button opens the career menu", async ({
    page,
  }) => {
    const watch = watchPage(page);
    await gotoPrepared(page, "/");
    const nav = page.getByRole("banner").getByRole("navigation", { name: "Primary navigation" });
    const careerLink = nav.getByRole("link", { name: "Career", exact: true });
    const careerMenu = nav.getByRole("button", { name: "Career menu" });

    await expect(careerLink).toHaveAttribute("href", "/career/");
    await expect(careerMenu).toHaveAttribute("aria-expanded", "false");
    await expect(nav.getByRole("link", { name: "Experience" })).toHaveCount(0);

    await careerLink.click();
    await expect(page).toHaveURL(/\/career\/$/);
    await expect(page.getByRole("heading", { level: 1, name: "Career overview" })).toBeVisible();
    await expect(careerLink).toHaveAttribute("aria-current", "page");
    await expect(nav.getByRole("link", { name: "Experience" })).toHaveCount(0);

    await careerMenu.click();
    await expect(careerMenu).toHaveAttribute("aria-expanded", "true");
    await expect(nav.getByRole("link", { name: "Experience" })).toHaveAttribute(
      "href",
      "/experience/",
    );
    await nav.getByRole("link", { name: "Technical skills" }).click();
    await expect(page).toHaveURL(/\/skills\/$/);
    await expect(page.getByRole("heading", { level: 1, name: "Technical skills" })).toBeVisible();
    await expect(careerMenu).toHaveAttribute("aria-expanded", "false");
    await expectCleanPage(page, watch);
  });

  test("Career opens on hover and clicking Contact does not reopen it", async ({ page }) => {
    const watch = watchPage(page);
    await gotoPrepared(page, "/");
    const nav = page.getByRole("banner").getByRole("navigation", { name: "Primary navigation" });
    const careerTrigger = nav.getByRole("button", { name: /Career/ });
    const contactLink = nav.getByRole("link", { name: "Contact" });

    await expect(careerTrigger).toHaveAttribute("aria-expanded", "false");
    await careerTrigger.hover();
    await expect(careerTrigger).toHaveAttribute("aria-expanded", "true");
    await expect(nav.getByRole("link", { name: "Career overview" })).toBeVisible();
    await contactLink.hover();
    await expect(careerTrigger).toHaveAttribute("aria-expanded", "false");
    await contactLink.click();
    await expect(page).toHaveURL(/\/contact\/$/);
    await expect(page.getByRole("heading", { level: 1, name: "Let’s connect" })).toBeVisible();
    await expect(careerTrigger).toHaveAttribute("aria-expanded", "false");
    await expect(nav.getByRole("link", { name: "Career overview" })).toHaveCount(0);
    await expectCleanPage(page, watch);
  });

  test("theme follows the system on first visit, persists explicit light/dark choices, and avoids a flash", async ({
    page,
  }) => {
    const watch = watchPage(page);
    await page.emulateMedia({ colorScheme: "dark" });

    // No stored preference: detect the dark system theme before first paint and save it.
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await expect(page.locator("html")).toHaveClass(/dark/);
    await expect
      .poll(async () => page.evaluate(() => window.localStorage.getItem("zahra-theme")))
      .toBe("dark");
    await page.waitForLoadState("networkidle");
    await expect(page.getByRole("button", { name: "Switch to light theme" })).toBeVisible();
    await expect(page.getByRole("button", { name: /System/ })).toHaveCount(0);

    // An explicit light choice overrides the dark system preference and survives reloads.
    await page.getByRole("button", { name: "Switch to light theme" }).click();
    await expect(page.locator("html")).not.toHaveClass(/dark/);
    await expect
      .poll(async () => page.evaluate(() => window.localStorage.getItem("zahra-theme")))
      .toBe("light");
    await expect(page.getByRole("button", { name: "Switch to dark theme" })).toBeVisible();

    await page.goto("/", { waitUntil: "domcontentloaded" });
    await expect(page.locator("html")).not.toHaveClass(/dark/);
    await page.waitForLoadState("networkidle");
    await expect(page.getByRole("button", { name: "Switch to dark theme" })).toBeVisible();

    await page.getByRole("button", { name: "Switch to dark theme" }).click();
    await expect(page.locator("html")).toHaveClass(/dark/);
    await expect
      .poll(async () => page.evaluate(() => window.localStorage.getItem("zahra-theme")))
      .toBe("dark");

    // Later system changes must not override the stored choice.
    await page.emulateMedia({ colorScheme: "light" });
    await expect(page.locator("html")).toHaveClass(/dark/);
    const reloaded = await page.reload({ waitUntil: "networkidle" });
    expect(reloaded?.status()).toBe(200);
    await expect(page.locator("html")).toHaveClass(/dark/);
    await expect(page.getByRole("button", { name: "Switch to light theme" })).toBeVisible();
    await expectCleanPage(page, watch);
  });

  test("seasonal ambient background can be paused from the footer and remembers the choice", async ({
    page,
  }) => {
    const watch = watchPage(page);
    await page.emulateMedia({ colorScheme: "light", reducedMotion: "no-preference" });
    await gotoPrepared(page, "/", { expectStatus: 200, reduceMotion: false });
    const toggle = page.getByRole("switch", { name: "Background animation" });
    await expect(toggle).toHaveAttribute("aria-checked", "true");

    const layer = page.locator("[data-ambient-layer]");
    await expect(layer).toHaveAttribute("data-season", /^(spring|summer|autumn|winter)$/);
    await expect(layer).toHaveAttribute("data-phase", /^(day|night)$/);
    await expect(layer).toHaveAttribute("aria-hidden", "true");
    expect(await layer.locator(".ambient-particle").count()).toBeGreaterThan(5);

    await toggle.scrollIntoViewIfNeeded();
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-checked", "false");
    await expect(layer).toHaveCount(0);
    await expect
      .poll(async () => page.evaluate(() => window.localStorage.getItem("zahra-ambient-motion")))
      .toBe("off");

    await page.reload({ waitUntil: "networkidle" });
    await expect(toggle).toHaveAttribute("aria-checked", "false");
    await expect(page.locator("[data-ambient-layer]")).toHaveCount(0);

    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-checked", "true");
    await expect(page.locator("[data-ambient-layer]")).toBeVisible();
    await expect
      .poll(async () => page.evaluate(() => window.localStorage.getItem("zahra-ambient-motion")))
      .toBe("on");
    await expectCleanPage(page, watch);
  });

  test("winter snow renders distinctive snowflakes, accumulates a bank, and reveals a snowman", async ({
    browser,
  }) => {
    const context = await browser.newContext({
      baseURL: "http://127.0.0.1:4174",
      viewport: { width: 1280, height: 900 },
      timezoneId: "Asia/Tehran",
      locale: "en-US",
      colorScheme: "light",
      reducedMotion: "no-preference",
    });
    const page = await context.newPage();
    const watch = watchPage(page);
    await page.clock.install({ time: new Date("2026-01-15T08:30:00Z") });
    await page.goto("/", { waitUntil: "networkidle" });

    const layer = page.locator("[data-ambient-layer]");
    await expect(layer).toHaveAttribute("data-season", "winter");
    const flakes = layer.locator(".ambient-particle--snow svg.ambient-snowflake");
    await expect(flakes).toHaveCount(24);
    const firstFlakeSize = await layer
      .locator(".ambient-particle--snow")
      .first()
      .evaluate((element) => element.getBoundingClientRect().width);
    expect(firstFlakeSize).toBeGreaterThan(8);
    await expect(page.locator("[data-ambient-snowman]")).toHaveCount(0);

    await page.clock.runFor(12 * 600);
    const ground = page.locator("[data-ambient-snow-ground]");
    await expect(ground).toBeVisible();
    expect(Number(await ground.getAttribute("data-snow-level"))).toBeGreaterThanOrEqual(12);
    await expect(page.locator("[data-ambient-snowman]")).toHaveCount(0);

    await page.clock.runFor(68 * 600);
    await expect(page.locator("[data-ambient-snowman]")).toBeVisible();
    await expect(page.locator("[data-ambient-snowman] svg.ambient-snowman")).toBeVisible();
    expect(Number(await ground.getAttribute("data-snow-level"))).toBeGreaterThanOrEqual(70);
    // The snow bank height transitions smoothly; wait for it to settle before measuring.
    await page.waitForTimeout(1000);
    const bankHeight = await page
      .locator(".ambient-ground-bank")
      .evaluate((element) => element.getBoundingClientRect().height);
    expect(bankHeight).toBeGreaterThan(25);
    await expectCleanPage(page, watch);
    await context.close();
  });

  test("spring, summer, and autumn grounds accumulate, reveal, and launch seasonal projectiles", async ({
    browser,
  }) => {
    const cases = [
      { season: "spring", iso: "2026-04-15T08:30:00Z", kind: "butterfly" },
      { season: "summer", iso: "2026-07-15T08:30:00Z", kind: "firefly" },
      { season: "autumn", iso: "2026-10-15T08:30:00Z", kind: "acorn" },
    ] as const;
    for (const item of cases) {
      const context = await browser.newContext({
        baseURL: "http://127.0.0.1:4174",
        viewport: { width: 1280, height: 900 },
        timezoneId: "Asia/Tehran",
        locale: "en-US",
        colorScheme: "light",
        reducedMotion: "no-preference",
      });
      const page = await context.newPage();
      const watch = watchPage(page);
      await page.clock.install({ time: new Date(item.iso) });
      await page.clock.pauseAt(new Date(item.iso));
      await page.goto("/", { waitUntil: "networkidle" });
      await expect(page.locator("[data-ambient-layer]")).toHaveAttribute(
        "data-season",
        item.season,
      );
      await page.clock.runFor(12 * 600);
      const ground = page.locator("[data-ambient-ground]");
      await expect(ground).toBeVisible();
      await expect(ground).toHaveAttribute("data-ground-season", item.season);
      expect(Number(await ground.getAttribute("data-accumulation-level"))).toBeGreaterThanOrEqual(
        12,
      );
      await expect(page.locator(`[data-ambient-season-vignette="${item.season}"]`)).toHaveCount(0);

      await page.clock.runFor(68 * 600);
      const vignette = page.locator(`[data-ambient-season-vignette="${item.season}"]`);
      await expect(vignette).toBeVisible();
      await expect(vignette.locator("svg").first()).toBeVisible();
      await page.waitForTimeout(700);
      const before = await vignette.boundingBox();
      expect(before).not.toBeNull();

      await vignette.click();
      const projectile = page.locator("[data-ambient-projectile]");
      await expect(projectile).toHaveCount(1);
      await expect(page.locator(`[data-projectile-kind="${item.kind}"]`)).toHaveCount(1);
      await expect(projectile).toHaveAttribute("data-projectile-legs", "3");
      const projectileStyle = await projectile.getAttribute("style");
      expect(projectileStyle).toContain("--p1-x");
      expect(projectileStyle).toContain("--p2-x");
      expect(projectileStyle).toContain("--p3-x");
      expect(
        await projectile.evaluate((element) => getComputedStyle(element).animationDuration),
      ).toBe("4.35s");
      await page.clock.runFor(960);
      await expect(page.locator(`[data-ambient-impact="${item.season}"]`)).toHaveCount(1);
      await page.clock.runFor(1380);
      await expect(page.locator(`[data-ambient-impact="${item.season}"]`)).toHaveCount(0);
      await page.clock.runFor(120);
      await expect(page.locator(`[data-ambient-impact="${item.season}"]`)).toHaveCount(1);
      await page.clock.runFor(1380);
      await expect(page.locator(`[data-ambient-impact="${item.season}"]`)).toHaveCount(0);
      await page.clock.runFor(100);
      await expect(page.locator(`[data-ambient-impact="${item.season}"]`)).toHaveCount(1);
      await page.clock.runFor(600);
      await page.waitForTimeout(850);
      await expect(projectile).toHaveCount(0);
      await expect(vignette).toHaveAttribute("data-vignette-index", "1");
      const after = await vignette.boundingBox();
      expect(after).not.toBeNull();
      expect(Math.abs((after?.x ?? 0) - (before?.x ?? 0))).toBeGreaterThan(80);
      await expectCleanPage(page, watch);
      await context.close();
    }
  });

  test("seasonal clicks trigger spring flowers, summer trees, and autumn leaf bursts", async ({
    browser,
  }) => {
    const cases = [
      {
        season: "spring",
        iso: "2026-04-15T08:30:00Z",
        selector: ".ambient-click-flower",
        minCount: 4,
      },
      {
        season: "summer",
        iso: "2026-07-15T08:30:00Z",
        selector: ".ambient-click-tree__canopy",
        minCount: 1,
      },
      {
        season: "autumn",
        iso: "2026-10-15T08:30:00Z",
        selector: ".ambient-burst-leaf",
        minCount: 8,
      },
    ] as const;
    for (const item of cases) {
      const context = await browser.newContext({
        baseURL: "http://127.0.0.1:4174",
        viewport: { width: 1280, height: 900 },
        timezoneId: "Asia/Tehran",
        locale: "en-US",
        colorScheme: "light",
        reducedMotion: "no-preference",
      });
      const page = await context.newPage();
      const watch = watchPage(page);
      await page.clock.install({ time: new Date(item.iso) });
      await page.goto("/", { waitUntil: "networkidle" });
      await expect(page.locator("[data-ambient-layer]")).toHaveAttribute(
        "data-season",
        item.season,
      );
      await page.getByRole("heading", { level: 1 }).click();
      const effect = page.locator(`[data-season-click-effect="${item.season}"]`);
      await expect(effect).toBeAttached();
      expect(await page.locator(item.selector).count()).toBeGreaterThanOrEqual(item.minCount);
      await expectCleanPage(page, watch);
      await context.close();
    }
  });

  test("clicking the winter snowman launches one snowball through three random hops and relocates it", async ({
    browser,
  }) => {
    const context = await browser.newContext({
      baseURL: "http://127.0.0.1:4174",
      viewport: { width: 1280, height: 900 },
      timezoneId: "Asia/Tehran",
      locale: "en-US",
      colorScheme: "light",
      reducedMotion: "no-preference",
    });
    const page = await context.newPage();
    const watch = watchPage(page);
    await page.clock.install({ time: new Date("2026-01-15T08:30:00Z") });
    await page.clock.pauseAt(new Date("2026-01-15T08:30:00Z"));
    await page.goto("/", { waitUntil: "networkidle" });
    await page.clock.runFor(72 * 600);
    await page.waitForTimeout(1000);
    const snowman = page.locator("[data-ambient-snowman]");
    await expect(snowman).toBeVisible();
    const before = await snowman.boundingBox();
    expect(before).not.toBeNull();

    await snowman.click();
    const projectile = page.locator("[data-ambient-projectile]");
    await expect(projectile).toHaveCount(1);
    await expect(page.locator('[data-projectile-kind="snowball"]')).toHaveCount(1);
    await expect(projectile).toHaveAttribute("data-projectile-legs", "3");
    const projectileStyle = await projectile.getAttribute("style");
    expect(projectileStyle).toContain("--p1-x");
    expect(projectileStyle).toContain("--p2-x");
    expect(projectileStyle).toContain("--p3-x");
    expect(
      await projectile.evaluate((element) => getComputedStyle(element).animationDuration),
    ).toBe("4.35s");
    await page.clock.runFor(960);
    await expect(page.locator('[data-ambient-impact="winter"]')).toHaveCount(1);
    await page.clock.runFor(1380);
    await expect(page.locator('[data-ambient-impact="winter"]')).toHaveCount(0);
    await page.clock.runFor(120);
    await expect(page.locator('[data-ambient-impact="winter"]')).toHaveCount(1);
    await page.clock.runFor(1380);
    await expect(page.locator('[data-ambient-impact="winter"]')).toHaveCount(0);
    await page.clock.runFor(100);
    await expect(page.locator('[data-ambient-impact="winter"]')).toHaveCount(1);
    await page.clock.runFor(600);
    await page.waitForTimeout(850);
    await expect(projectile).toHaveCount(0);
    await expect(snowman).toHaveAttribute("data-vignette-index", "1");
    const after = await snowman.boundingBox();
    expect(after).not.toBeNull();
    expect(Math.abs((after?.x ?? 0) - (before?.x ?? 0))).toBeGreaterThan(100);

    await page.getByRole("heading", { level: 1 }).click();
    await expect(page.locator('[data-season-click-effect="winter"]')).toBeAttached();
    expect(await page.locator(".ambient-burst-snow").count()).toBe(6);
    await expectCleanPage(page, watch);
    await context.close();
  });

  test("clicking a flying projectile sends it back to hit the vignette and relocate it", async ({
    browser,
  }) => {
    const context = await browser.newContext({
      baseURL: "http://127.0.0.1:4174",
      viewport: { width: 1280, height: 900 },
      timezoneId: "Asia/Tehran",
      locale: "en-US",
      colorScheme: "light",
      reducedMotion: "no-preference",
    });
    const page = await context.newPage();
    const watch = watchPage(page);
    await page.clock.install({ time: new Date("2026-01-15T08:30:00Z") });
    await page.goto("/", { waitUntil: "networkidle" });
    await page.clock.runFor(72 * 600);
    await page.waitForTimeout(1000);
    const snowman = page.locator("[data-ambient-snowman]");
    await expect(snowman).toBeVisible();
    const before = await snowman.boundingBox();
    expect(before).not.toBeNull();

    await snowman.click();
    const projectile = page.locator("[data-ambient-projectile]");
    await expect(projectile).toHaveCount(1);
    expect(await projectile.evaluate((element) => getComputedStyle(element).pointerEvents)).toBe(
      "auto",
    );
    expect(await projectile.getAttribute("data-projectile-returning")).toBeNull();
    await projectile.click({ force: true });
    await expect(page.locator('[data-projectile-returning="true"]')).toHaveCount(1);

    await page.clock.runFor(980);
    await expect(page.locator("[data-ambient-projectile]")).toHaveCount(0);
    await expect(snowman).toHaveAttribute("data-vignette-hit", "true");
    await expect(page.locator('[data-ambient-impact="winter"]')).toHaveCount(1);
    await page.clock.runFor(600);
    await expect(snowman).toHaveAttribute("data-vignette-index", "1");
    await page.waitForTimeout(850);
    const after = await snowman.boundingBox();
    expect(after).not.toBeNull();
    expect(Math.abs((after?.x ?? 0) - (before?.x ?? 0))).toBeGreaterThan(100);
    await expectCleanPage(page, watch);
    await context.close();
  });

  test("language switcher preserves translated pages, applies Persian RTL, and returns to English", async ({
    page,
  }) => {
    const watch = watchPage(page);
    await gotoPrepared(page, "/about/");
    await page.getByRole("button", { name: /Choose language/ }).click();
    await page.getByRole("menuitem", { name: /فارسی/ }).click();
    await expect(page).toHaveURL(/\/fa\/about\/$/);
    await expect(page.locator("html")).toHaveAttribute("lang", "fa");
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await expect(page.getByRole("heading", { level: 1, name: "درباره من" })).toBeVisible();
    await expect(page.getByRole("banner").locator('[data-brand-name="true"]')).toHaveText(
      "زهرا اسکندری",
    );
    const fontFamily = await page
      .getByRole("heading", { level: 1 })
      .evaluate((element) => getComputedStyle(element).fontFamily);
    expect(fontFamily).toContain("Vazirmatn");

    const reloaded = await page.reload({ waitUntil: "networkidle" });
    expect(reloaded?.status()).toBe(200);
    await expect(page.getByRole("heading", { level: 1, name: "درباره من" })).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");

    await page.getByRole("button", { name: /انتخاب زبان/ }).click();
    await page.getByRole("menuitem", { name: /English/ }).click();
    await expect(page).toHaveURL(/\/about\/$/);
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.locator("html")).toHaveAttribute("dir", "ltr");
    await expect(page.getByRole("heading", { level: 1, name: "About" })).toBeVisible();

    await gotoPrepared(page, "/fa/projects/");
    await expect(page.getByRole("heading", { level: 1, name: "پروژه‌ها" })).toBeVisible();
    await page.getByRole("button", { name: /انتخاب زبان/ }).click();
    await page.getByRole("menuitem", { name: /English/ }).click();
    await expect(page).toHaveURL(/\/projects\/$/);
    await expect(page.getByRole("heading", { level: 1, name: "Projects" })).toBeVisible();
    await expectCleanPage(page, watch);
  });

  test("mobile navigation is accessible, locks scroll, closes on Escape/navigation, and stays responsive", async ({
    page,
  }) => {
    test.setTimeout(150_000);
    const watch = watchPage(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await gotoPrepared(page, "/");

    const openButton = page.getByRole("button", { name: "Open navigation menu" });
    await expect(openButton).toBeVisible();
    const box = await openButton.boundingBox();
    expect(box?.width ?? 0).toBeGreaterThanOrEqual(40);
    expect(box?.height ?? 0).toBeGreaterThanOrEqual(40);
    await expect(
      page.getByRole("banner").getByRole("navigation", { name: "Primary navigation" }),
    ).toBeHidden();

    await openButton.click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole("heading", { name: "Navigation" })).toBeVisible();
    await expect(dialog.getByRole("link", { name: "Home" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    await expect(dialog.getByRole("link", { name: "About" })).toBeVisible();
    await expect(dialog.getByRole("link", { name: "Projects" })).toBeVisible();
    await expect(dialog.getByRole("link", { name: "Experience" })).toHaveAttribute(
      "href",
      "/experience/",
    );
    await expect(dialog.getByRole("link", { name: "Education" })).toBeVisible();
    await expect(dialog.getByRole("link", { name: "Technical skills" })).toBeVisible();
    await expect(dialog.getByRole("link", { name: "Contact" })).toBeVisible();
    await expect(
      dialog.getByRole("button", { name: /Switch to (dark|light) theme/ }),
    ).toBeVisible();
    await expect(dialog.getByRole("group", { name: "Choose language" })).toBeVisible();
    await expect(dialog.getByRole("link", { name: "Resume" })).toBeVisible();
    expect(
      await page.evaluate(() => document.activeElement?.closest('[role="dialog"]') !== null),
    ).toBe(true);
    expect(
      await page.evaluate(
        () =>
          document.body.hasAttribute("data-scroll-locked") ||
          getComputedStyle(document.body).overflow === "hidden",
      ),
    ).toBe(true);

    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    expect(
      await page.evaluate(
        () =>
          document.body.hasAttribute("data-scroll-locked") ||
          getComputedStyle(document.body).overflow === "hidden",
      ),
    ).toBe(false);

    await openButton.click();
    await dialog.getByRole("link", { name: "Projects" }).click();
    await expect(page).toHaveURL(/\/projects\/$/);
    await expect(page.getByRole("heading", { level: 1, name: "Projects" })).toBeVisible();
    await expect(dialog).toBeHidden();
    await expectNoHorizontalOverflow(page, "mobile projects 390");

    const widths = [320, 375, 390, 768, 1024, 1280, 1440, 1920];
    for (const width of widths) {
      await page.setViewportSize({ width, height: 900 });
      await gotoPrepared(page, "/");
      await expectNoHorizontalOverflow(page, `home at ${width}px`);
    }
    for (const width of [320, 390, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      for (const path of ["/about/", "/resume/", "/fa/"]) {
        await gotoPrepared(page, path);
        await expectNoHorizontalOverflow(page, `${path} at ${width}px`);
      }
    }
    await expectCleanPage(page, watch);
  });

  test("disabled features are excluded from routes, navigation, sitemap, RSS, and search", async ({
    page,
  }) => {
    const watch = watchPage(page);
    await gotoPrepared(page, "/");
    await expect(page.getByRole("link", { name: "Journal" })).toHaveCount(0);
    await expect(page.getByRole("link", { name: "Bookshelf" })).toHaveCount(0);
    await expect(page.getByRole("link", { name: "Beyond Code" })).toHaveCount(0);
    await expect(page.getByRole("link", { name: "RSS feed" })).toHaveCount(0);
    await expect(page.locator('[data-search-trigger="true"]')).toHaveCount(0);

    const sitemapResponse = await page.request.get("/sitemap.xml");
    expect(sitemapResponse.status()).toBe(200);
    const sitemap = await sitemapResponse.text();
    const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
    expect(locs).toHaveLength(20);
    for (const disabled of ["/journal/", "/bookshelf/", "/beyond-code/"]) {
      expect(sitemap).not.toContain(`${SITE_URL}${disabled}`);
    }
    expect(sitemap).toContain(`${SITE_URL}/about/`);
    expect(sitemap).toContain('hreflang="fa" href="https://example.com/fa/about/"');

    const robotsResponse = await page.request.get("/robots.txt");
    expect(robotsResponse.status()).toBe(200);
    const robots = await robotsResponse.text();
    expect(robots).toContain(`Sitemap: ${SITE_URL}/sitemap.xml`);

    for (const missing of [
      "/rss.xml",
      "/fa/rss.xml",
      "/search-index.en.json",
      "/search-index.fa.json",
    ]) {
      const response = await page.request.get(missing);
      expect(response.status(), missing).toBe(404);
    }

    for (const disabledPath of ["/journal/", "/bookshelf/", "/beyond-code/"]) {
      const response = await gotoPrepared(page, disabledPath);
      expect(response?.status(), disabledPath).toBe(404);
      await expect(
        page.getByRole("heading", { level: 1, name: "This page has wandered off." }),
      ).toBeVisible();
      await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
        "content",
        "noindex, nofollow",
      );

      const faResponse = await gotoPrepared(page, `/fa${disabledPath}`);
      void faResponse;
      await expect(page).toHaveURL(/\/fa\/404\/$/);
      await expect(
        page.getByRole("heading", { level: 1, name: "این صفحه راهش را گم کرده است." }),
      ).toBeVisible();
      await expect(page.locator("html")).toHaveAttribute("lang", "fa");
      await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
      await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
        "content",
        "noindex, nofollow",
      );
    }
    await page.getByRole("link", { name: "بازگشت به صفحه اصلی" }).click();
    await expect(page).toHaveURL(/\/fa\/$/);
    await expect(page.getByRole("heading", { level: 1, name: "زهرا اسکندری" })).toBeVisible();
    await expectCleanPage(page, watch, { allow404Console: true });
  });

  test("resume prints cleanly and never shows a fabricated PDF download", async ({ page }) => {
    const watch = watchPage(page);
    await gotoPrepared(page, "/resume/");
    await expect(page.getByRole("heading", { level: 1, name: "Zahra Eskandari" })).toBeVisible();
    await expect(page.locator("a[download]")).toHaveCount(0);
    await expect(page.getByText(/A separate PDF résumé has not been published yet/)).toBeVisible();
    await page.evaluate(() => {
      (window as unknown as { __printCount: number }).__printCount = 0;
      window.print = () => {
        (window as unknown as { __printCount: number }).__printCount += 1;
      };
    });
    await page.getByRole("button", { name: "Print / Save as PDF" }).click();
    expect(
      await page.evaluate(() => (window as unknown as { __printCount: number }).__printCount),
    ).toBe(1);

    await page.emulateMedia({ media: "print" });
    await expect(page.locator('header[data-site-header="true"]')).toBeHidden();
    await expect(page.locator("footer")).toBeHidden();
    await expect(page.locator("[data-resume-paper]")).toBeVisible();
    const printBackground = await page
      .locator("[data-resume-paper]")
      .evaluate((element) => getComputedStyle(element).backgroundColor);
    expect(printBackground).toBe("rgb(255, 255, 255)");
    await page.emulateMedia({ media: "screen" });
    await expect(page.locator('header[data-site-header="true"]')).toBeVisible();
    await expectCleanPage(page, watch);
  });

  test("keyboard users get a skip link, visible focus, and Escape-closable menus", async ({
    page,
  }) => {
    await gotoPrepared(page, "/");
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.keyboard.press("Tab");
    const skipLink = page.getByRole("link", { name: "Skip to main content" });
    await expect(skipLink).toBeFocused();
    await expect(skipLink).toBeVisible();
    await page.keyboard.press("Enter");
    await expect(page.locator("#main-content")).toBeFocused();

    await page.keyboard.press("Tab");
    const focusStyle = await page.evaluate(() => {
      const element = document.activeElement;
      if (!element || element.id === "main-content") return null;
      const styles = getComputedStyle(element);
      return {
        tag: element.tagName,
        outlineStyle: styles.outlineStyle,
        outlineWidth: styles.outlineWidth,
        outlineColor: styles.outlineColor,
      };
    });
    expect(focusStyle).not.toBeNull();
    expect(focusStyle?.outlineStyle).not.toBe("none");
    expect(focusStyle?.outlineWidth).not.toBe("0px");

    const languageButton = page.getByRole("button", { name: /Choose language/ });
    await languageButton.focus();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("menuitem", { name: /English/ })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("menuitem", { name: /English/ })).toHaveCount(0);
    await expect(languageButton).toBeFocused();
  });

  test("every published page has healthy assets, a single H1, safe links, and no reference claims", async ({
    page,
  }) => {
    test.setTimeout(180_000);
    const watch = watchPage(page);
    const sitemapResponse = await page.request.get("/sitemap.xml");
    const sitemap = await sitemapResponse.text();
    const paths = [
      ...new Set(
        [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(
          (match) => new URL(match[1] ?? "").pathname,
        ),
      ),
    ];
    expect(paths.length).toBe(20);

    const internalLinks = new Set<string>();
    for (const path of paths) {
      await gotoPrepared(page, path, { expectStatus: 200 });
      expect(new URL(page.url()).pathname, path).toBe(path);
      await assertUniqueH1(page, path);
      await scrollThroughPage(page);
      await expectImagesLoaded(page);
      await expectNoHorizontalOverflow(page, path);
      const content = await page.content();
      expect(content, `mockup/reference text on ${path}`).not.toMatch(
        /Nazanin|\bNZE\b|TaskFlow|Pixora|DevTracker|Amirkabir|Tehran Polytechnic/,
      );
      const anchors = await page.locator("a[href]").evaluateAll((elements) =>
        elements.map((element) => ({
          href: (element as HTMLAnchorElement).href,
          target: element.getAttribute("target"),
          rel: element.getAttribute("rel") ?? "",
          download: element.hasAttribute("download"),
        })),
      );
      for (const anchor of anchors) {
        if (anchor.target === "_blank") {
          expect(anchor.rel, `unsafe external link on ${path}: ${anchor.href}`).toContain(
            "noopener",
          );
          expect(anchor.rel, `unsafe external link on ${path}: ${anchor.href}`).toContain(
            "noreferrer",
          );
        }
        if (anchor.href.startsWith("http://127.0.0.1:4174")) {
          const url = new URL(anchor.href);
          if (!anchor.download) internalLinks.add(url.pathname + url.search);
        }
      }
    }

    const broken: string[] = [];
    for (const link of internalLinks) {
      const response = await page.request.get(link);
      if (response.status() !== 200) broken.push(`${link} -> ${response.status()}`);
    }
    expect(broken, "broken internal links").toEqual([]);
    await expectCleanPage(page, watch);
  });

  test("WCAG 2.2 AA automated scan passes on key production pages in both themes and languages", async ({
    browser,
  }) => {
    test.setTimeout(180_000);
    const targets = [
      { path: "/", label: "home light", scheme: "light" as const },
      { path: "/", label: "home dark", scheme: "dark" as const },
      { path: "/fa/", label: "home Persian dark", scheme: "dark" as const },
      { path: "/about/", label: "about", scheme: "light" as const },
      { path: "/projects/", label: "projects empty", scheme: "light" as const },
      { path: "/resume/", label: "resume", scheme: "light" as const },
      { path: "/contact/", label: "contact empty", scheme: "dark" as const },
      { path: "/fa/privacy/", label: "privacy Persian", scheme: "light" as const },
      { path: "/does-not-exist/", label: "404", scheme: "light" as const, status: 404 },
    ];
    for (const target of targets) {
      const context = await browser.newContext({
        viewport: { width: 1440, height: 1000 },
        colorScheme: target.scheme,
        reducedMotion: "reduce",
      });
      const page = await context.newPage();
      const response = await page.goto(target.path, { waitUntil: "networkidle" });
      expect(response?.status(), target.label).toBe(target.status ?? 200);
      await page.evaluate(async () => {
        if (document.fonts?.ready) await document.fonts.ready;
      });
      await scrollThroughPage(page);
      await checkAxe(page, target.label);
      await context.close();
    }
  });

  test("reduced-motion mode keeps hero and scroll-revealed content visible", async ({
    browser,
  }) => {
    const context = await browser.newContext({
      viewport: { width: 1440, height: 1000 },
      reducedMotion: "reduce",
    });
    const page = await context.newPage();
    const watch = watchPage(page);
    await page.goto("/", { waitUntil: "networkidle" });
    await expect(page.getByRole("heading", { level: 1, name: "Zahra Eskandari" })).toBeVisible();
    const heroAnimation = await page
      .locator(".hero-rise")
      .first()
      .evaluate((element) => getComputedStyle(element).animationName);
    expect(heroAnimation).toBe("none");
    const belowFoldOpacity = await page
      .getByRole("heading", { name: "The first case studies are taking shape." })
      .evaluate((element) => getComputedStyle(element).opacity);
    expect(belowFoldOpacity).toBe("1");
    const ambientToggle = page.getByRole("switch", { name: "Background animation" });
    await expect(ambientToggle).toBeDisabled();
    await expect(ambientToggle).toHaveAttribute("aria-checked", "false");
    await expect(page.locator("[data-ambient-layer]")).toHaveCount(0);
    await expectCleanPage(page, watch);
    await context.close();
  });
});
