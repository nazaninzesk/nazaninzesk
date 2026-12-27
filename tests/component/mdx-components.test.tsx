import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { I18nextProvider } from "react-i18next";
import { MemoryRouter } from "react-router";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import {
  BentoGrid,
  Callout,
  Details,
  ExternalLink,
  InterestCard,
  Note,
  Quote,
  References,
  TechnologyBadge,
  Timeline,
  Warning,
} from "@/components/mdx/ContentBlocks";
import { CodeBlock } from "@/components/mdx/CodeBlock";
import { CodeTabs } from "@/components/mdx/CodeTabs";
import { DownloadLink, Figure, Gallery, MdxImage, VideoEmbed } from "@/components/mdx/Media";
import { Reveal } from "@/components/common/Reveal";
import { createI18n } from "@/lib/i18n";

const renderMdx = (ui: ReactNode) =>
  render(
    <MemoryRouter>
      <I18nextProvider i18n={createI18n("en")}>{ui}</I18nextProvider>
    </MemoryRouter>,
  );

const setClipboard = () => {
  const writeText = vi.fn().mockResolvedValue(undefined);
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value: { writeText },
  });
  return writeText;
};

describe("reusable MDX content blocks", () => {
  it("renders callout variants with accessible icons and default titles", () => {
    const { container } = renderMdx(
      <div>
        <Callout variant="tip" title="Custom title">
          <p>Tip body</p>
        </Callout>
        <Note>Note body</Note>
        <Warning>Warning body</Warning>
      </div>,
    );
    const callouts = container.querySelectorAll("[data-callout]");
    expect(callouts).toHaveLength(3);
    expect(callouts[0]).toHaveAttribute("data-variant", "tip");
    expect(screen.getByText("Custom title")).toBeInTheDocument();
    expect(screen.getByText("Tip body")).toBeInTheDocument();
    expect(screen.getByText("Note")).toBeInTheDocument();
    expect(screen.getByText("Warning")).toBeInTheDocument();
    expect(screen.getByText("Note body")).toBeInTheDocument();
    expect(screen.getByText("Warning body")).toBeInTheDocument();
    expect(container.querySelectorAll(".mdx-callout-icon svg")).toHaveLength(3);
  });

  it("copies code and updates the copy button label", async () => {
    const writeText = setClipboard();
    renderMdx(<CodeBlock language="ts" code="const answer = 42;" />);
    const button = screen.getByRole("button", { name: "Copy code" });
    fireEvent.click(button);
    await waitFor(() => expect(writeText).toHaveBeenCalledWith("const answer = 42;"));
    await waitFor(() => expect(screen.getByRole("button", { name: "Copied" })).toBeInTheDocument());
    expect(screen.getByText("ts")).toBeInTheDocument();
  });

  it("renders interactive code tabs", async () => {
    const user = userEvent.setup();
    setClipboard();
    renderMdx(
      <CodeTabs
        tabs={[
          { label: "Install", language: "bash", code: "pnpm install" },
          { label: "Run", language: "ts", code: "console.log(1)" },
        ]}
      />,
    );
    expect(screen.getByRole("tab", { name: "Install" })).toHaveAttribute("data-state", "active");
    expect(screen.getByText("pnpm install")).toBeInTheDocument();
    await user.click(screen.getByRole("tab", { name: "Run" }));
    await waitFor(() => expect(screen.getByText("console.log(1)")).toBeInTheDocument());
    expect(screen.getByRole("tab", { name: "Run" })).toHaveAttribute("data-state", "active");
  });

  it("renders quotes, details, timelines, badges, and embedded cards", () => {
    const { container } = renderMdx(
      <div>
        <Quote cite="A fixture">A useful reminder.</Quote>
        <Details summary="More context">
          <p>Hidden detail text.</p>
        </Details>
        <Timeline
          items={[
            { date: "2026", title: "First step", description: "Started learning." },
            { title: "Second step" },
          ]}
        />
        <TechnologyBadge label="TypeScript" />
        <BentoGrid>
          <InterestCard title="Reading" icon="book-open" meta="Slow reading">
            <p>Books and essays.</p>
          </InterestCard>
        </BentoGrid>
      </div>,
    );
    expect(screen.getByText("A useful reminder.")).toBeInTheDocument();
    expect(screen.getByText("— A fixture")).toBeInTheDocument();
    expect(screen.getByText("More context")).toBeInTheDocument();
    expect(screen.getByText("Hidden detail text.")).toBeInTheDocument();
    expect(screen.getByText("First step")).toBeInTheDocument();
    expect(screen.getByText("Second step")).toBeInTheDocument();
    expect(screen.getByText("TypeScript")).toHaveClass("chip");
    expect(screen.getByRole("heading", { name: "Reading" })).toBeInTheDocument();
    expect(container.querySelector(".mdx-bento")).not.toBeNull();
    expect(container.querySelector(".mdx-interest-card .lucide-book-open")).not.toBeNull();
  });

  it("renders references and safe external links", () => {
    renderMdx(
      <div>
        <References
          items={[
            { label: "Fixture glossary", href: "https://example.com/glossary" },
            { label: "Related article", href: "/journal/structuring-react-projects/" },
            { label: "Printed note", note: "page 4" },
          ]}
        />
        <ExternalLink href="https://example.com/docs">Documentation</ExternalLink>
      </div>,
    );
    expect(screen.getByRole("region", { name: "References" })).toBeInTheDocument();
    const external = screen.getByRole("link", { name: /Fixture glossary/ });
    expect(external).toHaveAttribute("target", "_blank");
    expect(external).toHaveAttribute("rel", "noopener noreferrer");
    expect(screen.getByRole("link", { name: "Related article" })).toHaveAttribute(
      "href",
      "/journal/structuring-react-projects/",
    );
    expect(screen.getByText(/page 4/)).toBeInTheDocument();
    const docs = screen.getByRole("link", { name: /Documentation/ });
    expect(docs).toHaveAttribute("target", "_blank");
    expect(docs).toHaveAttribute("rel", "noopener noreferrer");
  });

  it("resolves relative images and renders figures with captions", () => {
    const { container } = renderMdx(
      <div>
        <MdxImage
          src="./assets/pic.svg"
          alt="Relative picture"
          assetBase="/content-assets/journal/en/entry/"
        />
        <MdxImage
          src="/images/og-default.png"
          alt="Root picture"
          assetBase="/content-assets/journal/en/entry/"
        />
        <MdxImage
          src="https://example.com/remote.png"
          alt="Remote picture"
          assetBase="/content-assets/journal/en/entry/"
        />
        <Figure
          src="./assets/diagram.svg"
          alt="Diagram alt"
          caption="Diagram caption"
          assetBase="/content-assets/journal/en/entry/"
        />
      </div>,
    );
    expect(screen.getByAltText("Relative picture")).toHaveAttribute(
      "src",
      "/content-assets/journal/en/entry/assets/pic.svg",
    );
    expect(screen.getByAltText("Root picture")).toHaveAttribute("src", "/images/og-default.png");
    expect(screen.getByAltText("Remote picture")).toHaveAttribute(
      "src",
      "https://example.com/remote.png",
    );
    expect(screen.getByAltText("Diagram alt")).toHaveAttribute(
      "src",
      "/content-assets/journal/en/entry/assets/diagram.svg",
    );
    expect(screen.getByText("Diagram caption").tagName).toBe("FIGCAPTION");
    expect(container.querySelector("figure[data-figure]")).not.toBeNull();
  });

  it("opens a keyboard-accessible image lightbox and renders privacy-conscious video facade", async () => {
    const user = userEvent.setup();
    renderMdx(
      <div>
        <Gallery
          assetBase="/content-assets/journal/en/entry/"
          images={[
            { src: "./assets/one.svg", alt: "First fixture image", caption: "First caption" },
            { src: "./assets/two.svg", alt: "Second fixture image" },
          ]}
        />
        <VideoEmbed src="https://example.com/embed/demo" title="Demo video" />
      </div>,
    );
    await user.click(screen.getByRole("button", { name: "Open image: First fixture image" }));
    const dialog = await screen.findByRole("dialog");
    expect(dialog).toBeInTheDocument();
    expect(within(dialog).getAllByText("First caption").length).toBeGreaterThan(0);
    await user.click(screen.getByRole("button", { name: "Next" }));
    expect(within(dialog).getByAltText("Second fixture image")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Close" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());

    expect(screen.queryByTitle("Demo video")).toBeNull();
    await user.click(screen.getByRole("button", { name: "Play video: Demo video" }));
    expect(screen.getByTitle("Demo video")).toHaveAttribute(
      "src",
      "https://example.com/embed/demo",
    );
  });

  it("renders download links and progressive-enhancement reveals", () => {
    renderMdx(
      <div>
        <DownloadLink href="/documents/guide.pdf" assetBase="/content-assets/x/">
          Download guide
        </DownloadLink>
        <Reveal>
          <span>Revealed content</span>
        </Reveal>
      </div>,
    );
    expect(screen.getByRole("link", { name: "Download guide" })).toHaveAttribute(
      "href",
      "/documents/guide.pdf",
    );
    expect(screen.getByRole("link", { name: "Download guide" })).toHaveAttribute("download");
    expect(screen.getByText("Revealed content")).toBeInTheDocument();
  });
});
