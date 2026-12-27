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

test.describe("isolated fixture build — full content, portrait, journal, bookshelf, search", () => {
  test("home page shows fixture banner, non-personal portrait, featured work, bento sections, and configured links", async ({
    page,
  }) => {
    const watch = watchPage(page);
    await gotoPrepared(page, "/", { expectStatus: 200 });
    await expect(page.locator('[data-fixture-banner="true"]')).toBeVisible();
    await expect(page.locator('[data-fixture-banner="true"]')).toContainText(
      "Not production content",
    );
    await expect(page.getByRole("heading", { level: 1, name: "Zahra Eskandari" })).toBeVisible();
    await expect(page.getByText("Software Engineer", { exact: true }).first()).toBeVisible();
    await expect(page.getByText("Building with curiosity.")).toBeVisible();
    await expect(page.getByText("Open to conversations").first()).toBeVisible();

    const portrait = page.locator("[data-portrait-image]");
    await expect(portrait).toBeVisible();
    await expect(portrait).toHaveAttribute("alt", /Fixture test artwork/);
    await expect(portrait).toHaveAttribute("src", "/__fixtures__/test-portrait.svg");
    await expect(page.locator('[data-brand-name="true"] img')).toHaveCount(0);
    await scrollThroughPage(page);
    expect(
      await portrait.evaluate((image) => (image as HTMLImageElement).naturalWidth),
    ).toBeGreaterThan(0);

    const socialIds = await page
      .locator("[data-social]")
      .evaluateAll((elements) =>
        Array.from(new Set(elements.map((element) => element.getAttribute("data-social")))).sort(),
      );
    expect(socialIds).toEqual(["email", "github", "linkedin"]);
    await expect(page.locator('[data-social="github"]').first()).toHaveAttribute(
      "target",
      "_blank",
    );
    await expect(page.locator('[data-social="github"]').first()).toHaveAttribute(
      "rel",
      "noopener noreferrer",
    );
    await expect(page.locator('[data-social="email"]').first()).toHaveAttribute(
      "href",
      "mailto:fixture@example.com",
    );

    const resumeLink = page.getByRole("link", { name: "Download résumé" });
    await expect(resumeLink).toHaveAttribute("href", "/documents/fixture-resume.pdf");
    await expect(resumeLink).toHaveAttribute("download", "");
    const pdf = await page.request.get("/documents/fixture-resume.pdf");
    expect(pdf.status()).toBe(200);
    expect(pdf.headers()["content-type"]).toContain("pdf");
    expect((await pdf.body()).subarray(0, 5).toString()).toBe("%PDF-");

    await expect(page.locator("[data-project-card]")).toHaveCount(3);
    await expect(page.locator('[data-project-card="focus-board"]')).toContainText("Focus Board");
    await expect(page.locator('[data-home-section="skills"]')).toBeVisible();
    await expect(page.locator('[data-home-section="career"]')).toBeVisible();
    await expect(page.locator('[data-home-section="education"]')).toBeVisible();
    await expect(page.locator("[data-article-card]")).toHaveCount(3);
    await expect(page.getByRole("heading", { name: "Curiosity outside the editor" })).toBeVisible();

    const rssLink = page.locator('[data-footer-rss="true"]');
    await expect(rssLink).toHaveAttribute("href", "/rss.xml");
    const rss = await page.request.get("/rss.xml");
    expect(rss.status()).toBe(200);
    expect(await rss.text()).toContain("Understanding Software Testing");

    await expectImagesLoaded(page);
    await expectNoHorizontalOverflow(page, "fixture home desktop");
    await expectCleanPage(page, watch);
  });

  test("project gallery filters by search, category, technology, featured state, and URL parameters", async ({
    page,
  }) => {
    await gotoPrepared(page, "/projects/");
    await expect(page.locator("[data-project-card]")).toHaveCount(3);

    const search = page.getByLabel("Search projects");
    await search.fill("Playwright");
    await expect(page.locator("[data-project-card]")).toHaveCount(1);
    await expect(page.locator('[data-project-card="quality-checklist"]')).toBeVisible();
    await expect(page).toHaveURL(/q=Playwright/);
    await page.reload({ waitUntil: "networkidle" });
    await expect(page.locator("[data-project-card]")).toHaveCount(1);
    await expect(search).toHaveValue("Playwright");
    await page.getByRole("button", { name: "Clear filters" }).first().click();
    await expect(page.locator("[data-project-card]")).toHaveCount(3);

    await page.getByRole("combobox", { name: "Category" }).click();
    await page.getByRole("option", { name: "Learning" }).click();
    await expect(page.locator("[data-project-card]")).toHaveCount(1);
    await expect(page.locator('[data-project-card="campus-notes"]')).toBeVisible();
    await expect(page).toHaveURL(/category=learning/);
    await page.getByRole("button", { name: "Clear filters" }).first().click();

    await page.getByRole("combobox", { name: "Technology" }).click();
    await page.getByRole("option", { name: "TypeScript" }).click();
    await expect(page.locator("[data-project-card]")).toHaveCount(2);
    await expect(page.locator('[data-project-card="campus-notes"]')).toHaveCount(0);
    await page.getByRole("button", { name: "Clear filters" }).first().click();

    const featuredToggle = page.getByRole("button", { name: "Featured only" });
    await featuredToggle.click();
    await expect(featuredToggle).toHaveAttribute("aria-pressed", "true");
    await expect(page).toHaveURL(/featured=1/);
    await expect(page.locator("[data-project-card]")).toHaveCount(3);
    await page.getByRole("button", { name: "Clear filters" }).first().click();
    await expect(page.locator("[data-project-card]")).toHaveCount(3);

    await gotoPrepared(page, "/projects/?q=zzzz");
    await expect(
      page.getByRole("heading", { name: "No projects match these filters" }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Clear filters" }).last().click();
    await expect(page.locator("[data-project-card]")).toHaveCount(3);
  });

  test("project detail renders MDX, a working Mermaid diagram, copied code, figures, and related projects", async ({
    page,
  }) => {
    test.setTimeout(90_000);
    const watch = watchPage(page);
    await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
    await gotoPrepared(page, "/projects/focus-board/", { expectStatus: 200 });
    await expect(page.getByRole("heading", { level: 1, name: "Focus Board" })).toBeVisible();
    await assertUniqueH1(page, "focus-board detail");
    await expect(page.getByRole("link", { name: "Repository" }).first()).toHaveAttribute(
      "target",
      "_blank",
    );
    await expect(page.getByRole("link", { name: "Live demo" }).first()).toHaveAttribute(
      "href",
      "https://example.com/fixtures/focus-board-demo",
    );

    await expect(page.locator('[data-mermaid="ready"]')).toBeVisible({ timeout: 20_000 });
    const diagram = page.locator(".mermaid-frame");
    await expect(diagram).toContainText("React UI");
    await expect(diagram).toContainText("Board state");
    await expect(diagram).toContainText("Local storage");
    await expect(diagram).toContainText("Accessibility checks");
    const frameBox = await diagram.boundingBox();
    const svgBox = await diagram.locator("svg").boundingBox();
    expect(frameBox?.width ?? 0).toBeGreaterThan(200);
    expect(svgBox?.width ?? 0).toBeGreaterThan(200);
    expect(svgBox?.height ?? 0).toBeGreaterThan(100);
    await expect(diagram.locator("svg")).toHaveAttribute("viewBox", /^4 4 /);

    await expect(page.locator('[data-variant="tip"]')).toContainText("Design note");
    const figureImage = page.locator(
      'img[src="/content-assets/projects/en/focus-board/assets/dashboard.svg"]',
    );
    await expect(figureImage).toBeVisible();
    await expect(
      page.getByText("Fixture screen: the weekly board keeps three priorities in view."),
    ).toBeVisible();

    const copyButton = page.getByRole("button", { name: "Copy code" }).first();
    await copyButton.click();
    await expect(page.getByRole("button", { name: "Copied" }).first()).toBeVisible();
    const clipboard = await page.evaluate(() => navigator.clipboard.readText());
    expect(clipboard).toContain("pickDailyFocus");

    await scrollThroughPage(page);
    await expectImagesLoaded(page);
    await expect(page.locator("[data-project-card]")).toHaveCount(2);
    await expectNoHorizontalOverflow(page, "fixture project detail");
    await expectCleanPage(page, watch);
  });

  test("journal supports pagination, search, filters, categories, and tags", async ({ page }) => {
    const watch = watchPage(page);
    await gotoPrepared(page, "/journal/", { expectStatus: 200 });
    await expect(page.locator("[data-article-card]")).toHaveCount(2);
    const pagination = page.getByRole("navigation", { name: "Journal pagination" });

    await pagination.getByRole("link", { name: "Next page" }).click();
    await expect(page).toHaveURL(/page=2/);
    await expect(page.locator("[data-article-card]")).toHaveCount(1);
    await expect(page.locator('[data-article-card="learning-notes"]')).toBeVisible();
    await expect(page.getByRole("link", { name: "Page 2 of 2" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    await page.getByRole("link", { name: "Previous page" }).click();
    await expect(page.locator("[data-article-card]")).toHaveCount(2);

    await page.getByPlaceholder("Search articles…").fill("testing");
    await expect(page.locator("[data-article-card]")).toHaveCount(1);
    await expect(
      page.locator('[data-article-card="understanding-software-testing"]'),
    ).toBeVisible();
    await expect(page).toHaveURL(/q=testing/);
    await page.getByRole("button", { name: "Clear filters" }).first().click();
    await expect(page.locator("[data-article-card]")).toHaveCount(2);

    await page.getByRole("combobox", { name: "Category" }).click();
    await page.getByRole("option", { name: "Software engineering" }).click();
    await expect(page.locator("[data-article-card]")).toHaveCount(1);
    await expect(page.locator('[data-article-card="structuring-react-projects"]')).toBeVisible();

    await gotoPrepared(page, "/journal/categories/software-testing/");
    await expect(
      page.getByRole("heading", { level: 1, name: "Category: Software testing" }),
    ).toBeVisible();
    await expect(page.locator("[data-article-card]")).toHaveCount(1);
    await expectCleanPage(page, watch);
  });

  test("article page delivers TOC, anchors, syntax highlighting, copy, share links, related content, and RSS exclusion", async ({
    page,
  }) => {
    test.setTimeout(120_000);
    const watch = watchPage(page);
    await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
    await gotoPrepared(page, "/journal/understanding-software-testing/", { expectStatus: 200 });
    await expect(
      page.getByRole("heading", { level: 1, name: "Understanding Software Testing" }),
    ).toBeVisible();
    await assertUniqueH1(page, "article");
    await expect(page.locator('meta[property="og:type"]')).toHaveAttribute("content", "article");
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      "href",
      `${SITE_URL}/journal/understanding-software-testing/`,
    );
    // SVG covers are not social-crawler friendly, so the raster section card is used.
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
      "content",
      `${SITE_URL}/images/og/journal-en.jpg`,
    );
    await expect(page.locator('meta[property="og:image:type"]')).toHaveAttribute(
      "content",
      "image/jpeg",
    );
    const jsonLd = await page.locator('script[type="application/ld+json"]').textContent();
    expect(jsonLd).toContain("BlogPosting");
    expect(jsonLd).toContain("Understanding Software Testing");

    // Cover + in-body markdown image resolve through content asset URLs.
    await expect(
      page.locator(
        'img[src="/content-assets/journal/en/understanding-software-testing/assets/cover.svg"]',
      ),
    ).toBeVisible();
    await expect(
      page.locator(
        'img[src="/content-assets/journal/en/understanding-software-testing/assets/diagram.svg"]',
      ),
    ).toBeVisible();

    const toc = page.getByRole("navigation", { name: "In this article" });
    await expect(toc).toBeVisible();
    await toc.getByRole("link", { name: "A practical testing pyramid" }).click();
    await expect(page).toHaveURL(/#a-practical-testing-pyramid$/);
    await expect(page.locator("#a-practical-testing-pyramid")).toBeVisible();
    const headingAnchor = page.locator(".heading-anchor").first();
    await expect(headingAnchor).toHaveAttribute("aria-label", "Link to this section");

    await expect(page.locator('[data-variant="tip"]')).toContainText("Start with a question");
    await expect(page.locator('[data-variant="warning"]')).toContainText(
      "Watch for false confidence",
    );
    await expect(page.getByText("— A useful reminder from the fixture")).toBeVisible();
    const details = page.locator("details.mdx-details");
    await details.locator("summary").click();
    await expect(details).toHaveAttribute("open", "");
    await expect(page.getByRole("region", { name: "References" })).toBeVisible();

    // Shiki spans are present and copy buttons copy real code.
    const highlightedSpans = page.locator("[data-rehype-pretty-code-figure] pre code span");
    expect(await highlightedSpans.count()).toBeGreaterThan(5);
    const firstCopy = page.getByRole("button", { name: "Copy code" }).first();
    await scrollThroughPage(page);
    await firstCopy.scrollIntoViewIfNeeded();
    await firstCopy.click();
    await expect(page.getByRole("button", { name: "Copied" }).first()).toBeVisible();
    const copiedCode = await page.evaluate(() => navigator.clipboard.readText());
    expect(copiedCode).toContain("calculateReadingTime");

    const tabs = page.locator("[data-code-tabs]");
    await tabs.getByRole("tab", { name: "Smoke test" }).click();
    await expect(tabs.getByRole("tab", { name: "Smoke test" })).toHaveAttribute(
      "data-state",
      "active",
    );
    await expect(tabs.getByText(/page\.goto/)).toBeVisible();

    // Share tools use the canonical URL and safe external links.
    const articleUrl = `${SITE_URL}/journal/understanding-software-testing/`;
    const share = page.locator("[data-share-tools]");
    await share.getByRole("button", { name: "Copy link" }).click();
    await expect(share.getByRole("button", { name: "Link copied" })).toBeVisible();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(articleUrl);
    const encoded = encodeURIComponent(articleUrl);
    const xShare = share.getByRole("link", { name: /Share this article: X/ });
    await expect(xShare).toHaveAttribute(
      "href",
      new RegExp(`twitter\\.com/intent/tweet\\?url=${encoded}`),
    );
    await expect(xShare).toHaveAttribute("rel", "noopener noreferrer");
    const linkedinShare = share.getByRole("link", { name: /Share this article: LinkedIn/ });
    await expect(linkedinShare).toHaveAttribute(
      "href",
      `https://www.linkedin.com/sharing/share-offsite/?url=${encoded}`,
    );

    const related = page.getByRole("heading", { name: "Related reading" });
    await related.scrollIntoViewIfNeeded();
    await expect(page.locator("[data-article-card]")).toHaveCount(2);

    const articleNav = page.getByRole("navigation", { name: "Article navigation" });
    await expect(
      articleNav.getByRole("link", { name: /Structuring React Projects/ }),
    ).toBeVisible();
    await articleNav.getByRole("link", { name: /Structuring React Projects/ }).click();
    await expect(page).toHaveURL(/\/journal\/structuring-react-projects\/$/);
    await expect(
      page.getByRole("heading", { level: 1, name: "Structuring React Projects" }),
    ).toBeVisible();

    // RSS + sitemap include published posts and exclude drafts/scheduled content.
    const rss = await (await page.request.get("/rss.xml")).text();
    expect(rss).toContain("Understanding Software Testing");
    expect(rss).not.toContain("Draft Article Sentinel");
    expect(rss).not.toContain("Scheduled Article Sentinel");
    const sitemap = await (await page.request.get("/sitemap.xml")).text();
    expect(sitemap).toContain(`${SITE_URL}/journal/understanding-software-testing/`);
    expect(sitemap).not.toContain("draft-article");
    expect(sitemap).not.toContain("scheduled-article");

    await expectNoHorizontalOverflow(page, "article");
    await expectCleanPage(page, watch);
  });

  test("Persian article, TOC, language switch, and RTL layout work", async ({ page }) => {
    const watch = watchPage(page);
    await gotoPrepared(page, "/journal/understanding-software-testing/");
    await page.getByRole("button", { name: /Choose language/ }).click();
    await page.getByRole("menuitem", { name: /فارسی/ }).click();
    await expect(page).toHaveURL(/\/fa\/journal\/understanding-software-testing\/$/);
    await expect(page.locator("html")).toHaveAttribute("lang", "fa");
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await expect(
      page.getByRole("heading", { level: 1, name: "درک آزمون نرم‌افزار" }),
    ).toBeVisible();
    await expect(page.getByRole("navigation", { name: "در این نوشته" })).toBeVisible();
    const fontFamily = await page
      .getByRole("heading", { level: 1 })
      .evaluate((element) => getComputedStyle(element).fontFamily);
    expect(fontFamily).toContain("Vazirmatn");
    await expectNoHorizontalOverflow(page, "fa article");

    await page.getByRole("button", { name: /انتخاب زبان/ }).click();
    await page.getByRole("menuitem", { name: /English/ }).click();
    await expect(page).toHaveURL(/\/journal\/understanding-software-testing\/$/);
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expectCleanPage(page, watch);
  });

  test("command palette search works via keyboard in English and Persian and navigates to results", async ({
    page,
  }) => {
    const watch = watchPage(page);
    await gotoPrepared(page, "/");
    await page.keyboard.press("Control+k");
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    const input = dialog.locator('[data-slot="command-input"]');
    await expect(input).toBeFocused();
    await input.fill("Playwright");
    const qualityOption = dialog.getByRole("option").filter({ hasText: "Quality Checklist" });
    await expect(qualityOption).toBeVisible();
    await qualityOption.click();
    await expect(page).toHaveURL(/\/projects\/quality-checklist\/$/);
    await expect(page.getByRole("heading", { level: 1, name: "Quality Checklist" })).toBeVisible();
    await expect(dialog).toBeHidden();

    await page.keyboard.press("Control+k");
    const dialog2 = page.getByRole("dialog");
    await expect(dialog2).toBeVisible();
    await dialog2.locator('[data-slot="command-input"]').fill("zzzz-no-result");
    await expect(dialog2.getByText("No results found for “zzzz-no-result”.")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialog2).toBeHidden();

    await gotoPrepared(page, "/fa/");
    await page
      .getByRole("button", { name: /Search|جستجو/ })
      .first()
      .click();
    const faDialog = page.getByRole("dialog");
    await expect(faDialog).toBeVisible();
    await faDialog.locator('[data-slot="command-input"]').fill("کیفیت");
    const faOption = faDialog.getByRole("option").filter({ hasText: "چک‌لیست کیفیت" });
    await expect(faOption).toBeVisible();
    await faOption.click();
    await expect(page).toHaveURL(/\/fa\/projects\/quality-checklist\/$/);
    await expect(page.getByRole("heading", { level: 1, name: "چک‌لیست کیفیت" })).toBeVisible();
    await expectCleanPage(page, watch);
  });

  test("bookshelf filters, book detail page, and related article link work", async ({ page }) => {
    const watch = watchPage(page);
    await gotoPrepared(page, "/bookshelf/", { expectStatus: 200 });
    await expect(page.locator("[data-book-card]")).toHaveCount(2);

    await page.getByRole("combobox", { name: "Reading status" }).click();
    await page.getByRole("option", { name: "Completed" }).click();
    await expect(page.locator("[data-book-card]")).toHaveCount(1);
    await expect(page.locator('[data-book-card="the-quiet-workshop"]')).toBeVisible();
    await page.getByRole("button", { name: "Clear filters" }).first().click();
    await expect(page.locator("[data-book-card]")).toHaveCount(2);

    await page.getByRole("combobox", { name: "Reading status" }).click();
    await page.getByRole("option", { name: "Favorites" }).click();
    await expect(page.locator("[data-book-card]")).toHaveCount(1);
    await page.getByRole("button", { name: "Clear filters" }).first().click();

    await page.getByRole("combobox", { name: "Genre" }).click();
    await page.getByRole("option", { name: "Engineering" }).click();
    await expect(page.locator("[data-book-card]")).toHaveCount(1);
    await expect(page.locator('[data-book-card="reading-systems"]')).toBeVisible();

    await gotoPrepared(page, "/bookshelf/the-quiet-workshop/");
    await expect(page.getByRole("heading", { level: 1, name: "The Quiet Workshop" })).toBeVisible();
    await expect(page.getByText("Completed").first()).toBeVisible();
    await expect(page.getByText("Favorite").first()).toBeVisible();
    await expect(page.getByLabel("4 out of 5")).toBeVisible();
    await expect(page.getByRole("heading", { level: 2, name: "Reading notes" })).toHaveCount(1);
    await expect(
      page.getByRole("heading", { level: 2, name: "A passage worth keeping" }),
    ).toBeVisible();
    await expect(page.getByRole("heading", { name: "Related articles" })).toBeVisible();
    await page.getByRole("link", { name: "Understanding Software Testing" }).click();
    await expect(page).toHaveURL(/\/journal\/understanding-software-testing\/$/);
    await expectCleanPage(page, watch);
  });

  test("beyond code and skills pages are complete and filterable", async ({ page }) => {
    const watch = watchPage(page);
    await gotoPrepared(page, "/beyond-code/", { expectStatus: 200 });
    await expect(page.getByRole("heading", { level: 1, name: "Beyond code" })).toBeVisible();
    await expect(page.locator(".mdx-interest-card")).toHaveCount(4);
    await expect(page.locator(".mdx-interest-card").first()).toContainText("Books & Literature");
    await expect(page.locator('[data-variant="note"]')).toContainText("Fixture content");

    await gotoPrepared(page, "/skills/", { expectStatus: 200 });
    await expect(page.getByRole("heading", { level: 1, name: "Technical skills" })).toBeVisible();
    await expect(page.locator("[data-skill]")).toHaveCount(12);
    await page.getByRole("button", { name: "Software testing and QA" }).click();
    await expect(page.locator("[data-skill]")).toHaveCount(3);
    await expect(page.locator("[data-skill-category]")).toHaveCount(1);
    await page.getByRole("button", { name: "All categories" }).first().click();
    await page.getByLabel("Search skills").fill("Playwright");
    await expect(page.locator("[data-skill]")).toHaveCount(1);
    await expect(page.getByRole("link", { name: "Quality Checklist" })).toBeVisible();
    await page.getByLabel("Search skills").fill("zzzz");
    await expect(page.getByRole("heading", { name: "No skills match this search" })).toBeVisible();
    await expectCleanPage(page, watch);
  });

  test("career, experience, education, and résumé pages render the complete fixture dataset", async ({
    page,
  }) => {
    const watch = watchPage(page);
    await gotoPrepared(page, "/career/", { expectStatus: 200 });
    await expect(page.getByRole("heading", { level: 1, name: "Career overview" })).toBeVisible();
    await expect(page.locator("[data-career-card]")).toHaveCount(3);
    await expect(page.getByRole("heading", { name: "Selected milestones" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Open résumé" })).toBeVisible();
    await expect(page.locator("[data-career-card='experience']")).toContainText(
      "Junior Software Engineer",
    );

    await gotoPrepared(page, "/experience/");
    await expect(page.getByRole("heading", { level: 1, name: "Experience" })).toBeVisible();
    await expect(page.locator("[data-experience-entry]")).toHaveCount(3);
    await expect(page.locator('[data-experience-entry="current-role"]')).toContainText("Current");
    await expect(
      page
        .locator('[data-experience-entry="current-role"]')
        .getByRole("link", { name: "Quality Checklist" }),
    ).toBeVisible();

    await gotoPrepared(page, "/education/");
    await expect(page.getByRole("heading", { level: 1, name: "Education" })).toBeVisible();
    await expect(page.locator("[data-education-entry]")).toHaveCount(1);
    await expect(page.getByText("B.Sc. in Computer Engineering")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Certifications" })).toBeVisible();
    await expect(page.getByText("Testing Foundations")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Continuous learning" })).toBeVisible();

    await gotoPrepared(page, "/resume/");
    await expect(page.getByRole("heading", { level: 1, name: "Zahra Eskandari" })).toBeVisible();
    await expect(page.locator("[data-resume-experience]")).toHaveCount(3);
    await expect(page.locator("[data-resume-project]")).toHaveCount(3);
    await expect(page.locator("[data-resume-education]")).toHaveCount(1);
    for (const heading of [
      "Professional summary",
      "Experience",
      "Selected projects",
      "Education",
      "Skills",
      "Certifications",
      "Languages",
    ]) {
      await expect(
        page.getByRole("heading", { level: 2, name: heading, exact: true }),
      ).toBeVisible();
    }
    const pdfLink = page.getByRole("link", { name: "Download résumé (PDF)" });
    await expect(pdfLink).toHaveAttribute("href", "/documents/fixture-resume.pdf");
    expect((await page.request.get("/documents/fixture-resume.pdf")).status()).toBe(200);
    await expectCleanPage(page, watch);
  });

  test("Persian fixture pages and language fallback preserve content correctly", async ({
    page,
  }) => {
    const watch = watchPage(page);
    await gotoPrepared(page, "/projects/campus-notes/");
    await expect(page.getByRole("heading", { level: 1, name: "Campus Notes" })).toBeVisible();
    await page.getByRole("button", { name: /Choose language/ }).click();
    await page.getByRole("menuitem", { name: /فارسی/ }).click();
    await expect(page).toHaveURL(/\/fa\/$/);
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await expect(page.getByRole("heading", { level: 1, name: "زهرا اسکندری" })).toBeVisible();

    await gotoPrepared(page, "/fa/projects/");
    await expect(page.locator("[data-project-card]")).toHaveCount(2);
    await expect(page.locator('[data-project-card="campus-notes"]')).toHaveCount(0);
    await page
      .locator('[data-project-card="focus-board"]')
      .getByRole("link", { name: "تخته تمرکز", exact: true })
      .click();
    await expect(page).toHaveURL(/\/fa\/projects\/focus-board\/$/);
    await expect(page.getByRole("heading", { level: 1, name: "تخته تمرکز" })).toBeVisible();
    await page.getByRole("button", { name: /انتخاب زبان/ }).click();
    await page.getByRole("menuitem", { name: /English/ }).click();
    await expect(page).toHaveURL(/\/projects\/focus-board\/$/);
    await expect(page.getByRole("heading", { level: 1, name: "Focus Board" })).toBeVisible();

    await gotoPrepared(page, "/fa/journal/");
    await expect(page.locator("[data-article-card]")).toHaveCount(2);
    await gotoPrepared(page, "/fa/bookshelf/");
    await expect(page.locator("[data-book-card]")).toHaveCount(1);
    await gotoPrepared(page, "/fa/beyond-code/");
    await expect(page.locator(".mdx-interest-card")).toHaveCount(4);
    await expectCleanPage(page, watch);
  });

  test("unpublished drafts, scheduled posts, and unapproved content never appear in indexes, feeds, or routes", async ({
    page,
  }) => {
    await gotoPrepared(page, "/");
    const sitemap = await (await page.request.get("/sitemap.xml")).text();
    expect(sitemap).toContain("/projects/focus-board/");
    expect(sitemap).not.toContain("draft-project");
    expect(sitemap).not.toContain("draft-article");
    expect(sitemap).not.toContain("scheduled-article");

    for (const feed of ["/rss.xml", "/fa/rss.xml"]) {
      const response = await page.request.get(feed);
      expect(response.status(), feed).toBe(200);
      const xml = await response.text();
      expect(xml).not.toContain("DRAFT_ARTICLE_SENTINEL");
      expect(xml).not.toContain("SCHEDULED_ARTICLE_SENTINEL");
      expect(xml).not.toContain("Draft Article Sentinel");
      expect(xml).not.toContain("Scheduled Article Sentinel");
    }

    for (const indexFile of ["/search-index.en.json", "/search-index.fa.json"]) {
      const response = await page.request.get(indexFile);
      expect(response.status(), indexFile).toBe(200);
      const body = await response.text();
      expect(body).not.toContain("draft-project");
      expect(body).not.toContain("draft-article");
      expect(body).not.toContain("scheduled-article");
      expect(body).not.toContain("Draft Project Sentinel");
      expect(body).not.toContain("Draft Article Sentinel");
      expect(body).not.toContain("Scheduled Article Sentinel");
      const docs = JSON.parse(body) as { url: string }[];
      const paths = Array.from(new Set(docs.map((doc) => doc.url.split(/[?#]/, 1)[0] ?? doc.url)));
      for (const path of paths) {
        const target = await page.request.get(path);
        expect(target.status(), `${indexFile} result ${path}`).toBe(200);
      }
    }

    for (const unpublished of [
      "/projects/draft-project/",
      "/journal/draft-article/",
      "/journal/scheduled-article/",
    ]) {
      const response = await gotoPrepared(page, unpublished);
      expect(response?.status(), unpublished).toBe(404);
      await expect(
        page.getByRole("heading", { level: 1, name: "This page has wandered off." }),
      ).toBeVisible();
    }
  });

  test("fixture mobile layouts, portrait, and RTL pages stay within the viewport", async ({
    page,
  }) => {
    test.setTimeout(180_000);
    const watch = watchPage(page);
    const routes = [
      "/",
      "/projects/",
      "/journal/understanding-software-testing/",
      "/bookshelf/",
      "/beyond-code/",
      "/resume/",
      "/fa/",
    ];
    for (const width of [320, 390, 768]) {
      await page.setViewportSize({ width, height: 900 });
      for (const route of routes) {
        await gotoPrepared(page, route);
        await expectNoHorizontalOverflow(page, `${route} at ${width}px`);
      }
    }
    await page.setViewportSize({ width: 390, height: 844 });
    await gotoPrepared(page, "/");
    await expect(page.locator('[data-fixture-banner="true"]')).toBeVisible();
    const portrait = page.locator("[data-portrait-image]");
    await expect(portrait).toBeVisible();
    await page.getByRole("button", { name: "Open navigation menu" }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole("link", { name: "Journal" })).toHaveAttribute(
      "href",
      "/journal/",
    );
    await expect(dialog.getByRole("link", { name: "Bookshelf" })).toHaveAttribute(
      "href",
      "/bookshelf/",
    );
    await expect(dialog.getByRole("link", { name: "Beyond Code" })).toHaveAttribute(
      "href",
      "/beyond-code/",
    );
    await expect(dialog.getByRole("link", { name: "GitHub (opens in a new tab)" })).toHaveAttribute(
      "target",
      "_blank",
    );
    await dialog.getByRole("link", { name: "فارسی" }).click();
    await expect(page).toHaveURL(/\/fa\/$/);
    await expect(dialog).toBeHidden();
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await expectCleanPage(page, watch);
  });

  test("fixture WCAG 2.2 AA automated scan passes across key pages and search dialog", async ({
    browser,
  }) => {
    test.setTimeout(240_000);
    const targets = [
      { path: "/", label: "fixture home light", scheme: "light" as const },
      { path: "/", label: "fixture home dark", scheme: "dark" as const },
      { path: "/fa/", label: "fixture home Persian light", scheme: "light" as const },
      { path: "/projects/", label: "fixture projects", scheme: "light" as const },
      {
        path: "/journal/understanding-software-testing/",
        label: "fixture article",
        scheme: "light" as const,
      },
      {
        path: "/fa/journal/understanding-software-testing/",
        label: "fixture Persian article dark",
        scheme: "dark" as const,
      },
      { path: "/bookshelf/", label: "fixture bookshelf", scheme: "light" as const },
      { path: "/beyond-code/", label: "fixture beyond code", scheme: "light" as const },
      { path: "/resume/", label: "fixture resume", scheme: "light" as const },
    ];
    for (const target of targets) {
      const context = await browser.newContext({
        viewport: { width: 1440, height: 1000 },
        colorScheme: target.scheme,
        reducedMotion: "reduce",
      });
      const page = await context.newPage();
      const response = await page.goto(target.path, { waitUntil: "networkidle" });
      expect(response?.status(), target.label).toBe(200);
      await page.evaluate(async () => {
        if (document.fonts?.ready) await document.fonts.ready;
      });
      await scrollThroughPage(page);
      await checkAxe(page, target.label);
      await context.close();
    }

    const context = await browser.newContext({
      viewport: { width: 1440, height: 1000 },
      reducedMotion: "reduce",
    });
    const page = await context.newPage();
    await page.goto("/", { waitUntil: "networkidle" });
    await page.keyboard.press("Control+k");
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await dialog.locator('[data-slot="command-input"]').fill("testing");
    await expect(
      dialog.getByRole("option").filter({ hasText: "Understanding Software Testing" }),
    ).toBeVisible();
    await checkAxe(page, "search command palette");
    await context.close();
  });
});
