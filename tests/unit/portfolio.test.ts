// @vitest-environment node
import { describe, expect, it } from "vitest";
import {
  filterBooks,
  filterJournal,
  filterProjects,
  filterSkillCategories,
  findBookBySlug,
  findJournalBySlug,
  findProjectBySlug,
  getAdjacentArticles,
  getBookGenres,
  getBooks,
  getCareerMilestones,
  getCertifications,
  getCoreSkills,
  getEducation,
  getExperience,
  getFeaturedProjects,
  getJournalArticles,
  getJournalCategories,
  getJournalTags,
  getLocalizedText,
  getPage,
  getProfile,
  getProjectCategories,
  getProjectTechnologies,
  getProjects,
  getRelatedArticles,
  getRelatedProjects,
  getSkillCategories,
  getSkillCount,
  paginate,
} from "@/lib/portfolio";
import { getTestContent } from "../helpers/content";

const { manifest } = getTestContent("fixture");

describe("profile, pages, projects, and taxonomy", () => {
  it("reads localized profiles and pages", () => {
    expect(getProfile(manifest, "en").title).toBe("Software Engineer");
    expect(getProfile(manifest, "fa").title).toBe("مهندس نرم‌افزار");
    expect(getPage(manifest, "en", "about")?.title).toBe("About");
    expect(getPage(manifest, "fa", "privacy")?.title).toBe("سیاست حفظ حریم خصوصی");
    expect(getPage(manifest, "en", "beyond-code")?.slug).toBe("beyond-code");
    expect(getPage(manifest, "en", "missing")).toBeNull();
  });

  it("sorts projects, picks featured work, and adapts to missing translations", () => {
    const projects = getProjects(manifest, "en");
    expect(projects.map((project) => project.slug)).toEqual([
      "focus-board",
      "quality-checklist",
      "campus-notes",
    ]);
    expect(getProjects(manifest, "fa").map((project) => project.slug)).toEqual([
      "focus-board",
      "quality-checklist",
    ]);
    expect(getFeaturedProjects(manifest, "en", 3).map((project) => project.slug)).toEqual([
      "focus-board",
      "quality-checklist",
      "campus-notes",
    ]);
    expect(getFeaturedProjects(manifest, "en", 2)).toHaveLength(2);
    expect(getFeaturedProjects(manifest, "fa", 3).map((project) => project.slug)).toEqual([
      "focus-board",
      "quality-checklist",
    ]);
    expect(findProjectBySlug(manifest, "fa", "campus-notes")).toBeNull();
    expect(findProjectBySlug(manifest, "en", "campus-notes")?.title).toBe("Campus Notes");
  });

  it("filters projects by search text, category, technology, and featured flag", () => {
    const projects = getProjects(manifest, "en");
    expect(filterProjects(projects, { q: "playwright" }).map((p) => p.slug)).toEqual([
      "quality-checklist",
    ]);
    expect(filterProjects(projects, { q: "accessib" }).map((p) => p.slug)).toEqual([
      "quality-checklist",
    ]);
    expect(filterProjects(projects, { category: "learning" }).map((p) => p.slug)).toEqual([
      "campus-notes",
    ]);
    expect(filterProjects(projects, { technology: "TypeScript" }).map((p) => p.slug)).toEqual([
      "focus-board",
      "quality-checklist",
    ]);
    expect(filterProjects(projects, { featuredOnly: true })).toHaveLength(3);
    expect(filterProjects(projects, { q: "no matching words" })).toEqual([]);
    expect(getProjectCategories(projects)).toEqual(["development", "learning", "software-testing"]);
    expect(getProjectTechnologies(projects)).toEqual([
      "GitHub Actions",
      "Markdown",
      "MDX",
      "Playwright",
      "React",
      "Tailwind CSS",
      "TypeScript",
      "Vite",
      "Vitest",
    ]);
  });

  it("computes related projects from shared technologies and categories", () => {
    const current = getProjects(manifest, "en")[0];
    expect(current).toBeDefined();
    if (!current) return;
    const related = getRelatedProjects(manifest, current, "en", 3);
    expect(related.map((project) => project.slug)).toEqual(["campus-notes", "quality-checklist"]);
    expect(related.every((project) => project.slug !== current.slug)).toBe(true);
    expect(getRelatedProjects(manifest, current, "fa", 3).map((p) => p.slug)).toEqual([
      "quality-checklist",
    ]);
  });
});

describe("experience, education, certifications, and milestones", () => {
  it("sorts experience with current roles first and then most recent start dates", () => {
    expect(getExperience(manifest, "en").map((entry) => entry.slug)).toEqual([
      "current-role",
      "qa-internship",
      "academic-assistant",
    ]);
    expect(getExperience(manifest, "fa")).toHaveLength(2);
    expect(getExperience(manifest, "en")[0]?.current).toBe(true);
  });

  it("returns education, certifications, and combined milestones", () => {
    expect(getEducation(manifest, "en").map((entry) => entry.slug)).toEqual([
      "bsc-computer-engineering",
    ]);
    expect(getCertifications(manifest, "en").map((entry) => entry.slug)).toEqual([
      "testing-foundations",
    ]);
    const milestones = getCareerMilestones(manifest, "en", 5);
    expect(milestones).toHaveLength(5);
    expect(milestones[0]).toMatchObject({
      title: "Junior Software Engineer",
      kind: "experience",
      current: true,
    });
    expect(milestones.map((item) => item.kind)).toEqual([
      "experience",
      "experience",
      "certification",
      "experience",
      "education",
    ]);
    expect(getCareerMilestones(manifest, "fa", 2)).toHaveLength(2);
  });
});

