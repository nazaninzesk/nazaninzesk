import { ChevronLeft, ChevronRight, Download, Play } from "lucide-react";
import { useState, type ComponentProps, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { assetUrl, isExternalUrl } from "@/lib/url";
import { cn } from "@/lib/utils";

export const resolveContentAssetSrc = (assetBase: string, src: string): string => {
  if (!src) return src;
  if (isExternalUrl(src) || src.startsWith("data:")) return src;
  if (src.startsWith("/")) return assetUrl(src);
  const cleaned = src.replace(/^\.\//, "");
  return assetUrl(`${assetBase}${cleaned}`);
};

export interface MdxImageProps extends Omit<ComponentProps<"img">, "src"> {
  src?: string;
  assetBase: string;
}

export const MdxImage = ({ src, assetBase, alt = "", ...props }: MdxImageProps) => {
  if (!src) return null;
  return (
    <img
      src={resolveContentAssetSrc(assetBase, src)}
      alt={alt}
      loading={props.loading ?? "lazy"}
      decoding="async"
      {...props}
    />
  );
};

export interface FigureProps {
  src: string;
  alt: string;
  caption?: string;
  assetBase: string;
  className?: string;
  eager?: boolean;
}

export const Figure = ({ src, alt, caption, assetBase, className, eager = false }: FigureProps) => (
  <figure className={cn("md-figure", className)} data-figure="true">
    <img
      src={resolveContentAssetSrc(assetBase, src)}
      alt={alt}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
    />
    {caption && <figcaption>{caption}</figcaption>}
  </figure>
);

export interface GalleryImage {
  src: string;
  alt: string;
  caption?: string;
}

export const Gallery = ({
  images,
  assetBase,
  columns = 2,
}: {
  images: GalleryImage[];
  assetBase: string;
  columns?: 2 | 3;
}) => {
  const { t } = useTranslation();
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const validImages = Array.isArray(images) ? images.filter((image) => image?.src) : [];
  if (validImages.length === 0) return null;
  const active = activeIndex !== null ? validImages[activeIndex] : null;
  const go = (direction: 1 | -1) => {
    setActiveIndex((current) => {
      if (current === null) return current;
      return (current + direction + validImages.length) % validImages.length;
    });
  };

  return (
    <>
      <ul
        className={cn(
          "mdx-gallery grid gap-3",
          columns === 3 ? "sm:grid-cols-3" : "sm:grid-cols-2",
        )}
        data-gallery="true"
      >
        {validImages.map((image, index) => (
          <li key={`${image.src}-${index}`}>
            <button
              type="button"
              onClick={() => setActiveIndex(index)}
              className="group block w-full overflow-hidden rounded-[calc(var(--radius)+2px)] border border-border bg-card text-start"
              aria-label={t("mdx.openImage", { title: image.alt })}
            >
              <img
                src={resolveContentAssetSrc(assetBase, image.src)}
                alt={image.alt}
                loading="lazy"
                decoding="async"
                className="aspect-[4/3] w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
              />
              {image.caption && (
                <span className="block px-3 py-2 text-xs text-muted-foreground">
                  {image.caption}
                </span>
              )}
            </button>
          </li>
        ))}
      </ul>
      <Dialog open={active !== null} onOpenChange={(open) => !open && setActiveIndex(null)}>
        <DialogContent className="max-w-4xl p-3 sm:p-4" closeLabel={t("common.close")}>
          {active && (
            <>
              <DialogHeader className="sr-only">
                <DialogTitle>{active.alt}</DialogTitle>
                <DialogDescription>{active.caption ?? active.alt}</DialogDescription>
              </DialogHeader>
              <img
                src={resolveContentAssetSrc(assetBase, active.src)}
                alt={active.alt}
                className="max-h-[72vh] w-full rounded-lg object-contain"
              />
              {active.caption && (
                <p className="px-1 pb-1 text-center text-sm text-muted-foreground">
                  {active.caption}
                </p>
              )}
              {validImages.length > 1 && (
                <div className="flex items-center justify-between px-1">
                  <button
                    type="button"
                    onClick={() => go(-1)}
                    className="inline-flex size-9 items-center justify-center rounded-full border border-border bg-card text-foreground hover:bg-accent"
                    aria-label={t("common.previous")}
                  >
                    <ChevronLeft className="size-4 rtl:rotate-180" aria-hidden="true" />
                  </button>
                  <span className="text-xs text-muted-foreground">
                    {activeIndex !== null ? activeIndex + 1 : 1} / {validImages.length}
                  </span>
                  <button
                    type="button"
                    onClick={() => go(1)}
                    className="inline-flex size-9 items-center justify-center rounded-full border border-border bg-card text-foreground hover:bg-accent"
                    aria-label={t("common.next")}
                  >
                    <ChevronRight className="size-4 rtl:rotate-180" aria-hidden="true" />
                  </button>
                </div>
              )}
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
};

export const VideoEmbed = ({ src, title }: { src: string; title: string }) => {
  const { t } = useTranslation();
  const [active, setActive] = useState(false);
  return (
    <div className="mdx-video">
      {active ? (
        <iframe
          src={src}
          title={title}
          loading="lazy"
          allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
        />
      ) : (
        <button
          type="button"
          onClick={() => setActive(true)}
          className="group absolute inset-0 flex flex-col items-center justify-center gap-3 bg-primary/10 text-foreground"
          aria-label={t("mdx.playVideo", { title })}
        >
          <span className="inline-flex size-14 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-[var(--elevated-shadow)] transition-transform duration-200 group-hover:scale-105">
            <Play className="ms-0.5 size-5 fill-current" aria-hidden="true" />
          </span>
          <span className="px-6 text-sm font-semibold">{title}</span>
        </button>
      )}
    </div>
  );
};

export const DownloadLink = ({
  href,
  children,
  assetBase,
}: {
  href: string;
  children: ReactNode;
  assetBase: string;
}) => {
  const resolved = resolveContentAssetSrc(assetBase, href);
  return (
    <a href={resolved} download className="mdx-download">
      <Download className="size-4 shrink-0" aria-hidden="true" />
      <span>{children}</span>
    </a>
  );
};
