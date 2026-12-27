import {
  BookOpen,
  Camera,
  Clapperboard,
  Coffee,
  Compass,
  ExternalLink as ExternalLinkIcon,
  Film,
  Gamepad2,
  Headphones,
  Heart,
  Info,
  Lightbulb,
  Mountain,
  Music,
  Palette,
  PenTool,
  Sparkles,
  TriangleAlert,
  type LucideIcon,
} from "lucide-react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { SmartLink } from "@/components/common/SmartLink";
import { cn } from "@/lib/utils";

export type CalloutVariant = "note" | "tip" | "warning" | "info";

const CALLOUT_ICONS: Record<CalloutVariant, LucideIcon> = {
  note: Info,
  info: Info,
  tip: Lightbulb,
  warning: TriangleAlert,
};

export interface CalloutProps {
  variant?: CalloutVariant;
  title?: string;
  children: ReactNode;
}

export const Callout = ({ variant = "note", title, children }: CalloutProps) => {
  const Icon = CALLOUT_ICONS[variant] ?? Info;
  return (
    <aside className="mdx-callout" data-variant={variant} data-callout={variant}>
      <span className="mdx-callout-icon" aria-hidden="true">
        <Icon className="size-[1.1rem]" />
      </span>
      <div className="min-w-0">
        {title && <p className="mdx-callout-title">{title}</p>}
        <div className="mdx-callout-body">{children}</div>
      </div>
    </aside>
  );
};

export const Note = ({ title, children }: { title?: string; children: ReactNode }) => {
  const { t } = useTranslation();
  return (
    <Callout variant="note" title={title ?? t("mdx.note")}>
      {children}
    </Callout>
  );
};

export const Tip = ({ title, children }: { title?: string; children: ReactNode }) => {
  const { t } = useTranslation();
  return (
    <Callout variant="tip" title={title ?? t("mdx.tip")}>
      {children}
    </Callout>
  );
};

export const Warning = ({ title, children }: { title?: string; children: ReactNode }) => {
  const { t } = useTranslation();
  return (
    <Callout variant="warning" title={title ?? t("mdx.warning")}>
      {children}
    </Callout>
  );
};

export const Quote = ({ cite, children }: { cite?: string; children: ReactNode }) => (
  <figure className="mdx-quote">
    <blockquote>{children}</blockquote>
    {cite && <figcaption>— {cite}</figcaption>}
  </figure>
);

export const Details = ({ summary, children }: { summary: string; children: ReactNode }) => (
  <details className="mdx-details group" data-mdx-details="true">
    <summary>
      <svg
        viewBox="0 0 20 20"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        className="size-4 shrink-0 text-primary transition-transform duration-150 group-open:rotate-90 rtl:rotate-180 rtl:group-open:rotate-90"
        aria-hidden="true"
      >
        <path d="M7.5 4.5 13 10l-5.5 5.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span>{summary}</span>
    </summary>
    <div className="mdx-details-body">{children}</div>
  </details>
);

export interface ReferenceItem {
  label: string;
  href?: string;
  note?: string;
}

export const References = ({ items }: { items?: ReferenceItem[] }) => {
  const { t } = useTranslation();
  const valid = Array.isArray(items) ? items.filter((item) => item?.label) : [];
  if (valid.length === 0) return null;
  return (
    <section className="mdx-references" aria-label={t("mdx.references")}>
      <p className="meta-label">{t("mdx.references")}</p>
      <ol>
        {valid.map((item, index) => (
          <li key={`${item.label}-${index}`}>
            {item.href ? (
              <SmartLink href={item.href} className="link-underline">
                {item.label}
              </SmartLink>
            ) : (
              <span>{item.label}</span>
            )}
            {item.note && <span className="text-muted-foreground"> — {item.note}</span>}
          </li>
        ))}
      </ol>
    </section>
  );
};

export const BentoGrid = ({ children }: { children: ReactNode }) => (
  <div className="mdx-bento">{children}</div>
);

const INTEREST_ICONS: Record<string, LucideIcon> = {
  "book-open": BookOpen,
  clapperboard: Clapperboard,
  "pen-tool": PenTool,
  headphones: Headphones,
  coffee: Coffee,
  music: Music,
  camera: Camera,
  film: Film,
  "gamepad-2": Gamepad2,
  palette: Palette,
  mountain: Mountain,
  heart: Heart,
  compass: Compass,
};

export const InterestCard = ({
  title,
  icon = "sparkles",
  meta,
  children,
}: {
  title: string;
  icon?: string;
  meta?: string;
  children: ReactNode;
}) => {
  const Icon = INTEREST_ICONS[icon] ?? Sparkles;
  return (
    <article className="mdx-interest-card flex h-full flex-col rounded-[calc(var(--radius)+4px)] border border-border bg-card p-5 text-card-foreground shadow-[0_1px_2px_rgb(16_20_18/0.025)] sm:p-6">
      <div className="flex items-center justify-between gap-3">
        <span className="inline-flex size-10 items-center justify-center rounded-xl border border-primary/20 bg-accent text-accent-foreground">
          <Icon className="size-[1.15rem]" aria-hidden="true" />
        </span>
        {meta && <span className="meta-label">{meta}</span>}
      </div>
      <h2 className="mt-5 font-display text-[1.35rem] leading-tight font-semibold tracking-[-0.015em] text-foreground">
        {title}
      </h2>
      <div className="mt-2.5 text-sm leading-relaxed text-muted-foreground [&_a]:font-medium [&_a]:text-primary [&_a]:underline [&_a]:underline-offset-4 [&_p]:m-0">
        {children}
      </div>
    </article>
  );
};

export const ExternalLink = ({ href, children }: { href: string; children: ReactNode }) => {
  const { t } = useTranslation();
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-baseline gap-1 font-medium text-primary underline underline-offset-4"
    >
      <span>{children}</span>
      <ExternalLinkIcon className="size-3.5 shrink-0 translate-y-0.5" aria-hidden="true" />
      <span className="sr-only"> ({t("common.opensNewTab")})</span>
    </a>
  );
};

export const TechnologyBadge = ({
  children,
  label,
  className,
}: {
  children?: ReactNode;
  label?: string;
  className?: string;
}) => <span className={cn("chip", className)}>{children ?? label}</span>;

export const Timeline = ({
  items,
}: {
  items?: { date?: string; title: string; description?: string }[];
}) => {
  const valid = Array.isArray(items) ? items.filter((item) => item?.title) : [];
  if (valid.length === 0) return null;
  return (
    <ol className="mdx-timeline">
      {valid.map((item, index) => (
        <li key={`${item.title}-${index}`}>
          {item.date && <span className="meta-label">{item.date}</span>}
          <p className="font-heading text-[0.95rem] font-semibold text-foreground">{item.title}</p>
          {item.description && (
            <p className="mt-1 text-sm text-muted-foreground">{item.description}</p>
          )}
        </li>
      ))}
    </ol>
  );
};
