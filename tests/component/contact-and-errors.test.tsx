import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ErrorBoundary } from "@/app/ErrorBoundary";
import { getTestContent } from "../helpers/content";
import { render, screen as rtlScreen } from "@testing-library/react";
import { renderApp } from "../helpers/render";

describe("contact page and optional form", () => {
  it("shows only the configured contact channels on the production contact page without fake links or forms", async () => {
    const { container } = renderApp({ path: "/contact/", mode: "production" });
    expect(
      await screen.findByRole("heading", { level: 1, name: "Let’s connect" }),
    ).toBeInTheDocument();
    await waitFor(() =>
      expect(container.querySelectorAll("[data-contact-channel]")).toHaveLength(2),
    );
    const email = container.querySelector('[data-contact-channel="email"]');
    expect(email).toHaveAttribute("href", "mailto:nazaninzesk@gmail.com");
    const github = container.querySelector('[data-contact-channel="github"]');
    expect(github).toHaveAttribute("href", "https://github.com/nazaninzesk");
    expect(github).toHaveAttribute("target", "_blank");
    expect(github).toHaveAttribute("rel", "noopener noreferrer");
    expect(container.querySelector('[data-contact-channel="linkedin"]')).toBeNull();
    expect(container.querySelector("[data-contact-form]")).toBeNull();
    expect(screen.getByText(/A contact form is not enabled on this site/)).toBeInTheDocument();
  });

  it("shows only configured contact channels in fixture mode and keeps the form disabled", async () => {
    const { container } = renderApp({ path: "/contact/", mode: "fixture" });
    await waitFor(() =>
      expect(container.querySelectorAll("[data-contact-channel]")).toHaveLength(3),
    );
    const email = container.querySelector('[data-contact-channel="email"]');
    expect(email).toHaveAttribute("href", "mailto:fixture@example.com");
    const github = container.querySelector('[data-contact-channel="github"]');
    expect(github).toHaveAttribute("href", "https://example.com/fixture-github");
    expect(github).toHaveAttribute("target", "_blank");
    expect(github).toHaveAttribute("rel", "noopener noreferrer");
    const linkedin = container.querySelector('[data-contact-channel="linkedin"]');
    expect(linkedin).toHaveAttribute("href", "https://example.com/fixture-linkedin");
    expect(container.querySelector("[data-contact-form]")).toBeNull();
    expect(screen.getByText(/A contact form is not enabled on this site/)).toBeInTheDocument();
    expect(screen.getByText(/Open to conversations/)).toBeInTheDocument();
  });

  it("validates and submits an explicitly configured external form without faking success", async () => {
    const fixture = getTestContent("fixture");
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ ok: true }),
    });
    vi.stubGlobal("fetch", fetchMock);
    try {
      const user = userEvent.setup();
      const { container } = renderApp({
        path: "/contact/",
        mode: "fixture",
        overrides: {
          features: { ...fixture.features, contactForm: true },
          site: {
            ...fixture.site,
            contactForm: {
              providerName: "Fixture Forms",
              endpoint: "https://forms.example.com/submit",
            },
          },
        },
      });
      await waitFor(() => expect(container.querySelector("[data-contact-form]")).not.toBeNull());
      expect(screen.getByText(/Fixture Forms/)).toBeInTheDocument();
      const form = container.querySelector<HTMLFormElement>("[data-contact-form]")!;

      await user.click(within(form).getByRole("button", { name: "Send message" }));
      expect(await within(form).findByRole("alert")).toHaveTextContent(
        "Please complete every field.",
      );
      expect(fetchMock).not.toHaveBeenCalled();

      await user.type(within(form).getByLabelText("Name"), "Test Visitor");
      await user.type(within(form).getByLabelText("Email"), "visitor@example.com");
      await user.type(within(form).getByLabelText("Message"), "Hello from the test suite.");
      await user.click(within(form).getByRole("button", { name: "Send message" }));

      expect(await screen.findByText(/Your message was sent\./)).toBeInTheDocument();
      expect(fetchMock).toHaveBeenCalledTimes(1);
      const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
      expect(url).toBe("https://forms.example.com/submit");
      expect(init.method).toBe("POST");
      expect(JSON.parse(String(init.body))).toEqual({
        name: "Test Visitor",
        email: "visitor@example.com",
        message: "Hello from the test suite.",
      });
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("shows a real error and never a success state when the form provider fails", async () => {
    const fixture = getTestContent("fixture");
    const fetchMock = vi.fn().mockResolvedValue({
      ok: false,
      status: 500,
      json: async () => ({ error: "Provider unavailable" }),
    });
    vi.stubGlobal("fetch", fetchMock);
    try {
      const user = userEvent.setup();
      const { container } = renderApp({
        path: "/contact/",
        mode: "fixture",
        overrides: {
          features: { ...fixture.features, contactForm: true },
          site: {
            ...fixture.site,
            contactForm: {
              providerName: "Fixture Forms",
              endpoint: "https://forms.example.com/submit",
            },
          },
        },
      });
      await waitFor(() => expect(container.querySelector("[data-contact-form]")).not.toBeNull());
      const form = container.querySelector<HTMLFormElement>("[data-contact-form]")!;
      await user.type(within(form).getByLabelText("Name"), "Test Visitor");
      await user.type(within(form).getByLabelText("Email"), "visitor@example.com");
      await user.type(within(form).getByLabelText("Message"), "Hello again.");
      await user.click(within(form).getByRole("button", { name: "Send message" }));
      expect(await within(form).findByRole("alert")).toHaveTextContent(
        "Your message could not be sent. Please try again or use email instead.",
      );
      expect(within(form).queryByRole("status")).toBeNull();
      expect(fetchMock).toHaveBeenCalledTimes(1);
    } finally {
      vi.unstubAllGlobals();
    }
  });
});

