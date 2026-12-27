import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  body: string;
  action?: ReactNode;
  secondaryAction?: ReactNode;
  className?: string;
}

export const EmptyState = ({
  icon: Icon,
  title,
  body,
  action,
  secondaryAction,
  className,
}: EmptyStateProps) => (
  <div
    className={cn(
      "bento-card relative isolate flex flex-col items-center overflow-hidden px-6 py-12 text-center sm:py-16",
      className,
    )}
  >
    <div
      aria-hidden="true"
      className="pointer-events-none absolute -end-12 -top-12 -z-10 size-40 rounded-full bg-accent/50 blur-2xl"
    />
    <span className="inline-flex size-12 items-center justify-center rounded-2xl border border-primary/20 bg-accent text-accent-foreground">
      <Icon className="size-5" aria-hidden="true" />
    </span>
    <h2 className="mt-5 font-display text-[1.55rem] leading-tight font-semibold tracking-[-0.015em] text-foreground">
      {title}
    </h2>
    <p className="mt-3 max-w-[48ch] text-[0.9375rem] leading-relaxed text-muted-foreground">
      {body}
    </p>
    {(action || secondaryAction) && (
      <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
        {action}
        {secondaryAction}
      </div>
    )}
  </div>
);
