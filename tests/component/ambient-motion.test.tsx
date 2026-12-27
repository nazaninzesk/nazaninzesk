import { act, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  AMBIENT_MOTION_STORAGE_KEY,
  SNOW_ACCUMULATION_INTERVAL_MS,
  SNOWMAN_ACCUMULATION_THRESHOLD,
} from "@/lib/ambient-motion";
import { renderApp } from "../helpers/render";

const originalMatchMedia = window.matchMedia;

afterEach(() => {
  window.matchMedia = originalMatchMedia;
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("seasonal ambient background and footer control", () => {
  it("renders a seasonal ambient layer and pauses/resumes it persistently from the footer", async () => {
    const user = userEvent.setup();
    const first = renderApp({ path: "/", mode: "production" });

    const toggle = await screen.findByRole("switch", { name: "Background animation" });
    await waitFor(() => expect(toggle).toHaveAttribute("aria-checked", "true"));
    const layer = document.querySelector("[data-ambient-layer]");
    expect(layer).not.toBeNull();
    expect(layer).toHaveAttribute("aria-hidden", "true");
    expect(layer?.getAttribute("data-season")).toMatch(/^(spring|summer|autumn|winter)$/);
    expect(layer?.getAttribute("data-phase")).toMatch(/^(day|night)$/);
    expect(layer?.getAttribute("data-hemisphere")).toMatch(/^(northern|southern)$/);
    expect(layer?.querySelectorAll(".ambient-particle").length ?? 0).toBeGreaterThan(5);

    await user.click(toggle);
    await waitFor(() => expect(toggle).toHaveAttribute("aria-checked", "false"));
    expect(window.localStorage.getItem(AMBIENT_MOTION_STORAGE_KEY)).toBe("off");
    expect(document.querySelector("[data-ambient-layer]")).toBeNull();

    first.unmount();
    renderApp({ path: "/", mode: "production" });
    const second = await screen.findByRole("switch", { name: "Background animation" });
    await waitFor(() => expect(second).toHaveAttribute("aria-checked", "false"));
    expect(document.querySelector("[data-ambient-layer]")).toBeNull();

    await user.click(second);
    await waitFor(() => expect(second).toHaveAttribute("aria-checked", "true"));
    expect(window.localStorage.getItem(AMBIENT_MOTION_STORAGE_KEY)).toBe("on");
    expect(document.querySelector("[data-ambient-layer]")).not.toBeNull();
  });

  it("renders distinct snowflake SVGs and accumulates winter snow into a snowman over time", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 0, 15, 12, 0, 0));
    vi.spyOn(Intl.DateTimeFormat.prototype, "resolvedOptions").mockReturnValue({
      timeZone: "Asia/Tehran",
    } as ReturnType<Intl.DateTimeFormat["resolvedOptions"]>);

    renderApp({ path: "/", mode: "production" });
    const layer = document.querySelector("[data-ambient-layer]");
    expect(layer).toHaveAttribute("data-season", "winter");
    expect(layer?.querySelectorAll(".ambient-particle--snow svg.ambient-snowflake").length).toBe(
      24,
    );
    expect(document.querySelector("[data-ambient-snow-ground]")).toBeNull();
    expect(document.querySelector("[data-ambient-snowman]")).toBeNull();

    act(() => {
      vi.advanceTimersByTime(SNOW_ACCUMULATION_INTERVAL_MS * 10);
    });
    const ground = document.querySelector("[data-ambient-snow-ground]");
    expect(ground).toHaveAttribute("data-snow-level", "10");
    expect(ground).toHaveAttribute("data-ambient-snow-ground", "true");
    expect(document.querySelector("[data-ambient-snowman]")).toBeNull();

    act(() => {
      vi.advanceTimersByTime(SNOW_ACCUMULATION_INTERVAL_MS * (SNOWMAN_ACCUMULATION_THRESHOLD - 10));
    });
    expect(document.querySelector("[data-ambient-snow-ground]")).toHaveAttribute(
      "data-snow-level",
      String(SNOWMAN_ACCUMULATION_THRESHOLD),
    );
    expect(document.querySelector("[data-ambient-snowman]")).not.toBeNull();
    expect(document.querySelector("[data-ambient-snowman] svg.ambient-snowman")).not.toBeNull();
  });

  it("disables ambient motion and the footer switch when reduced motion is preferred", async () => {
    window.matchMedia = vi.fn().mockImplementation((query: string) => ({
      matches: query.includes("prefers-reduced-motion"),
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })) as unknown as typeof window.matchMedia;

    renderApp({ path: "/", mode: "production" });
    const toggle = await screen.findByRole("switch", { name: "Background animation" });
    await waitFor(() => expect(toggle).toBeDisabled());
    expect(toggle).toHaveAttribute("aria-checked", "false");
    expect(document.querySelector("[data-ambient-layer]")).toBeNull();
    expect(window.localStorage.getItem(AMBIENT_MOTION_STORAGE_KEY)).toBeNull();
  });

  it("localizes the footer ambient switch in Persian", async () => {
    renderApp({ path: "/fa/", mode: "production" });
    expect(await screen.findByRole("switch", { name: "انیمیشن پس‌زمینه" })).toBeInTheDocument();
  });
});