describe("resume page and error handling", () => {
  it("renders the honest web resume without an unverified PDF download", async () => {
    const user = userEvent.setup();
    const printSpy = vi.spyOn(window, "print").mockImplementation(() => undefined);
    const { container } = renderApp({ path: "/resume/", mode: "production" });
    expect(
      await screen.findByRole("heading", { level: 1, name: "Zahra Eskandari" }),
    ).toBeInTheDocument();
    expect(screen.getAllByText("Software Developer & QA Engineer").length).toBeGreaterThanOrEqual(
      1,
    );
    expect(screen.getByRole("heading", { name: "Professional summary" })).toBeInTheDocument();
    expect(
      screen.getByText(/A separate PDF résumé has not been published yet/),
    ).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /Download résumé/ })).toBeNull();
    expect(screen.queryByText(/Experience, education, and skill entries will appear/)).toBeNull();
    for (const section of ["Experience", "Education", "Skills", "Languages"]) {
      expect(screen.getByRole("heading", { name: section })).toBeInTheDocument();
    }
    expect(container.querySelectorAll("[data-resume-experience]")).toHaveLength(2);
    expect(container.querySelectorAll("[data-resume-education]")).toHaveLength(1);
    expect(screen.getByText("nazaninzesk@gmail.com")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Print / Save as PDF" }));
    expect(printSpy).toHaveBeenCalledTimes(1);
    printSpy.mockRestore();
  });

  it("renders every fixture resume section from published content", async () => {
    const { container } = renderApp({ path: "/resume/", mode: "fixture" });
    await waitFor(() => expect(container.querySelector("[data-resume-paper]")).not.toBeNull());
    const headings = screen
      .getAllByRole("heading", { level: 2 })
      .map((heading) => heading.textContent);
    expect(headings).toEqual(
      expect.arrayContaining([
        "Professional summary",
        "Experience",
        "Selected projects",
        "Education",
        "Skills",
        "Certifications",
        "Languages",
      ]),
    );
    expect(container.querySelectorAll("[data-resume-experience]")).toHaveLength(3);
    expect(container.querySelectorAll("[data-resume-project]")).toHaveLength(3);
    expect(container.querySelectorAll("[data-resume-education]")).toHaveLength(1);
    expect(screen.getByText(/Native|زبان مادری/)).toBeInTheDocument();
    expect(screen.getByText("fixture@example.com")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Download résumé/ })).toHaveAttribute(
      "href",
      "/documents/fixture-resume.pdf",
    );
    expect(screen.getByRole("link", { name: /Download résumé/ })).toHaveAttribute("download");
  });

  it("returns an accessible not-found page for disabled feature routes", async () => {
    const first = renderApp({ path: "/journal/", mode: "production" });
    expect(
      await screen.findByRole("heading", { level: 1, name: "This page has wandered off." }),
    ).toBeInTheDocument();
    expect(document.querySelector('meta[name="robots"]')?.getAttribute("content")).toBe(
      "noindex, nofollow",
    );
    expect(screen.getByRole("link", { name: "Back to homepage" })).toHaveAttribute("href", "/");
    first.unmount();

    const second = renderApp({ path: "/bookshelf/", mode: "production" });
    expect(
      await screen.findByRole("heading", { level: 1, name: "This page has wandered off." }),
    ).toBeInTheDocument();
    second.unmount();

    renderApp({ path: "/beyond-code/", mode: "production" });
    expect(
      await screen.findByRole("heading", { level: 1, name: "This page has wandered off." }),
    ).toBeInTheDocument();
  });

  it("catches render errors and recovers through its fallback reset action", async () => {
    const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => undefined);
    let shouldThrow = true;
    const Bomb = () => {
      if (shouldThrow) throw new Error("Boom");
      return <p>Recovered content</p>;
    };
    const user = userEvent.setup();
    render(
      <ErrorBoundary
        fallback={(reset) => (
          <div>
            <p>Fallback UI</p>
            <button type="button" onClick={reset}>
              Try again
            </button>
          </div>
        )}
      >
        <Bomb />
      </ErrorBoundary>,
    );
    expect(rtlScreen.getByText("Fallback UI")).toBeInTheDocument();
    shouldThrow = false;
    await user.click(rtlScreen.getByRole("button", { name: "Try again" }));
    expect(rtlScreen.getByText("Recovered content")).toBeInTheDocument();
    consoleSpy.mockRestore();
  });
});
