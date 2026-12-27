import { ArrowRight, CalendarDays, Clock3, NotebookPen } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { useLocale } from "@/app/LocaleProvider";
import { EntryCover } from "@/components/content/EntryCover";
import { Badge } from "@/components/ui/badge";
import type { JournalEntry } from "@/content/types";
import { formatDate } from "@/lib/dates";
import { getCategoryLabel, getReadingTimeLabel, getTagLabel } from "@/lib/labels";
import { articleRoutePath, journalCategoryRoutePath } from "@/lib/routing/route-manifest";
import { cn } from "@/lib/utils";

export interface ArticleCardProps {
  article: JournalEntry;
  variant?: "default" | "row";
  className?: string;
}

export const ArticleCard = ({ article, variant = "default", className }: ArticleCardProps) => {
  const { t } = useTranslation();
  const { locale } = useLocale();
  const href = articleRoutePath(locale, article.slug);
  const published = formatDate(article.publishedAt, locale);

  if (variant === "row") {
    return (
      <article
        data-article-card={article.slug}
        className={cn(
          "group bento-card flex h-full items-start gap-4 p-3.5 transition-[border-color,box-shadow] duration-200 hover:border-primary/35 hover:shadow-[var(--card-shadow)] sm:p-4",
          className,
        )}
      >
        <EntryCover
          src={article.cover}
          alt=""
          fallbackIcon={NotebookPen}
          className="size-20 shrink-0 rounded-xl border border-border sm:size-24"
        />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[0.7rem] text-muted-foreground">
            <span className="font-semibold text-primary">
              {getCategoryLabel(t, article.category)}
            </span>
            {article.featured && (
              <Badge variant="secondary" className="px-1.5 py-0 text-[0.625rem]">
                {t("journal.featured")}
              </Badge>
            )}
          </div>
          <h3 className="mt-1.5 font-display text-[1.02rem] leading-snug font-semibold tracking-[-0.01em] text-foreground">
            <Link
              to={href}
              className="rounded-sm transition-colors duration-150 hover:text-primary hover:underline hover:decoration-primary/50 hover:underline-offset-4"
            >
              {article.title}
            </Link>
          </h3>
          <p className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[0.7rem] text-muted-foreground">
            {published && (
              <span className="inline-flex items-center gap-1">
                <CalendarDays className="size-3" aria-hidden="true" />
                {published}
              </span>
            )}
            <span className="inline-flex items-center gap-1">
              <Clock3 className="size-3" aria-hidden="true" />
              {getReadingTimeLabel(t, article.readingTime)}
            </span>
          </p>
        </div>
      </article>
    );
  }

  return (
    <article
      data-article-card={article.slug}
      className={cn(
        "group bento-card flex h-full flex-col overflow-hidden transition-[border-color,box-shadow] duration-200 hover:border-primary/35 hover:shadow-[var(--card-shadow)]",
        className,
      )}
    >
      <EntryCover
        src={article.cover}
        alt=""
        fallbackIcon={NotebookPen}
        className="aspect-[16/9] border-b border-border"
      />
      <div className="flex flex-1 flex-col p-5">
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <Link
            to={journalCategoryRoutePath(locale, article.category)}
            className="font-semibold text-primary hover:underline hover:underline-offset-4"
          >
            {getCategoryLabel(t, article.category)}
          </Link>
          {article.featured && (
            <Badge variant="secondary" className="px-1.5 py-0 text-[0.625rem]">
              {t("journal.featured")}
            </Badge>
          )}
        </div>
        <h2 className="mt-2.5 font-display text-[1.3rem] leading-snug font-semibold tracking-[-0.015em] text-foreground">
          <Link
            to={href}
            className="rounded-sm transition-colors duration-150 hover:text-primary hover:underline hover:decoration-primary/50 hover:underline-offset-4"
          >
            {article.title}
          </Link>
        </h2>
        <p className="mt-2.5 line-clamp-3 text-sm leading-relaxed text-muted-foreground">
          {article.excerpt ?? article.description}
        </p>
        {article.tags.length > 0 && (
          <ul className="mt-4 flex flex-wrap gap-1.5">
            {article.tags.slice(0, 3).map((tag) => (
              <li key={tag}>
                <Badge variant="outline" className="font-normal">
                  {getTagLabel(t, tag)}
                </Badge>
              </li>
            ))}
          </ul>
        )}
        <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-4 text-[0.72rem] text-muted-foreground">
          <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            {published && (
              <span className="inline-flex items-center gap-1">
                <CalendarDays className="size-3" aria-hidden="true" />
                {published}
              </span>
            )}
            <span className="inline-flex items-center gap-1">
              <Clock3 className="size-3" aria-hidden="true" />
              {getReadingTimeLabel(t, article.readingTime)}
            </span>
          </span>
          <Link
            to={href}
            className="inline-flex min-h-9 items-center gap-1 rounded-sm text-xs font-semibold text-primary transition-colors hover:text-primary-hover"
            aria-label={`${t("journal.readMore")}: ${article.title}`}
          >
            {t("journal.readMore")}
            <ArrowRight className="size-3.5 rtl:rotate-180" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </article>
  );
};
