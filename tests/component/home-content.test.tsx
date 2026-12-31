import { screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { getTestContent } from "../helpers/content";
import { renderApp } from "../helpers/render";

describe("photo-free and optional portrait hero layouts", () => {
  it("renders the production hero photo-free, logo-free, and with published owner content", () => {
    const { container } = renderApp({ path: "/", mode: "production" });
    expect(screen.getByRole("heading", { level: 1, name: "Zahra Eskandari" })).toBeInTheDocument();
    expect(screen.getAllByText("Software Developer & QA Engineer").length).toBeGreaterThanOrEqual(
      1,
    );
    expect(container.querySelector("[data-portrait-image]")).toBeNull();
    expect(container.querySelector('img[src*="__fixtures__"]')).toBeNull();
    expect(container.querySelector(".hero-backdrop-img")).toHaveAttribute(
      "src",
      "/images/hero/hero-background-2000.webp",
    );
    expect(screen.getByRole("banner").querySelector('[data-brand-name="true"] img')).toBeNull();
    expect(screen.getAllByRole("link", { name: "View résumé" })[0]).toHaveAttribute(
      "href",
      "/resume/",
    );
    expect(screen.queryByRole("link", { name: "Download résumé" })).toBeNull();
    expect(screen.queryByText("Open to conversations")).toBeNull();
    const socialIds = Array.from(
      new Set(
        Array.from(container.querySelectorAll("[data-social]")).map((link) =>
          link.getAttribute("data-social"),
        ),
      ),
    ).sort();
    expect(socialIds).toEqual(["email", "github"]);
    expect(container.querySelector('[data-social="email"]')).toHaveAttribute(
      "href",
      "mailto:nazaninzesk@gmail.com",
    );
    expect(container.querySelector('[data-social="github"]')).toHaveAttribute(
      "href",
      "https://github.com/nazaninzesk",
    );
    expect(
      screen.getByRole("heading", { name: "The first case studies are taking shape." }),
    ).toBeInTheDocument();
    expect(container.querySelector("[data-project-card]")).toBeNull();
    const skillsSection = container.querySelector('[data-home-section="skills"]');
    expect(skillsSection).not.toBeNull();
    expect(skillsSection?.querySelectorAll("[data-home-skill-category]")).toHaveLength(4);
    expect(skillsSection?.querySelectorAll("[data-skill-chip]")).toHaveLength(21);
    expect(skillsSection?.querySelectorAll('[data-core-skill="true"]')).toHaveLength(6);
    expect(container.querySelector('[data-home-section="career"]')).not.toBeNull();
    expect(container.querySelector('[data-home-section="education"]')).not.toBeNull();
    expect(screen.queryByRole("heading", { name: "Latest from the journal" })).toBeNull();
  });

  it("renders the labelled non-personal fixture portrait, PDF CTA, availability, and social links", () => {
    const { container } = renderApp({ path: "/", mode: "fixture" });
    const portrait = container.querySelector<HTMLImageElement>("[data-portrait-image]");
    expect(portrait).not.toBeNull();
    expect(portrait).toHaveAttribute("src", "/__fixtures__/test-portrait.svg");
    expect(portrait?.getAttribute("alt")).toMatch(/Fixture test artwork/);
    expect(container.querySelectorAll("[data-portrait-image]")).toHaveLength(1);

    const resumeLink = screen.getByRole("link", { name: "Download résumé" });
    expect(resumeLink).toHaveAttribute("href", "/documents/fixture-resume.pdf");
    expect(resumeLink).toHaveAttribute("download");
    expect(screen.getAllByText("Open to conversations").length).toBeGreaterThan(0);

    const socialLinks = container.querySelectorAll("[data-social]");
    expect(
      Array.from(
        new Set(Array.from(socialLinks).map((link) => link.getAttribute("data-social"))),
      ).sort(),
    ).toEqual(["email", "github", "linkedin"]);
    expect(socialLinks.length).toBeGreaterThanOrEqual(3);
    const externalGithub = container.querySelector('[data-social="github"]');
    expect(externalGithub).toHaveAttribute("target", "_blank");
    expect(externalGithub).toHaveAttribute("rel", "noopener noreferrer");
    expect(container.querySelector('[data-social="email"]')).toHaveAttribute(
      "href",
      "mailto:fixture@example.com",
    );
    expect(container.querySelector('[data-brand-name="true"] img')).toBeNull();

    expect(screen.getByRole("heading", { level: 2, name: "Selected work" })).toBeInTheDocument();
    expect(container.querySelectorAll("[data-project-card]")).toHaveLength(3);
    expect(container.querySelector('[data-home-section="skills"]')).not.toBeNull();
    expect(container.querySelector('[data-home-section="career"]')).not.toBeNull();
    expect(container.querySelector('[data-home-section="education"]')).not.toBeNull();
    expect(screen.getByRole("heading", { name: "Latest from the journal" })).toBeInTheDocument();
    expect(container.querySelectorAll("[data-article-card]")).toHaveLength(3);
    expect(
      screen.getByRole("heading", { name: "Curiosity outside the editor" }),
    ).toBeInTheDocument();
  });

  it("activates the built-in portrait placeholder mode without a photo file", () => {
    const production = getTestContent("production");
    const { container } = renderApp({
      path: "/",
      mode: "production",
      overrides: {
        site: { ...production.site, portrait: { mode: "placeholder", src: null, alt: null } },
        brand: {
          ...production.brand,
          portrait: { available: true, url: "/images/portrait-placeholder.svg" },
        },
      },
    });
    const portrait = container.querySelector<HTMLImageElement>("[data-portrait-image]");
    expect(portrait).not.toBeNull();
    expect(portrait).toHaveAttribute("src", "/images/portrait-placeholder.svg");
    expect(portrait).toHaveAttribute("data-portrait-mode", "placeholder");
    expect(portrait).toHaveAttribute(
      "alt",
      "Decorative botanical portrait placeholder illustration — not a photograph",
    );
    expect(container.querySelector('img[src*="__fixtures__"]')).toBeNull();
  });

  it("falls back to the photo-free hero when an enabled portrait asset is unavailable", () => {
    const fixture = getTestContent("fixture");
    const { container } = renderApp({
      path: "/",
      mode: "fixture",
      overrides: { brand: { ...fixture.brand, portrait: { available: false, url: null } } },
    });
    expect(container.querySelector("[data-portrait-image]")).toBeNull();
    expect(screen.getByRole("heading", { level: 1, name: "Zahra Eskandari" })).toBeInTheDocument();
  });

  it("renders the portrait hero in Persian with RTL direction and localized alt text", async () => {
    renderApp({ path: "/fa/", mode: "fixture" });
    expect(
      await screen.findByRole("heading", { level: 1, name: "زهرا اسکندری" }),
    ).toBeInTheDocument();
    expect(document.documentElement).toHaveAttribute("lang", "fa");
    expect(document.documentElement).toHaveAttribute("dir", "rtl");
    const portrait = document.querySelector("[data-portrait-image]");
    expect(portrait?.getAttribute("alt")).toContain("تصویر آزمایشی");
    expect(screen.getByRole("link", { name: "دریافت رزومه" })).toHaveAttribute(
      "href",
      "/documents/fixture-resume.pdf",
    );
  });
});

describe("project, article, and book cards", () => {
  it("renders project cards with only available links and safe external attributes", async () => {
    const { container } = renderApp({ path: "/projects/", mode: "fixture" });
    await waitFor(() => expect(container.querySelectorAll("[data-project-card]")).toHaveLength(3));

    const focus = container.querySelector('[data-project-card="focus-board"]') as HTMLElement;
    expect(within(focus).getByRole("link", { name: "Focus Board" })).toHaveAttribute(
      "href",
      "/projects/focus-board/",
    );
    expect(
      within(focus).getByRole("link", { name: /View repository for Focus Board/ }),
    ).toHaveAttribute("target", "_blank");
    expect(
      within(focus).getByRole("link", { name: /View repository for Focus Board/ }),
    ).toHaveAttribute("rel", "noopener noreferrer");
    expect(
      within(focus).getByRole("link", { name: /Open live demo for Focus Board/ }),
    ).toHaveAttribute("href", "https://example.com/fixtures/focus-board-demo");
    expect(within(focus).getByText("Development")).toBeInTheDocument();
    expect(within(focus).getByText("Completed")).toBeInTheDocument();
    expect(within(focus).getByText("React")).toBeInTheDocument();
    expect(within(focus).getByText("TypeScript")).toBeInTheDocument();
    expect(within(focus).getByText("Personal project")).toBeInTheDocument();

    const quality = container.querySelector(
      '[data-project-card="quality-checklist"]',
    ) as HTMLElement;
    expect(
      within(quality).getByRole("link", { name: /View repository for Quality Checklist/ }),
    ).toBeInTheDocument();
    expect(within(quality).queryByRole("link", { name: /live demo/i })).toBeNull();
    expect(within(quality).getByText("Open source")).toBeInTheDocument();

    const campus = container.querySelector('[data-project-card="campus-notes"]') as HTMLElement;
    expect(within(campus).queryByRole("link", { name: /View repository/i })).toBeNull();
    expect(within(campus).queryByRole("link", { name: /live demo/i })).toBeNull();
    expect(within(campus).getByText("Academic project")).toBeInTheDocument();
    expect(container.querySelector('[data-project-card="draft-project"]')).toBeNull();
  });

  it("renders project detail metadata, body-less fixture module, and related projects", async () => {
    const { container } = renderApp({ path: "/projects/focus-board/", mode: "fixture" });
    expect(
      await screen.findByRole("heading", { level: 1, name: "Focus Board" }),
    ).toBeInTheDocument();
    const repositoryLinks = screen.getAllByRole("link", { name: "Repository" });
    expect(repositoryLinks.length).toBeGreaterThanOrEqual(1);
    expect(repositoryLinks.every((link) => link.getAttribute("target") === "_blank")).toBe(true);
    const demoLinks = screen.getAllByRole("link", { name: "Live demo" });
    expect(demoLinks.length).toBeGreaterThanOrEqual(1);
    expect(demoLinks.every((link) => link.getAttribute("target") === "_blank")).toBe(true);
    expect(demoLinks[0]).toHaveAttribute("href", "https://example.com/fixtures/focus-board-demo");
    expect(screen.getByRole("heading", { name: "Related projects" })).toBeInTheDocument();
    expect(container.querySelectorAll("[data-project-card]")).toHaveLength(2);
    expect(screen.queryByText(/GitHub repository snapshot/)).toBeNull();
  });

  it("renders journal cards with dates, reading time, tags, and unpublished exclusion", async () => {
    const { container } = renderApp({ path: "/journal/", mode: "fixture" });
    await waitFor(() => expect(container.querySelectorAll("[data-article-card]")).toHaveLength(2));
    const article = container.querySelector(
      '[data-article-card="understanding-software-testing"]',
    ) as HTMLElement;
    expect(
      within(article).getByRole("link", { name: "Understanding Software Testing" }),
    ).toHaveAttribute("href", "/journal/understanding-software-testing/");
    expect(within(article).getByText("Software testing")).toBeInTheDocument();
    expect(within(article).getByText(/Nov 20, 2026/)).toBeInTheDocument();
    expect(within(article).getByText(/\d+ min read/)).toBeInTheDocument();
    expect(within(article).getByText("Featured")).toBeInTheDocument();
    expect(container.querySelector('[data-article-card="learning-notes"]')).toBeNull();
    expect(within(article).getByRole("link", { name: /Read article/ })).toBeInTheDocument();
  });

  it("renders bookshelf cards with covers, fallbacks, statuses, ratings, and favorites", async () => {
    const { container } = renderApp({ path: "/bookshelf/", mode: "fixture" });
    await waitFor(() => expect(container.querySelectorAll("[data-book-card]")).toHaveLength(2));
    const quiet = container.querySelector('[data-book-card="the-quiet-workshop"]') as HTMLElement;
    expect(within(quiet).getByRole("link", { name: "The Quiet Workshop" })).toHaveAttribute(
      "href",
      "/bookshelf/the-quiet-workshop/",
    );
    expect(within(quiet).getByText("Favorite")).toBeInTheDocument();
    expect(within(quiet).getByText("Completed")).toBeInTheDocument();
    expect(quiet.querySelector("img")?.getAttribute("src")).toBe(
      "/content-assets/bookshelf/en/the-quiet-workshop/assets/cover.svg",
    );
    expect(within(quiet).getByLabelText("4 out of 5")).toBeInTheDocument();

    const reading = container.querySelector('[data-book-card="reading-systems"]') as HTMLElement;
    expect(within(reading).getAllByText("Reading").length).toBeGreaterThanOrEqual(1);
    expect(within(reading).queryByText("Favorite")).toBeNull();
    expect(reading.querySelector("img")).toBeNull();
    expect(within(reading).getByRole("link", { name: /Read notes/ })).toBeInTheDocument();
  });
});
