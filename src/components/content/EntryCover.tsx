import type { LucideIcon } from "lucide-react";
import { assetUrl } from "@/lib/url";
import { cn } from "@/lib/utils";

export interface EntryCoverProps {
  src: string | null;
  alt: string;
  fallbackIcon: LucideIcon;
  className?: string;
  imageClassName?: string;
  eager?: boolean;
}

/** Cover image with an intentional token-based fallback when an entry has no approved image. */
export const EntryCover = ({
  src,
  alt,
  fallbackIcon: Icon,
  className,
  imageClassName,
  eager = false,
}: EntryCoverProps) => (
  <div className={cn("relative isolate overflow-hidden bg-accent/45", className)}>
    {src ? (
      <img
        src={assetUrl(src)}
        alt={alt}
        loading={eager ? "eager" : "lazy"}
        decoding="async"
        className={cn(
          "h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.025]",
          imageClassName,
        )}
      />
    ) : (
      <div aria-hidden="true" className="absolute inset-0">
        <div className="absolute -end-10 -top-12 size-40 rounded-full border border-primary/15 bg-card/45" />
        <div className="absolute -bottom-16 -start-12 size-48 rounded-full border border-primary/10 bg-primary/10" />
        <div className="absolute inset-x-6 bottom-5 h-px bg-primary/15" />
        <span className="absolute inset-0 flex items-center justify-center">
          <span className="inline-flex size-16 items-center justify-center rounded-2xl border border-primary/20 bg-card/75 text-primary shadow-xs backdrop-blur-[1px]">
            <Icon className="size-7" />
          </span>
        </span>
      </div>
    )}
  </div>
);
