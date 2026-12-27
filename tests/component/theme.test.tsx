import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { renderApp } from "../helpers/render";

const createMatchMedia = (systemDark: boolean, reducedMotion = false) =>
  vi.fn().mockImplementation((query: string) => ({
    matches: query.includes("prefers-reduced-motion")
      ? reducedMotion
      : query.includes("prefers-color-scheme: dark")
        ? systemDark
        : false,
    media: query,
    onchange: null,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }));

const originalMatchMedia = window.matchMedia;

afterEach(() => {
  window.matchMedia = originalMatchMedia;
  Reflect.deleteProperty(document, "startViewTransition");
});

describe("theme switcher and persistence", () => {
  it("uses the system preference on a first visit, stores it, and toggles between light and dark across remounts", async () => {
    window.matchMedia = createMatchMedia(false) as unknown as typeof window.matchMedia;
    const user = userEvent.setup();
    const first = renderApp({ path: "/", mode: "production" });

    const toggle = await screen.findByRole("button", { name: "Switch to dark theme" });
    await waitFor(() => expect(window.localStorage.getItem("zahra-theme")).toBe("light"));
    expect(document.documentElement).not.toHaveClass("dark");
    expect(screen.queryByRole("button", { name: /System|^Light$|^Dark$/ })).toBeNull();

    await user.click(toggle);
    await waitFor(() => expect(document.documentElement).toHaveClass("dark"));
    expect(window.localStorage.getItem("zahra-theme")).toBe("dark");
    expect(screen.getByRole("button", { name: "Switch to light theme" })).toHaveAttribute(
      "data-theme-current",
      "dark",
    );

    first.unmount();
    document.documentElement.className = "";
    window.matchMedia = createMatchMedia(false) as unknown as typeof window.matchMedia;
    renderApp({ path: "/", mode: "production" });
    const secondToggle = await screen.findByRole("button", { name: "Switch to light theme" });
    await waitFor(() => expect(document.documentElement).toHaveClass("dark"));
    expect(secondToggle).toHaveAttribute("data-theme-current", "dark");
    expect(window.localStorage.getItem("zahra-theme")).toBe("dark");
  });

  it("detects a dark system preference on the first visit and lets the user switch to light", async () => {
    window.matchMedia = createMatchMedia(true) as unknown as typeof window.matchMedia;
    const user = userEvent.setup();
    renderApp({ path: "/", mode: "production" });

    const toggle = await screen.findByRole("button", { name: "Switch to light theme" });
    await waitFor(() => expect(document.documentElement).toHaveClass("dark"));
    expect(window.localStorage.getItem("zahra-theme")).toBe("dark");

    await user.click(toggle);
    await waitFor(() => expect(document.documentElement).not.toHaveClass("dark"));
    expect(window.localStorage.getItem("zahra-theme")).toBe("light");
    expect(screen.getByRole("button", { name: "Switch to dark theme" })).toHaveAttribute(
      "data-theme-current",
      "light",
    );
  });

  it("uses a view transition cross-fade for theme toggles when supported", async () => {
    window.matchMedia = createMatchMedia(false) as unknown as typeof window.matchMedia;
    let finishTransition: (() => void) | undefined;
    const finished = new Promise<void>((resolve) => {
      finishTransition = resolve;
    });
    const startViewTransition = vi.fn((update: () => void) => {
      update();
      return { finished };
    });
    Object.defineProperty(document, "startViewTransition", {
      configurable: true,
      writable: true,
      value: startViewTransition,
    });
    const user = userEvent.setup();
    renderApp({ path: "/", mode: "production" });

    await user.click(await screen.findByRole("button", { name: "Switch to dark theme" }));
    expect(startViewTransition).toHaveBeenCalledTimes(1);
    expect(document.documentElement).toHaveClass("dark", "theme-view-transition");
    expect(window.localStorage.getItem("zahra-theme")).toBe("dark");

    finishTransition?.();
    await waitFor(() => expect(document.documentElement).not.toHaveClass("theme-view-transition"));
  });

  it("skips view transitions when reduced motion is requested", async () => {
    window.matchMedia = createMatchMedia(true, true) as unknown as typeof window.matchMedia;
    const startViewTransition = vi.fn();
    Object.defineProperty(document, "startViewTransition", {
      configurable: true,
      writable: true,
      value: startViewTransition,
    });
    const user = userEvent.setup();
    renderApp({ path: "/", mode: "production" });

    await user.click(await screen.findByRole("button", { name: "Switch to light theme" }));
    await waitFor(() => expect(document.documentElement).not.toHaveClass("dark"));
    expect(startViewTransition).not.toHaveBeenCalled();
    expect(document.documentElement).not.toHaveClass("theme-view-transition");
  });

  it("toggles and persists theme choices from the mobile navigation sheet", async () => {
    window.matchMedia = createMatchMedia(false) as unknown as typeof window.matchMedia;
    const user = userEvent.setup();
    renderApp({ path: "/", mode: "production" });
    await user.click(screen.getByRole("button", { name: "Open navigation menu" }));
    const dialog = await screen.findByRole("dialog");
    const toggle = within(dialog).getByRole("button", { name: "Switch to dark theme" });
    await user.click(toggle);
    await waitFor(() => expect(document.documentElement).toHaveClass("dark"));
    expect(window.localStorage.getItem("zahra-theme")).toBe("dark");
    expect(
      within(dialog).getByRole("button", { name: "Switch to light theme" }),
    ).toBeInTheDocument();
  });
});
