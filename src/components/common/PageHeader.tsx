import type { ReactNode } from "react";
import { Breadcrumbs, type Crumb } from "./Breadcrumbs";

export interface PageHeaderProps {
  eyebrow?: string | null;
  title: string;
  description?: string | null;
  breadcrumbs?: Crumb[];
  children?: ReactNode;
}

export const PageHeader = ({
  eyebrow,
  title,
  description,
  breadcrumbs,
  children,
}: PageHeaderProps) => (
  <section className="relative isolate overflow-hidden border-b border-border bg-muted/25">
    <div
      aria-hidden="true"
      className="pointer-events-none absolute -end-24 -top-24 -z-10 size-80 rounded-full border border-primary/10 bg-accent/30 blur-2xl"
    />
    <div
      aria-hidden="true"
      className="pointer-events-none absolute -bottom-28 start-[12%] -z-10 size-56 rounded-full border border-border bg-card/50"
    />
    <div className="shell relative py-8 sm:py-11 lg:py-14">
      {breadcrumbs && breadcrumbs.length > 0 && (
        <Breadcrumbs items={breadcrumbs} className="mb-6" />
      )}
      {eyebrow && <p className="eyebrow">{eyebrow}</p>}
      <h1 className="page-title mt-3 max-w-4xl">{title}</h1>
      {description && <p className="lede mt-4">{description}</p>}
      {children}
    </div>
  </section>
);
