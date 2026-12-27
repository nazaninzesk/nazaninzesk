import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach, vi } from "vitest";

const isDom = typeof window !== "undefined" && typeof document !== "undefined";

if (isDom) {
  class ResizeObserverStub {
    observe(): void {}
    unobserve(): void {}
    disconnect(): void {}
  }

  class IntersectionObserverStub {
    private readonly callback: IntersectionObserverCallback;
    root = null;
    rootMargin = "";
    thresholds = [0];
    constructor(callback: IntersectionObserverCallback) {
      this.callback = callback;
    }
    observe(target: Element): void {
      this.callback(
        [{ isIntersecting: true, target } as IntersectionObserverEntry],
        this as unknown as IntersectionObserver,
      );
    }
    unobserve(): void {}
    disconnect(): void {}
    takeRecords(): IntersectionObserverEntry[] {
      return [];
    }
  }

  const createMatchMedia = (prefersDark: boolean) =>
    vi.fn().mockImplementation((query: string) => ({
      matches: query.includes("prefers-color-scheme: dark") ? prefersDark : false,
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }));

  Object.defineProperty(window, "matchMedia", {
    writable: true,
    value: createMatchMedia(false),
  });
  Object.defineProperty(window, "IntersectionObserver", {
    writable: true,
    value: IntersectionObserverStub,
  });
  Object.defineProperty(window, "ResizeObserver", {
    writable: true,
    value: ResizeObserverStub,
  });
  Object.defineProperty(globalThis, "IntersectionObserver", {
    writable: true,
    value: IntersectionObserverStub,
  });
  Object.defineProperty(globalThis, "ResizeObserver", {
    writable: true,
    value: ResizeObserverStub,
  });
  Object.defineProperty(window, "scrollTo", { writable: true, value: vi.fn() });
  Object.defineProperty(window, "print", { writable: true, value: vi.fn() });
  if (!Element.prototype.scrollIntoView) {
    Object.defineProperty(Element.prototype, "scrollIntoView", { writable: true, value: vi.fn() });
  }
  Object.defineProperty(Element.prototype, "hasPointerCapture", {
    writable: true,
    value: vi.fn(() => false),
  });
  Object.defineProperty(Element.prototype, "setPointerCapture", { writable: true, value: vi.fn() });
  Object.defineProperty(Element.prototype, "releasePointerCapture", {
    writable: true,
    value: vi.fn(),
  });
}

afterEach(() => {
  if (!isDom) return;
  cleanup();
  document.documentElement.className = "";
  document.documentElement.removeAttribute("style");
  document.body.removeAttribute("style");
  window.localStorage.clear();
});
