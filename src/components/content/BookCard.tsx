import { BookOpen, Heart, Star } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { useLocale } from "@/app/LocaleProvider";
import { EntryCover } from "@/components/content/EntryCover";
import { Badge } from "@/components/ui/badge";
import type { BookEntry } from "@/content/types";
import { getBookStatusLabel } from "@/lib/labels";
import { bookRoutePath } from "@/lib/routing/route-manifest";
import { cn } from "@/lib/utils";

export interface BookCardProps {
  book: BookEntry;
  className?: string;
}

export const BookCard = ({ book, className }: BookCardProps) => {
  const { t } = useTranslation();
  const { locale } = useLocale();
  const href = bookRoutePath(locale, book.slug);

  return (
    <article
      data-book-card={book.slug}
      className={cn(
        "group bento-card flex h-full flex-col overflow-hidden transition-[border-color,box-shadow] duration-200 hover:border-primary/35 hover:shadow-[var(--card-shadow)]",
        className,
      )}
    >
      <div className="relative">
        <EntryCover
          src={book.cover}
          alt=""
          fallbackIcon={BookOpen}
          className="aspect-[3/4] border-b border-border"
        />
        <div className="absolute start-3 top-3 flex flex-wrap gap-1.5">
          <Badge variant="secondary" className="shadow-xs">
            {getBookStatusLabel(t, book.status)}
          </Badge>
          {book.favorite && (
            <Badge variant="default" className="gap-1 shadow-xs">
              <Heart className="size-3 fill-current" aria-hidden="true" />
              {t("bookshelf.favorite")}
            </Badge>
          )}
        </div>
      </div>
      <div className="flex flex-1 flex-col p-5">
        <h2 className="font-display text-[1.25rem] leading-snug font-semibold tracking-[-0.01em] text-foreground">
          <Link
            to={href}
            className="rounded-sm transition-colors hover:text-primary hover:underline hover:decoration-primary/50 hover:underline-offset-4"
          >
            {book.title}
          </Link>
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {t("bookshelf.bookBy", { author: book.author })}
        </p>
        <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-muted-foreground">
          {book.description}
        </p>
        {book.genre.length > 0 && (
          <ul className="mt-4 flex flex-wrap gap-1.5">
            {book.genre.slice(0, 3).map((genre) => (
              <li key={genre}>
                <Badge variant="outline" className="font-normal">
                  {genre}
                </Badge>
              </li>
            ))}
          </ul>
        )}
        <div className="mt-auto flex items-center justify-between gap-2 border-t border-border/70 pt-4">
          {book.rating ? (
            <span
              className="inline-flex items-center gap-1 text-xs font-semibold text-foreground"
              aria-label={t("bookshelf.ratingValue", { rating: book.rating })}
            >
              <Star className="size-3.5 fill-primary text-primary" aria-hidden="true" />
              {book.rating.toFixed(1).replace(/\.0$/, "")}
            </span>
          ) : (
            <span className="text-xs text-muted-foreground">
              {getBookStatusLabel(t, book.status)}
            </span>
          )}
          <Link
            to={href}
            className="inline-flex min-h-9 items-center rounded-sm text-sm font-semibold text-primary hover:text-primary-hover hover:underline hover:underline-offset-4"
          >
            {t("journal.readNotes")}
          </Link>
        </div>
      </div>
    </article>
  );
};
