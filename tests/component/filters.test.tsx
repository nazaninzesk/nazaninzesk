import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { renderApp } from "../helpers/render";

describe("Projects page filtering and URL state", () => {
  it("filters projects by text, category, and shareable URL parameters", async () => {
    const user = userEvent.setup();
    const { container } = renderApp({ path: "/projects/", mode: "fixture" });
    await waitFor(() => expect(container.querySelectorAll("[data-project-card]")).toHaveLength(3));
    expect(screen.getByText("3 projects")).toBeInTheDocument();

    await user.type(screen.getByLabelText("Search projects"), "Playwright");
    await waitFor(() => expect(container.querySelectorAll("[data-project-card]")).toHaveLength(1));
    expect(container.querySelector('[data-project-card="quality-checklist"]')).not.toBeNull();
    expect(screen.getByText("1 project")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Clear filters" }));
    await waitFor(() => expect(container.querySelectorAll("[data-project-card]")).toHaveLength(3));

    await user.click(screen.getByRole("combobox", { name: "Category" }));
    await user.click(await screen.findByRole("option", { name: "Learning" }));
    await waitFor(() => expect(container.querySelectorAll("[data-project-card]")).toHaveLength(1));
    expect(container.querySelector('[data-project-card="campus-notes"]')).not.toBeNull();

    const featuredToggle = screen.getByRole("button", { name: "Featured only" });
    await user.click(featuredToggle);
    expect(featuredToggle).toHaveAttribute("aria-pressed", "true");
    expect(container.querySelectorAll("[data-project-card]")).toHaveLength(1);
  });

  it("restores filter state from the URL and handles empty results", async () => {
    const user = userEvent.setup();
    const first = renderApp({
      path: "/projects/?category=software-testing&q=Playwright&featured=1",
      mode: "fixture",
    });
    await waitFor(() =>
      expect(first.container.querySelectorAll("[data-project-card]")).toHaveLength(1),
    );
    expect(first.container.querySelector('[data-project-card="quality-checklist"]')).not.toBeNull();
    expect(screen.getByLabelText("Search projects")).toHaveValue("Playwright");
    first.unmount();

    const second = renderApp({ path: "/projects/?q=zzzz", mode: "fixture" });
    expect(
      await screen.findByRole("heading", { name: "No projects match these filters" }),
    ).toBeInTheDocument();
    expect(second.container.querySelectorAll("[data-project-card]")).toHaveLength(0);
    await user.click(screen.getAllByRole("button", { name: "Clear filters" })[0]!);
    await waitFor(() =>
      expect(second.container.querySelectorAll("[data-project-card]")).toHaveLength(3),
    );
  });

  it("shows the honest empty state when no projects are published", async () => {
    const { container } = renderApp({ path: "/projects/", mode: "production" });
    expect(
      await screen.findByRole("heading", { name: "No projects published yet" }),
    ).toBeInTheDocument();
    expect(container.querySelector("[data-project-card]")).toBeNull();
    expect(screen.queryByLabelText("Search projects")).toBeNull();
    expect(screen.getByRole("link", { name: "View résumé" })).toHaveAttribute("href", "/resume/");
  });
});

describe("Skills page filtering and search", () => {
  it("filters skills by category and query and hides empty categories", async () => {
    const user = userEvent.setup();
    const { container } = renderApp({ path: "/skills/", mode: "fixture" });
    await waitFor(() => expect(container.querySelectorAll("[data-skill]")).toHaveLength(12));
    expect(container.querySelectorAll("[data-skill-category]")).toHaveLength(4);

    const testingButton = screen.getByRole("button", { name: "Software testing and QA" });
    await user.click(testingButton);
    expect(testingButton).toHaveAttribute("aria-pressed", "true");
    await waitFor(() =>
      expect(container.querySelectorAll("[data-skill-category]")).toHaveLength(1),
    );
    expect(container.querySelectorAll("[data-skill]")).toHaveLength(3);

    await user.click(screen.getByRole("button", { name: "All categories" }));
    await waitFor(() => expect(container.querySelectorAll("[data-skill]")).toHaveLength(12));

    await user.type(screen.getByLabelText("Search skills"), "Playwright");
    await waitFor(() => expect(container.querySelectorAll("[data-skill]")).toHaveLength(1));
    expect(screen.getByText("Playwright")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Quality Checklist" })).toHaveAttribute(
      "href",
      "/projects/quality-checklist/",
    );

    await user.clear(screen.getByLabelText("Search skills"));
    await user.type(screen.getByLabelText("Search skills"), "no-such-skill");
    expect(
      await screen.findByRole("heading", { name: "No skills match this search" }),
    ).toBeInTheDocument();
    expect(container.querySelectorAll("[data-skill]")).toHaveLength(0);
  });

  it("renders the published production skills catalog", async () => {
    const { container } = renderApp({ path: "/skills/", mode: "production" });
    expect(
      await screen.findByRole("heading", { level: 1, name: "Technical skills" }),
    ).toBeInTheDocument();
    expect(container.querySelectorAll("[data-skill-category]")).toHaveLength(4);
    expect(container.querySelectorAll("[data-skill]")).toHaveLength(21);
    expect(screen.getByLabelText("Search skills")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Testing & QA" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Databases" })).toBeInTheDocument();
  });
});

