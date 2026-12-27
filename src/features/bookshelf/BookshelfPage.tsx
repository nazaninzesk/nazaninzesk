import { Library, SearchX, X } from "lucide-react";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Link, useSearchParams } from "react-router";
import { useLocale } from "@/app/LocaleProvider";
import { usePortfolio } from "@/app/PortfolioProvider";
import { EmptyState } from "@/components/common/EmptyState";
import { PageHeader } from "@/components/common/PageHeader";
import { BookCard } from "@/components/content/BookCard";
import { PageSeo } from "@/components/seo/Seo";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { BookEntry } from "@/content/types";
import { getBookStatusLabel } from "@/lib/labels";
import { filterBooks, getBookGenres, getBooks } from "@/lib/portfolio";
import { breadcrumbJsonLd, graph } from "@/lib/seo/jsonld";
import { getBasePath, getSiteUrl, localizePath } from "@/lib/url";

type StatusFilter = "all" | "favorites" | BookEntry["status"];

const STATUS_VALUES: StatusFilter[] = [
  "all",
  "favorites",
  "reading",
  "completed",
  "want-to-read",
  "paused",
];

export const BookshelfPage = () => {
  const { t } = useTranslation();
  const { locale, dir } = useLocale();
  const { manifest, site } = usePortfolio();
  const [searchParams, setSearchParams] = useSearchParams();
  const books = getBooks(manifest, locale);
  const genres = getBookGenres(books);

  const rawStatus = searchParams.get("status") ?? "all";
  const status: StatusFilter = (STATUS_VALUES as string[]).includes(rawStatus)
    ? (rawStatus as StatusFilter)
    : "all";
  const rawGenre = searchParams.get("genre") ?? "";
  const genre = genres.includes(rawGenre) ? rawGenre : "";

  const filtered = useMemo(
    () => filterBooks(books, { status, genre: genre || undefined }),
    [books, status, genre],
  );
  const hasFilters = status !== "all" || Boolean(genre);
  const name = site.localizedNames[locale];
  const homePath = localizePath(locale, "/");
  const pagePath = localizePath(locale, "/bookshelf/");
  const siteUrl = getSiteUrl();
  const basePath = getBasePath();
  const breadcrumbs = breadcrumbJsonLd(
    [
      { name: t("nav.home"), path: homePath },
      { name: t("bookshelf.title"), path: pagePath },
    ],
    siteUrl,
    basePath,
  );

  const updateParam = (key: string, value: string) => {
    setSearchParams(
      (current) => {
        const next = new URLSearchParams(current);
        if (!value || (key === "status" && value === "all")) next.delete(key);
        else next.set(key, value);
        return next;
      },
      { replace: true },
    );
  };

  const clearFilters = () => setSearchParams(new URLSearchParams(), { replace: true });
  const statusLabel = (value: StatusFilter): string =>
    value === "all"
      ? t("bookshelf.filterAll")
      : value === "favorites"
        ? t("bookshelf.favorites")
        : getBookStatusLabel(t, value);

  return (
    <>
      <PageSeo
        title={`${t("bookshelf.seoTitle")} — ${name}`}
        description={t("bookshelf.seoDescription")}
        path={pagePath}
        jsonLd={graph(breadcrumbs)}
      />
      <PageHeader
        eyebrow={t("bookshelf.eyebrow")}
        title={t("bookshelf.title")}
        description={t("bookshelf.description")}
        breadcrumbs={[{ label: t("nav.home"), href: homePath }, { label: t("bookshelf.title") }]}
      />

      <section className="section">
        <div className="shell">
          {books.length === 0 ? (
            <EmptyState
              icon={Library}
              title={t("bookshelf.emptyTitle")}
              body={t("bookshelf.emptyBody")}
              action={
                <Button asChild variant="outline">
                  <Link to={homePath}>{t("site.goHome")}</Link>
                </Button>
              }
            />
          ) : (
            <>
              <div
                className="bento-card p-4 sm:p-5"
                role="search"
                aria-label={t("bookshelf.filterLabel")}
              >
                <div
                  className={
                    genres.length > 0
                      ? "grid gap-4 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_auto] lg:items-end"
                      : "grid gap-4 sm:grid-cols-[1fr_auto] sm:items-end"
                  }
                >
                  <div>
                    <span className="meta-label">{t("bookshelf.statusFilter")}</span>
                    <Select
                      dir={dir}
                      value={status}
                      onValueChange={(value) => updateParam("status", value)}
                    >
                      <SelectTrigger
                        className="mt-1.5 w-full"
                        aria-label={t("bookshelf.statusFilter")}
                      >
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {STATUS_VALUES.map((value) => (
                          <SelectItem key={value} value={value}>
                            {statusLabel(value)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {genres.length > 0 && (
                    <div>
                      <span className="meta-label">{t("bookshelf.genreFilter")}</span>
                      <Select
                        dir={dir}
                        value={genre || "all"}
                        onValueChange={(value) =>
                          updateParam("genre", value === "all" ? "" : value)
                        }
                      >
                        <SelectTrigger
                          className="mt-1.5 w-full"
                          aria-label={t("bookshelf.genreFilter")}
                        >
                          <SelectValue placeholder={t("bookshelf.allGenres")} />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">{t("bookshelf.allGenres")}</SelectItem>
                          {genres.map((item) => (
                            <SelectItem key={item} value={item}>
                              {item}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  )}

                  {hasFilters && (
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={clearFilters}
                      className="rounded-full"
                    >
                      <X aria-hidden="true" />
                      {t("bookshelf.clearFilters")}
                    </Button>
                  )}
                </div>
                <p
                  className="mt-4 border-t border-border pt-3 text-xs font-medium text-muted-foreground"
                  aria-live="polite"
                >
                  {t("bookshelf.resultsCount", { count: filtered.length })}
                </p>
              </div>

              <div className="mt-8">
                {filtered.length === 0 ? (
                  <EmptyState
                    icon={SearchX}
                    title={t("bookshelf.noMatchesTitle")}
                    body={t("bookshelf.noMatchesBody")}
                    action={
                      <Button type="button" onClick={clearFilters}>
                        <X aria-hidden="true" />
                        {t("bookshelf.clearFilters")}
                      </Button>
                    }
                  />
                ) : (
                  <div
                    className={
                      filtered.length === 1
                        ? "grid max-w-xs gap-5"
                        : filtered.length === 2
                          ? "grid max-w-2xl gap-5 sm:grid-cols-2"
                          : filtered.length === 3
                            ? "grid max-w-4xl gap-5 sm:grid-cols-2 lg:grid-cols-3"
                            : "grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
                    }
                  >
                    {filtered.map((book) => (
                      <BookCard key={book.id} book={book} />
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </section>
    </>
  );
};
