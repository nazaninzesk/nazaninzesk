import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { renderApp } from "../helpers/render";

describe("header, primary navigation, and footer", () => {
  it("renders the production header without logo, portrait, or disabled features, with approved social links", () => {
    const { container } = renderApp({ path: "/", mode: "production" });
    const header = screen.getByRole("banner");
    const brand = header.querySelector('[data-brand-name="true"]');
    expect(brand).toHaveTextContent("Zahra Eskandari");
    expect(brand?.querySelector("img")).toBeNull();

    const nav = within(header).getByRole("navigation", { name: "Primary navigation" });
    expect(within(nav).getByRole("link", { name: "Home" })).toHaveAttribute("aria-current", "page");
    expect(within(nav).getByRole("link", { name: "Home" })).toHaveAttribute("href", "/");
    expect(within(nav).getByRole("link", { name: "About" })).toHaveAttribute("href", "/about/");
    expect(within(nav).getByRole("link", { name: "Projects" })).toHaveAttribute(
      "href",
      "/projects/",
    );
    expect(within(nav).queryByRole("link", { name: "Journal" })).toBeNull();
    expect(within(header).getByRole("link", { name: "Resume" })).toHaveAttribute(
      "href",
      "/resume/",
    );
    expect(screen.queryByRole("link", { name: "Journal" })).toBeNull();
    expect(screen.queryByRole("link", { name: "Bookshelf" })).toBeNull();
    expect(screen.queryByRole("link", { name: "Beyond Code" })).toBeNull();
    expect(container.querySelector("[data-portrait-image]")).toBeNull();
    expect(container.querySelector('[data-social="github"]')).toHaveAttribute(
      "href",
      "https://github.com/nazaninzesk",
    );
    expect(container.querySelector('[data-social="email"]')).toHaveAttribute(
      "href",
      "mailto:nazaninzesk@gmail.com",
    );
    expect(container.querySelector("[data-search-trigger]")).toBeNull();
    expect(screen.queryByText("Open to conversations")).toBeNull();

    const heroBackground = container.querySelector(".hero-backdrop-img");
    expect(heroBackground).toHaveAttribute("src", "/images/hero/hero-background-2000.webp");

    const footer = screen.getByRole("contentinfo");
    expect(footer.querySelector('[data-brand-name="true"]')?.querySelector("img")).toBeNull();
    expect(within(footer).getByRole("link", { name: "About" })).toHaveAttribute("href", "/about/");
    expect(within(footer).getByRole("link", { name: "Privacy policy" })).toHaveAttribute(
      "href",
      "/privacy/",
    );
    expect(within(footer).getByRole("link", { name: /GitHub/ })).toHaveAttribute(
      "href",
      "https://github.com/nazaninzesk",
    );
    expect(
      within(footer).getByText(/© \d{4} Zahra Eskandari\. All rights reserved\./),
    ).toBeInTheDocument();
  });

  it("shows fixture-only navigation, controls, and configured links without a logo", () => {
    renderApp({ path: "/", mode: "fixture" });
    const header = screen.getByRole("banner");
    const nav = within(header).getByRole("navigation", { name: "Primary navigation" });
    expect(within(nav).getByRole("link", { name: "Journal" })).toHaveAttribute("href", "/journal/");
    expect(
      within(header).getByRole("button", { name: "Open navigation menu" }),
    ).toBeInTheDocument();
    expect(
      within(header).getByRole("button", { name: /Switch to (dark|light) theme/ }),
    ).toBeInTheDocument();
    expect(within(header).getByRole("button", { name: /Choose language/ })).toBeInTheDocument();
    expect(
      screen.getByRole("contentinfo").querySelector('[data-brand-name="true"] img'),
    ).toBeNull();
    expect(document.querySelector('[data-social="github"]')).toBeInTheDocument();
  });

  it("opens the accessible mobile sheet, shows all links and controls, and closes after navigation", async () => {
    const user = userEvent.setup();
    renderApp({ path: "/", mode: "fixture" });
    const trigger = screen.getByRole("button", { name: "Open navigation menu" });
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    await user.click(trigger);

    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByRole("heading", { name: "Navigation" })).toBeInTheDocument();
    const mobileNav = within(dialog).getByRole("navigation", { name: "Primary navigation" });
    expect(within(mobileNav).getByRole("link", { name: "Home" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(within(mobileNav).getByRole("link", { name: "About" })).toHaveAttribute(
      "href",
      "/about/",
    );
    expect(within(mobileNav).getByRole("link", { name: "Projects" })).toHaveAttribute(
      "href",
      "/projects/",
    );
    expect(within(mobileNav).getByRole("link", { name: "Career" })).toHaveAttribute(
      "href",
      "/career/",
    );
    expect(within(mobileNav).getByRole("link", { name: "Experience" })).toHaveAttribute(
      "href",
      "/experience/",
    );
    expect(within(mobileNav).getByRole("link", { name: "Education" })).toHaveAttribute(
      "href",
      "/education/",
    );
    expect(within(mobileNav).getByRole("link", { name: "Technical skills" })).toHaveAttribute(
      "href",
      "/skills/",
    );
    expect(within(mobileNav).getByRole("link", { name: "Journal" })).toHaveAttribute(
      "href",
      "/journal/",
    );
    expect(within(mobileNav).getByRole("link", { name: "Contact" })).toHaveAttribute(
      "href",
      "/contact/",
    );
    expect(
      within(dialog).getByRole("button", { name: /Switch to (dark|light) theme/ }),
    ).toBeInTheDocument();
    expect(within(dialog).getByRole("group", { name: "Choose language" })).toBeInTheDocument();
    expect(within(dialog).getByRole("link", { name: "Resume" })).toHaveAttribute(
      "href",
      "/resume/",
    );
    expect(
      within(dialog).getByRole("button", { name: "Close navigation menu" }),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByRole("link", { name: "GitHub (opens in a new tab)" }),
    ).toHaveAttribute("target", "_blank");

    await user.click(within(mobileNav).getByRole("link", { name: "About" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(await screen.findByRole("heading", { level: 1, name: "About" })).toBeInTheDocument();
    expect(document.documentElement).toHaveAttribute("dir", "ltr");

    // Opening again and using the close button restores the page.
    await user.click(screen.getByRole("button", { name: "Open navigation menu" }));
    const reopened = await screen.findByRole("dialog");
    expect(within(reopened).getByRole("link", { name: "About" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    await user.click(within(reopened).getByRole("button", { name: "Close navigation menu" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it("supports the Career dropdown and client-side navigation with active route state", async () => {
    const user = userEvent.setup();
    renderApp({ path: "/", mode: "fixture" });
    const header = screen.getByRole("banner");
    const nav = within(header).getByRole("navigation", { name: "Primary navigation" });

    await user.click(within(nav).getByRole("link", { name: "Projects" }));
    expect(await screen.findByRole("heading", { level: 1, name: "Projects" })).toBeInTheDocument();
    expect(within(nav).getByRole("link", { name: "Projects" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(within(nav).getByRole("link", { name: "Home" })).not.toHaveAttribute("aria-current");
    expect(await screen.findByText("3 projects")).toBeInTheDocument();

    const careerTrigger = within(nav).getByRole("button", { name: /Career/ });
    await user.click(careerTrigger);
    const experienceLink = await within(nav).findByRole("link", { name: "Experience" });
    expect(experienceLink).toHaveAttribute("href", "/experience/");
    expect(within(nav).getByRole("link", { name: "Education" })).toHaveAttribute(
      "href",
      "/education/",
    );
    expect(within(nav).getByRole("link", { name: "Technical skills" })).toHaveAttribute(
      "href",
      "/skills/",
    );
    expect(within(nav).getByRole("link", { name: "Career overview" })).toHaveAttribute(
      "href",
      "/career/",
    );
    await user.click(experienceLink);
    expect(
      await screen.findByRole("heading", { level: 1, name: "Experience" }),
    ).toBeInTheDocument();
    await waitFor(() => expect(careerTrigger).toHaveAttribute("aria-expanded", "false"));
  });

  it("navigates to the Career page from the Career link and opens the career menu from its chevron button", async () => {
    const user = userEvent.setup();
    renderApp({ path: "/", mode: "production" });
    const header = screen.getByRole("banner");
    const nav = within(header).getByRole("navigation", { name: "Primary navigation" });
    const careerLink = within(nav).getByRole("link", { name: "Career" });
    const careerMenu = within(nav).getByRole("button", { name: "Career menu" });

    expect(careerLink).toHaveAttribute("href", "/career/");
    expect(careerMenu).toHaveAttribute("aria-expanded", "false");
    expect(within(nav).queryByRole("link", { name: "Experience" })).toBeNull();

    await user.click(careerLink);
    expect(
      await screen.findByRole("heading", { level: 1, name: "Career overview" }),
    ).toBeInTheDocument();
    expect(within(nav).getByRole("link", { name: "Career" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(within(nav).queryByRole("link", { name: "Experience" })).toBeNull();

    await user.click(careerMenu);
    await waitFor(() => expect(careerMenu).toHaveAttribute("aria-expanded", "true"));
    expect(within(nav).getByRole("link", { name: "Experience" })).toHaveAttribute(
      "href",
      "/experience/",
    );
    await user.click(within(nav).getByRole("link", { name: "Technical skills" }));
    expect(
      await screen.findByRole("heading", { level: 1, name: "Technical skills" }),
    ).toBeInTheDocument();
    await waitFor(() => expect(careerMenu).toHaveAttribute("aria-expanded", "false"));
  });

  it("opens the Career dropdown on hover and keeps it closed after clicking Contact", async () => {
    const user = userEvent.setup();
    renderApp({ path: "/", mode: "production" });
    const header = screen.getByRole("banner");
    const nav = within(header).getByRole("navigation", { name: "Primary navigation" });
    const careerTrigger = within(nav).getByRole("button", { name: /Career/ });
    const contactLink = within(nav).getByRole("link", { name: "Contact" });

    expect(careerTrigger).toHaveAttribute("aria-expanded", "false");
    await user.hover(careerTrigger);
    await waitFor(() => expect(careerTrigger).toHaveAttribute("aria-expanded", "true"));
    expect(within(nav).getByRole("link", { name: "Experience" })).toBeInTheDocument();

    await user.hover(contactLink);
    await waitFor(() => expect(careerTrigger).toHaveAttribute("aria-expanded", "false"));
    await user.click(contactLink);
    expect(
      await screen.findByRole("heading", { level: 1, name: "Let’s connect" }),
    ).toBeInTheDocument();
    await waitFor(() => expect(careerTrigger).toHaveAttribute("aria-expanded", "false"));
    expect(within(nav).queryByRole("link", { name: "Experience" })).toBeNull();
  });

  it("hides the Journal navigation automatically when no articles are published", () => {
    renderApp({ path: "/", mode: "production" });
    expect(screen.queryByRole("link", { name: "Journal" })).toBeNull();
    renderApp({ path: "/", mode: "fixture" });
  });
});