describe("journal sorting, filters, related content, and pagination", () => {
  it("sorts articles newest first and exposes only published categories and tags", () => {
    const articles = getJournalArticles(manifest, "en");
    expect(articles.map((article) => article.slug)).toEqual([
      "understanding-software-testing",
      "structuring-react-projects",
      "learning-notes",
    ]);
    expect(getJournalArticles(manifest, "fa")).toHaveLength(2);
    expect(getJournalCategories(articles)).toEqual([
      "learning-notes",
      "software-engineering",
      "software-testing",
    ]);
    expect(getJournalTags(articles)).toEqual([
      "accessibility",
      "architecture",
      "design-systems",
      "learning",
      "quality-assurance",
      "react",
      "testing",
    ]);
    expect(findJournalBySlug(manifest, "fa", "learning-notes")).toBeNull();
  });

  it("filters articles by query, category, tag, and featured state", () => {
    const articles = getJournalArticles(manifest, "en");
    expect(filterJournal(articles, { q: "testing" }).map((a) => a.slug)).toEqual([
      "understanding-software-testing",
    ]);
    expect(
      filterJournal(articles, { category: "software-engineering" }).map((a) => a.slug),
    ).toEqual(["structuring-react-projects"]);
    expect(filterJournal(articles, { tag: "react" }).map((a) => a.slug)).toEqual([
      "structuring-react-projects",
    ]);
    expect(filterJournal(articles, { featuredOnly: true })).toHaveLength(2);
    expect(filterJournal(articles, { q: "nothing-here" })).toEqual([]);
  });

  it("computes related and adjacent articles", () => {
    const articles = getJournalArticles(manifest, "en");
    const current = articles[0];
    expect(current).toBeDefined();
    if (!current) return;
    const related = getRelatedArticles(manifest, current, "en", 3);
    expect(related.map((article) => article.slug)).toEqual([
      "structuring-react-projects",
      "learning-notes",
    ]);
    expect(getAdjacentArticles(manifest, current, "en")).toEqual({
      previous: articles[1] ?? null,
      next: null,
    });
    const middle = articles[1];
    expect(middle).toBeDefined();
    if (middle) {
      expect(getAdjacentArticles(manifest, middle, "en")).toEqual({
        previous: articles[2] ?? null,
        next: articles[0] ?? null,
      });
    }
  });

  it("paginates deterministically and clamps invalid page numbers", () => {
    const items = ["a", "b", "c"];
    expect(paginate(items, 1, 2)).toEqual({
      items: ["a", "b"],
      currentPage: 1,
      totalPages: 2,
      totalItems: 3,
    });
    expect(paginate(items, 2, 2).items).toEqual(["c"]);
    expect(paginate(items, 99, 2).currentPage).toBe(2);
    expect(paginate(items, 0, 2).currentPage).toBe(1);
    expect(paginate(items, Number.NaN, 2).currentPage).toBe(1);
    expect(paginate([], 5, 2)).toEqual({
      items: [],
      currentPage: 1,
      totalPages: 1,
      totalItems: 0,
    });
  });
});

describe("bookshelf and skills", () => {
  it("sorts books, filters by status and genre, and resolves related articles", () => {
    const books = getBooks(manifest, "en");
    expect(books.map((book) => book.slug)).toEqual(["the-quiet-workshop", "reading-systems"]);
    expect(getBooks(manifest, "fa").map((book) => book.slug)).toEqual(["the-quiet-workshop"]);
    expect(getBookGenres(books)).toEqual(["Design", "Engineering", "Essays"]);
    expect(filterBooks(books, { status: "favorites" }).map((book) => book.slug)).toEqual([
      "the-quiet-workshop",
    ]);
    expect(filterBooks(books, { status: "completed" }).map((book) => book.slug)).toEqual([
      "the-quiet-workshop",
    ]);
    expect(filterBooks(books, { status: "reading" }).map((book) => book.slug)).toEqual([
      "reading-systems",
    ]);
    expect(filterBooks(books, { genre: "Design" }).map((book) => book.slug)).toEqual([
      "the-quiet-workshop",
    ]);
    expect(filterBooks(books, { genre: "Missing" })).toEqual([]);
    expect(findBookBySlug(manifest, "en", "the-quiet-workshop")?.rating).toBe(4);
    expect(findBookBySlug(manifest, "fa", "reading-systems")).toBeNull();
  });

  it("organizes skills, hides empty groups, and supports search and filtering", () => {
    expect(getSkillCount(manifest.skills)).toBe(12);
    const categories = getSkillCategories(manifest.skills, "en");
    expect(categories.map((category) => category.id)).toEqual([
      "programming",
      "frontend",
      "testing",
      "tools",
    ]);
    expect(getSkillCategories(manifest.skills, "fa")[0]?.title.fa).toBe("برنامه‌نویسی");
    expect(getCoreSkills(manifest.skills, "en").map((skill) => skill.name)).toEqual([
      "TypeScript",
      "React",
      "Playwright",
      "Tailwind CSS",
      "GitHub Actions",
      "PostgreSQL",
    ]);
    const testing = filterSkillCategories(manifest.skills, "en", { category: "testing" });
    expect(testing).toHaveLength(1);
    expect(testing[0]?.skills).toHaveLength(3);
    const search = filterSkillCategories(manifest.skills, "en", { q: "playwright" });
    expect(search).toHaveLength(1);
    expect(search[0]?.skills.map((skill) => skill.name)).toEqual(["Playwright"]);
    expect(filterSkillCategories(manifest.skills, "en", { q: "zzzz" })).toEqual([]);
    expect(getLocalizedText({ en: "Hello", fa: "سلام" }, "fa")).toBe("سلام");
    expect(getLocalizedText(null, "en")).toBe("");
  });
});
