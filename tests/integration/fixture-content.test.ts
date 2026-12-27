// @vitest-environment node
import { describe, expect, it } from "vitest";
import { getTestContent } from "../helpers/content";

describe("fixture content integration", () => {
  it("publishes the complete fixture dataset while excluding drafts and scheduled entries", () => {
    const content = getTestContent("fixture");
    const { manifest, brand, features, result } = content;
    expect(manifest.profiles.en?.title).toBe("Software Engineer");
    expect(manifest.profiles.fa?.title).toBe("مهندس نرم‌افزار");
    expect(manifest.pages.map((page) => [page.locale, page.slug]).sort()).toEqual([
      ["en", "about"],
      ["en", "beyond-code"],
      ["en", "privacy"],
      ["fa", "about"],
      ["fa", "beyond-code"],
      ["fa", "privacy"],
    ]);
    expect(manifest.projects).toHaveLength(5);
    expect(manifest.projects.some((project) => project.slug === "draft-project")).toBe(false);
    expect(manifest.journal).toHaveLength(5);
    expect(manifest.journal.some((article) => article.slug === "draft-article")).toBe(false);
    expect(manifest.journal.some((article) => article.slug === "scheduled-article")).toBe(false);
    expect(manifest.bookshelf).toHaveLength(3);
    expect(manifest.experience).toHaveLength(5);
    expect(manifest.education).toHaveLength(2);
    expect(manifest.certifications).toHaveLength(2);
    expect(manifest.skills.categories).toHaveLength(4);
    expect(manifest.skills.categories.flatMap((category) => category.skills)).toHaveLength(12);

    expect(result.counts.drafts).toBe(2);
    expect(result.counts.scheduled).toBe(1);
    expect(result.counts.assetsCopied).toBe(15);
    expect(result.usesMermaid).toBe(true);

    expect(brand.portrait).toEqual({
      available: true,
      url: "/__fixtures__/test-portrait.svg",
    });
    expect(brand.resumePdf.available).toBe(true);
    expect(brand.ogImage.available).toBe(true);
    expect(features.journal).toBe(true);
    expect(features.bookshelf).toBe(true);
    expect(features.beyondCode).toBe(true);
    expect(features.globalSearch).toBe(true);
    expect(features.journalRSS).toBe(true);
    expect(features.profilePhoto).toBe(true);
    expect(features.customLogo).toBe(false);

    const journal = manifest.journal.find(
      (article) => article.locale === "en" && article.slug === "understanding-software-testing",
    );
    expect(journal?.cover).toBe(
      "/content-assets/journal/en/understanding-software-testing/assets/cover.svg",
    );
    expect(journal?.headings.length).toBeGreaterThanOrEqual(4);
    expect(journal?.readingTime).toBeGreaterThanOrEqual(1);
    expect((journal?.excerpt ?? "").length).toBeGreaterThan(20);
  });

  it("keeps production content honest and minimal", () => {
    const { manifest, brand, features, result } = getTestContent("production");
    expect(manifest.profiles.en?.title).toBe("Early-Career Software Engineer");
    expect(manifest.projects).toHaveLength(0);
    expect(manifest.journal).toHaveLength(0);
    expect(manifest.bookshelf).toHaveLength(0);
    expect(manifest.experience).toHaveLength(0);
    expect(manifest.education).toHaveLength(0);
    expect(manifest.certifications).toHaveLength(0);
    expect(manifest.skills.categories).toHaveLength(0);
    expect(manifest.pages.map((page) => [page.locale, page.slug]).sort()).toEqual([
      ["en", "about"],
      ["en", "privacy"],
      ["fa", "about"],
      ["fa", "privacy"],
    ]);
    expect(result.usesMermaid).toBe(false);
    expect(brand.portrait.available).toBe(false);
    expect(brand.resumePdf.available).toBe(false);
    expect(features.journal).toBe(false);
    expect(features.bookshelf).toBe(false);
    expect(features.beyondCode).toBe(false);
    const serialized = JSON.stringify(manifest);
    expect(serialized).not.toContain("__fixtures__");
    expect(serialized).not.toContain("fixture@example.com");
    expect(serialized).not.toContain("Focus Board");
  });
});
