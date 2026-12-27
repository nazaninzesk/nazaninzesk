import { useEffect, useMemo, useRef, type ComponentProps, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/app/LocaleProvider";
import { usePortfolio } from "@/app/PortfolioProvider";
import { BookCard } from "@/components/content/BookCard";
import { ProjectCard } from "@/components/content/ProjectCard";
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
  Tip,
  Warning,
} from "@/components/mdx/ContentBlocks";
import { DownloadLink, Figure, Gallery, MdxImage, VideoEmbed } from "@/components/mdx/Media";
import { CodeBlock } from "./CodeBlock";
import { CodeTabs } from "./CodeTabs";
import { MermaidDiagram } from "./MermaidDiagram";
import { SmartLink } from "@/components/common/SmartLink";
import { findBookBySlug, findProjectBySlug, findProjectByTranslationKey } from "@/lib/portfolio";
import { cn } from "@/lib/utils";

type PreProps = ComponentProps<"pre"> & { "data-language"?: string };

const MdxPre = ({ children, ...props }: PreProps) => {
  const language = typeof props["data-language"] === "string" ? props["data-language"] : undefined;
  return (
    <CodeBlock language={language}>
      <pre {...props}>{children}</pre>
    </CodeBlock>
  );
};

const MdxTable = ({ className, ...props }: ComponentProps<"table">) => {
  const { t } = useTranslation();
  return (
    <div className="table-wrap" role="region" aria-label={t("mdx.table")} tabIndex={0}>
      <table className={cn(className)} {...props} />
    </div>
  );
};

const MdxInput = ({ type, checked, ...props }: ComponentProps<"input">) => {
  const { t } = useTranslation();
  if (type === "checkbox") {
    return (
      <input
        {...props}
        type="checkbox"
        checked={Boolean(checked)}
        readOnly
        aria-label={checked ? t("mdx.taskDone") : t("mdx.taskTodo")}
      />
    );
  }
  return <input type={type} {...props} />;
};

const MdxLink = ({ href, children, ...props }: ComponentProps<"a">) => {
  if (!href) return <a {...props}>{children}</a>;
  return (
    <SmartLink href={href} {...props}>
      {children}
    </SmartLink>
  );
};

const ImageOrFigure = ({
  assetBase,
  caption,
  ...props
}: ComponentProps<"img"> & { assetBase: string; caption?: string }) => {
  if (caption) {
    return (
      <Figure src={props.src ?? ""} alt={props.alt ?? ""} caption={caption} assetBase={assetBase} />
    );
  }
  return <MdxImage {...props} assetBase={assetBase} />;
};

const ProjectEmbed = ({ slug }: { slug: string }) => {
  const { manifest } = usePortfolio();
  const { locale } = useLocale();
  const project =
    findProjectBySlug(manifest, locale, slug) ??
    findProjectByTranslationKey(manifest, locale, slug);
  if (!project) return null;
  return (
    <div className="mdx-embed">
      <ProjectCard project={project} compact />
    </div>
  );
};

const BookEmbed = ({ slug }: { slug: string }) => {
  const { manifest } = usePortfolio();
  const { locale } = useLocale();
  const book = findBookBySlug(manifest, locale, slug);
  if (!book) return null;
  return (
    <div className="mdx-embed">
      <BookCard book={book} />
    </div>
  );
};

export interface MdxContentProps {
  moduleKey: string;
  assetBase: string;
  className?: string;
}

export const MdxContent = ({ moduleKey, assetBase, className }: MdxContentProps) => {
  const { modules } = usePortfolio();
  const { t } = useTranslation();
  const containerRef = useRef<HTMLDivElement>(null);
  const Component = modules[moduleKey];

  const components = useMemo(
    () => ({
      a: MdxLink,
      input: MdxInput,
      img: (props: Omit<ComponentProps<"img">, "src"> & { src?: string }) => (
        <MdxImage {...props} assetBase={assetBase} />
      ),
      Image: (props: Omit<ComponentProps<"img">, "src"> & { src?: string; caption?: string }) => (
        <ImageOrFigure {...props} assetBase={assetBase} />
      ),
      pre: MdxPre,
      table: MdxTable,
      Table: MdxTable,
      CodeBlock,
      CodeTabs,
      Callout,
      Note,
      Tip,
      Warning,
      Quote,
      Details,
      References,
      BentoGrid,
      InterestCard,
      ExternalLink,
      TechnologyBadge,
      Timeline,
      MermaidDiagram,
      VideoEmbed,
      Figure: (props: { src: string; alt: string; caption?: string; className?: string }) => (
        <Figure {...props} assetBase={assetBase} />
      ),
      Gallery: (props: {
        images: { src: string; alt: string; caption?: string }[];
        columns?: 2 | 3;
      }) => <Gallery {...props} assetBase={assetBase} />,
      DownloadLink: (props: { href: string; children: ReactNode }) => (
        <DownloadLink {...props} assetBase={assetBase} />
      ),
      ProjectCard: ProjectEmbed,
      BookCard: BookEmbed,
    }),
    [assetBase],
  );

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    container.querySelectorAll<HTMLAnchorElement>(".heading-anchor").forEach((anchor) => {
      anchor.removeAttribute("aria-hidden");
      anchor.removeAttribute("tabindex");
      anchor.setAttribute("aria-label", t("journal.headingLink"));
    });
  }, [moduleKey, t]);

  if (!Component) return null;

  return (
    <div
      ref={containerRef}
      className={cn("prose-editorial", className)}
      data-mdx-content={moduleKey}
    >
      <Component components={components} />
    </div>
  );
};
