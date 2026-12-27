import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, type Response } from "@playwright/test";

export interface PageWatch {
  errors: string[];
  failedRequests: string[];
  externalRequests: string[];
  requests: string[];
}

export const watchPage = (page: Page): PageWatch => {
  const watch: PageWatch = {
    errors: [],
    failedRequests: [],
    externalRequests: [],
    requests: [],
  };
  page.on("pageerror", (error) => watch.errors.push(`pageerror: ${error.message}`));
  page.on("console", (message) => {
    if (message.type() === "error") watch.errors.push(`console: ${message.text()}`);
  });
  page.on("requestfailed", (request) => {
    watch.failedRequests.push(`${request.url()} — ${request.failure()?.errorText ?? "failed"}`);
  });
  page.on("request", (request) => {
    const url = request.url();
    watch.requests.push(url);
    if (/^https?:/i.test(url) && !url.startsWith("http://127.0.0.1:")) {
      watch.externalRequests.push(url);
    }
  });
  return watch;
};

export const expectCleanPage = async (
  page: Page,
  watch: PageWatch,
  options: { allow404Console?: boolean } = {},
): Promise<void> => {
  await page.evaluate(async () => {
    if (document.fonts?.ready) await document.fonts.ready;
  });
  const errors = options.allow404Console
    ? watch.errors.filter(
        (entry) =>
          !/Failed to load resource: the server responded with a status of 404/.test(entry),
      )
    : watch.errors;
  expect(errors, "page errors / console errors").toEqual([]);
  // Navigating away or reloading can abort in-flight lazy assets; only real failures matter.
  const realFailures = watch.failedRequests.filter((entry) => !entry.includes("net::ERR_ABORTED"));
  expect(realFailures, "failed network requests").toEqual([]);
  if (watch.externalRequests.length > 0) {
    expect(watch.externalRequests, "unexpected third-party requests").toEqual([]);
  }
};

export const gotoPrepared = async (
  page: Page,
  path: string,
  options: { reduceMotion?: boolean; expectStatus?: number } = {},
): Promise<Response | null> => {
  if (options.reduceMotion !== false) {
    await page.emulateMedia({ reducedMotion: "reduce" });
  }
  const response = await page.goto(path, { waitUntil: "networkidle" });
  if (options.expectStatus !== undefined) {
    expect(response?.status()).toBe(options.expectStatus);
  }
  await page.evaluate(async () => {
    if (document.fonts?.ready) await document.fonts.ready;
  });
  return response;
};

export const scrollThroughPage = async (page: Page): Promise<void> => {
  await page.evaluate(async () => {
    const step = Math.max(320, Math.floor(window.innerHeight * 0.8));
    const height = document.documentElement.scrollHeight;
    for (let y = 0; y <= height; y += step) {
      window.scrollTo(0, y);
      await new Promise((resolve) => window.setTimeout(resolve, 40));
    }
    window.scrollTo(0, 0);
  });
  await page.waitForFunction(() => Array.from(document.images).every((image) => image.complete));
};

export const expectImagesLoaded = async (page: Page): Promise<void> => {
  const broken = await page.evaluate(() =>
    Array.from(document.images)
      .filter((image) => !image.complete || image.naturalWidth === 0)
      .map((image) => image.currentSrc || image.src),
  );
  expect(broken, "broken images").toEqual([]);
};

export const expectNoHorizontalOverflow = async (page: Page, label: string): Promise<void> => {
  const metrics = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
    bodyScrollWidth: document.body.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  const message = `${label}: horizontal overflow ${JSON.stringify(metrics)}`;
  expect(metrics.scrollWidth, message).toBeLessThanOrEqual(metrics.clientWidth + 1);
  expect(metrics.bodyScrollWidth, message).toBeLessThanOrEqual(metrics.clientWidth + 1);
};

export const checkAxe = async (page: Page, label: string): Promise<void> => {
  await page.evaluate(async () => {
    if (document.fonts?.ready) await document.fonts.ready;
  });
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  const details = results.violations
    .map((violation) => {
      const nodes = violation.nodes
        .slice(0, 6)
        .map(
          (node) =>
            `    - ${node.target.join(" ")} :: ${node.failureSummary?.replace(/\s+/g, " ").slice(0, 260)}`,
        )
        .join("\n");
      return `  [${violation.impact ?? "unknown"}] ${violation.id}: ${violation.help}\n${nodes}`;
    })
    .join("\n");
  expect(results.violations, `Accessibility violations on ${label}:\n${details}`).toEqual([]);
};

export const assertUniqueH1 = async (page: Page, label: string): Promise<void> => {
  const count = await page.locator("h1:visible").count();
  expect(count, `Expected exactly one visible h1 on ${label}`).toBe(1);
};
