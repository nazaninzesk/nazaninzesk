import { screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import UnderstandingArticle from "../fixtures/content/journal/understanding-software-testing/en.mdx";
import { getTestContent } from "../helpers/content";
import { getAppOverrides, renderApp } from "../helpers/render";

describe("compiled fixture MDX article", () => {
  it("renders custom MDX components, relative images, TOC, callouts, code tabs, and references", async () => {
    const fixture = getTestContent("fixture");
    const article = fixture.manifest.journal.find(
      (entry) => entry.locale === "en" && entry.slug === "understanding-software-testing",
    );
    expect(article).toBeDefined();
    if (!article) return;

    const { container } = renderApp({
      path: "/journal/understanding-software-testing/",
      mode: "fixture",
      overrides: getAppOverrides("fixture", {
        modules: { [article.moduleKey]: UnderstandingArticle },
      }),
    });

    expect(
      await screen.findByRole("heading", { level: 1, name: "Understanding Software Testing" }),
    ).toBeInTheDocument();
    expect(
      await screen.findByRole("heading", { level: 2, name: "Why testing belongs in engineering" }),
    ).toBeInTheDocument();

    // TOC is generated from build-time headings and stays in sync with the article.
    const toc = screen.getByRole("navigation", { name: "In this article" });
    expect(
      within(toc).getByRole("link", { name: "Why testing belongs in engineering" }),
    ).toHaveAttribute("href", "#why-testing-belongs-in-engineering");
    expect(
      within(toc).getByRole("link", { name: "A practical testing pyramid" }),
    ).toBeInTheDocument();

    // Callouts and MDX expressions survive compilation.
    expect(container.querySelector('[data-variant="tip"]')).toHaveTextContent(
      "Start with a question",
    );
    expect(container.querySelector('[data-variant="warning"]')).toHaveTextContent(
      "Watch for false confidence",
    );
    expect(screen.getByText("— A useful reminder from the fixture")).toBeInTheDocument();
    expect(screen.getByText("What makes a test suite annoying?")).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Install" })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Smoke test" })).toBeInTheDocument();

    // Markdown image and compiled code blocks are routed through our MDX components.
    const image = screen.getByAltText(
      "Three layers of tests: many fast unit tests, fewer integration tests, and a small number of browser tests",
    );
    expect(image).toHaveAttribute(
      "src",
      "/content-assets/journal/en/understanding-software-testing/assets/diagram.svg",
    );
    expect(container.querySelectorAll("[data-code-block]").length).toBeGreaterThanOrEqual(2);
    expect(screen.getAllByRole("button", { name: "Copy code" }).length).toBeGreaterThanOrEqual(2);

    // Internal links resolve through React Router; external references are hardened by SmartLink.
    expect(screen.getByRole("link", { name: "Structuring React projects" })).toHaveAttribute(
      "href",
      "/journal/structuring-react-projects/",
    );
    const glossary = screen.getByRole("link", { name: /Fixture reference: testing glossary/ });
    expect(glossary).toHaveAttribute("target", "_blank");
    expect(glossary).toHaveAttribute("rel", "noopener noreferrer");

    // Related reading and author metadata are present.
    expect(screen.getByText("Written by Zahra Eskandari")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Related reading" })).toBeInTheDocument();
    await waitFor(() => expect(container.querySelectorAll("[data-article-card]")).toHaveLength(2));
    expect(screen.getByRole("link", { name: "Back to journal" })).toHaveAttribute(
      "href",
      "/journal/",
    );
  });
});
