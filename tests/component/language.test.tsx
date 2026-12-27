import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { renderApp } from "../helpers/render";

describe("language switcher, translations, and RTL", () => {
  it("preserves a translated project page when switching to Persian", async () => {
    const user = userEvent.setup();
    renderApp({ path: "/projects/focus-board/", mode: "fixture" });
    expect(
      await screen.findByRole("heading", { level: 1, name: "Focus Board" }),
    ).toBeInTheDocument();
    expect(document.documentElement).toHaveAttribute("lang", "en");
    expect(document.documentElement).toHaveAttribute("dir", "ltr");

    await user.click(screen.getByRole("button", { name: /Choose language/ }));
    const persianItem = await screen.findByRole("menuitem", { name: /فارسی/ });
    await user.click(persianItem);
    expect(
      await screen.findByRole("heading", { level: 1, name: "تخته تمرکز" }),
    ).toBeInTheDocument();
    await waitFor(() => expect(document.documentElement).toHaveAttribute("lang", "fa"));
    expect(document.documentElement).toHaveAttribute("dir", "rtl");
    expect(screen.getByRole("banner").querySelector('[data-brand-name="true"]')).toHaveTextContent(
      "زهرا اسکندری",
    );
    expect(screen.getByRole("navigation", { name: "ناوبری اصلی" })).toBeInTheDocument();
  });

  it("falls back to the localized home page when no translation exists", async () => {
    const user = userEvent.setup();
    renderApp({ path: "/projects/campus-notes/", mode: "fixture" });
    expect(
      await screen.findByRole("heading", { level: 1, name: "Campus Notes" }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Choose language/ }));
    await user.click(await screen.findByRole("menuitem", { name: /فارسی/ }));
    expect(
      await screen.findByRole("heading", { level: 1, name: "زهرا اسکندری" }),
    ).toBeInTheDocument();
    await waitFor(() => expect(document.documentElement).toHaveAttribute("dir", "rtl"));
    expect(screen.queryByRole("heading", { level: 1, name: "Campus Notes" })).toBeNull();
  });

  it("switches from Persian back to English while preserving the equivalent page", async () => {
    const user = userEvent.setup();
    renderApp({ path: "/fa/about/", mode: "fixture" });
    expect(await screen.findByRole("heading", { level: 1, name: "درباره من" })).toBeInTheDocument();
    await waitFor(() => expect(document.documentElement).toHaveAttribute("lang", "fa"));
    expect(document.documentElement).toHaveAttribute("dir", "rtl");
    expect(screen.getByRole("button", { name: /انتخاب زبان/ })).toHaveTextContent("فا");

    await user.click(screen.getByRole("button", { name: /انتخاب زبان/ }));
    await user.click(await screen.findByRole("menuitem", { name: /English/ }));
    expect(await screen.findByRole("heading", { level: 1, name: "About" })).toBeInTheDocument();
    await waitFor(() => expect(document.documentElement).toHaveAttribute("lang", "en"));
    expect(document.documentElement).toHaveAttribute("dir", "ltr");
  });

  it("switches language from the mobile sheet and closes it", async () => {
    const user = userEvent.setup();
    renderApp({ path: "/about/", mode: "fixture" });
    await user.click(screen.getByRole("button", { name: "Open navigation menu" }));
    const dialog = await screen.findByRole("dialog");
    await user.click(screen.getByRole("link", { name: "فارسی" }));
    expect(await screen.findByRole("heading", { level: 1, name: "درباره من" })).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(dialog).not.toBeInTheDocument();
  });
});