describe("Journal pagination and filters", () => {
  it("paginates with accessible controls and preserves filters in the URL", async () => {
    const user = userEvent.setup();
    const { container } = renderApp({ path: "/journal/", mode: "fixture" });
    await waitFor(() => expect(container.querySelectorAll("[data-article-card]")).toHaveLength(2));
    expect(screen.getByText("3 articles")).toBeInTheDocument();
    const pagination = screen.getByRole("navigation", { name: "Journal pagination" });
    expect(within(pagination).getByText("1")).toBeInTheDocument();

    await user.click(within(pagination).getByRole("link", { name: "Next page" }));
    await waitFor(() => expect(container.querySelectorAll("[data-article-card]")).toHaveLength(1));
    expect(container.querySelector('[data-article-card="learning-notes"]')).not.toBeNull();
    expect(screen.getByRole("link", { name: "Page 2 of 2" })).toHaveAttribute(
      "aria-current",
      "page",
    );

    await user.click(screen.getByRole("link", { name: "Previous page" }));
    await waitFor(() => expect(container.querySelectorAll("[data-article-card]")).toHaveLength(2));
  });

  it("filters journal articles by search, category, tag, and featured state", async () => {
    const user = userEvent.setup();
    const first = renderApp({ path: "/journal/", mode: "fixture" });
    await within(first.container).findByPlaceholderText("Search articles…");
    await user.type(screen.getByPlaceholderText("Search articles…"), "testing");
    await waitFor(() =>
      expect(first.container.querySelectorAll("[data-article-card]")).toHaveLength(1),
    );
    expect(
      first.container.querySelector('[data-article-card="understanding-software-testing"]'),
    ).not.toBeNull();
    first.unmount();

    const second = renderApp({ path: "/journal/?tag=react", mode: "fixture" });
    await waitFor(() =>
      expect(second.container.querySelectorAll("[data-article-card]")).toHaveLength(1),
    );
    expect(
      second.container.querySelector('[data-article-card="structuring-react-projects"]'),
    ).not.toBeNull();
    second.unmount();

    const third = renderApp({ path: "/journal/", mode: "fixture" });
    await waitFor(() =>
      expect(third.container.querySelectorAll("[data-article-card]")).toHaveLength(2),
    );
    await user.click(screen.getByRole("combobox", { name: "Category" }));
    await user.click(await screen.findByRole("option", { name: "Software engineering" }));
    await waitFor(() =>
      expect(third.container.querySelectorAll("[data-article-card]")).toHaveLength(1),
    );
    expect(
      third.container.querySelector('[data-article-card="structuring-react-projects"]'),
    ).not.toBeNull();
  });
});

describe("Bookshelf filtering", () => {
  it("filters by reading status, favorites, and genre and clears filters", async () => {
    const user = userEvent.setup();
    const { container } = renderApp({ path: "/bookshelf/", mode: "fixture" });
    await waitFor(() => expect(container.querySelectorAll("[data-book-card]")).toHaveLength(2));
    expect(screen.getByText("2 books")).toBeInTheDocument();

    await user.click(screen.getByRole("combobox", { name: "Reading status" }));
    await user.click(await screen.findByRole("option", { name: "Completed" }));
    await waitFor(() => expect(container.querySelectorAll("[data-book-card]")).toHaveLength(1));
    expect(container.querySelector('[data-book-card="the-quiet-workshop"]')).not.toBeNull();
    expect(screen.getByText("1 book")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Clear filters" }));
    await waitFor(() => expect(container.querySelectorAll("[data-book-card]")).toHaveLength(2));

    await user.click(screen.getByRole("combobox", { name: "Reading status" }));
    await user.click(await screen.findByRole("option", { name: "Favorites" }));
    await waitFor(() => expect(container.querySelectorAll("[data-book-card]")).toHaveLength(1));
    expect(container.querySelector('[data-book-card="the-quiet-workshop"]')).not.toBeNull();

    await user.click(screen.getByRole("button", { name: "Clear filters" }));
    await waitFor(() => expect(container.querySelectorAll("[data-book-card]")).toHaveLength(2));

    await user.click(screen.getByRole("combobox", { name: "Genre" }));
    await user.click(await screen.findByRole("option", { name: "Engineering" }));
    await waitFor(() => expect(container.querySelectorAll("[data-book-card]")).toHaveLength(1));
    expect(container.querySelector('[data-book-card="reading-systems"]')).not.toBeNull();
  });

  it("shows the empty state for an impossible filter combination", async () => {
    renderApp({ path: "/bookshelf/?status=want-to-read&genre=Design", mode: "fixture" });
    expect(
      await screen.findByRole("heading", { name: "No books match these filters" }),
    ).toBeInTheDocument();
  });
});
