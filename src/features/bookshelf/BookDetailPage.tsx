import { ArrowLeft, BookOpen, CalendarDays, Clock3, Heart, Star } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link, useParams } from "react-router";
import { useLocale } from "@/app/LocaleProvider";
import { usePortfolio } from "@/app/PortfolioProvider";
import { getOgImagePathForRoute, isOgCompatibleImage } from "@/config/og-images";
import { Breadcrumbs } from "@/components/common/Breadcrumbs";
import { EntryCover } from "@/components/content/EntryCover";
import { MdxContent } from "@/components/mdx/MdxContent";
import { PageSeo } from "@/components/seo/Seo";
import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/lib/dates";
import { getBookStatusLabel, getCategoryLabel, getReadingTimeLabel } from "@/lib/labels";
import { findBookBySlug, getProfile, getRelatedArticlesForBook } from "@/lib/portfolio";
import { articleRoutePath, bookRoutePath } from "@/lib/routing/route-manifest";
import { breadcrumbJsonLd, graph, personJsonLd } from "@/lib/seo/jsonld";
import { absoluteAssetUrl, absoluteUrl, getBasePath, getSiteUrl, localizePath } from "@/lib/url";
import { NotFoundPage } from "@/features/not-found/NotFoundPage";

export const BookDetailPage = () => {
  const { t } = useTranslation();
  const { locale } = useLocale();
  const { manifest, site } = usePortfolio();
  const { slug } = useParams<{ slug: string }>();
  const book = slug ? findBookBySlug(manifest, locale, slug) : null;
  if (!book) return <NotFoundPage />;

  const name = site.localizedNames[locale];
  const profile = getProfile(manifest, locale);
  const homePath = localizePath(locale, "/");
  const shelfPath = localizePath(locale, "/bookshelf/");
  const bookPath = bookRoutePath(locale, book.slug);
  const siteUrl = getSiteUrl();
  const basePath = getBasePath();
  const started = formatDate(book.startedAt, locale, { month: "long" });
  const completed = formatDate(book.completedAt, locale, { month: "long" });
  const related = getRelatedArticlesForBook(manifest, book, locale);
  const person = personJsonLd(site, manifest, profile, locale, siteUrl, basePath);
  const breadcrumbs = breadcrumbJsonLd(
    [
      { name: t("nav.home"), path: homePath },
      { name: t("bookshelf.title"), path: shelfPath },
      { name: book.title, path: bookPath },
    ],
    siteUrl,
    basePath,
  );
  const shareImagePath = isOgCompatibleImage(book.cover)
    ? book.cover
    : getOgImagePathForRoute(bookPath, locale);
  const imageAbsolute = shareImagePath ? absoluteAssetUrl(shareImagePath, siteUrl, basePath) : null;
  const bookNode = {
    "@type": "Book",
    name: book.title,
    ...(book.originalTitle ? { alternateName: book.originalTitle } : {}),
    author: { "@type": "Person", name: book.author },
    description: book.description,
    url: absoluteUrl(bookPath, siteUrl, basePath),
    ...(book.genre.length > 0 ? { genre: book.genre } : {}),
    ...(book.language ? { inLanguage: book.language } : {}),
    ...(imageAbsolute ? { image: imageAbsolute } : {}),
  };
  const ratingRounded = book.rating ? Math.round(book.rating) : 0;

  return (
    <>
      <PageSeo
        title={book.seo.title ?? `${book.title} — ${name}`}
        description={book.seo.description ?? book.description}
        path={bookPath}
        imageUrl={book.cover ?? undefined}
        imageAlt={t("bookshelf.coverAlt", { title: book.title })}
        noindex={book.seo.noindex}
        jsonLd={graph(person, bookNode, breadcrumbs)}
      />

      <section className="relative isolate overflow-hidden border-b border-border bg-muted/20">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -end-24 -top-24 -z-10 size-80 rounded-full border border-primary/10 bg-accent/30 blur-2xl"
        />
        <div className="shell max-w-5xl py-8 sm:py-11 lg:py-14">
          <Breadcrumbs
            items={[
              { label: t("nav.home"), href: homePath },
              { label: t("bookshelf.title"), href: shelfPath },
              { label: book.title },
            ]}
            className="mb-7"
          />
          <div className="grid gap-7 md:grid-cols-[13.5rem_minmax(0,1fr)] md:items-start md:gap-9">
            <EntryCover
              src={book.cover}
              alt={t("bookshelf.coverAlt", { title: book.title })}
              fallbackIcon={BookOpen}
              eager
              className="aspect-[3/4] w-full max-w-[13.5rem] rounded-[calc(var(--radius)+6px)] border border-border shadow-[var(--elevated-shadow)]"
            />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="secondary">{getBookStatusLabel(t, book.status)}</Badge>
                {book.favorite && (
                  <Badge>
                    <Heart className="size-3 fill-current" aria-hidden="true" />
                    {t("bookshelf.favorite")}
                  </Badge>
                )}
              </div>
              <h1 className="page-title mt-4">{book.title}</h1>
              <p className="mt-3 text-base font-medium text-muted-foreground">
                {t("bookshelf.bookBy", { author: book.author })}
              </p>
              {book.rating !== null && (
                <div
                  className="mt-3 flex items-center gap-2"
                  aria-label={t("bookshelf.ratingValue", { rating: book.rating })}
                >
                  <span className="flex items-center gap-0.5" aria-hidden="true">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Star
                        key={star}
                        className={
                          star <= ratingRounded
                            ? "size-4 fill-primary text-primary"
                            : "size-4 text-border"
                        }
                      />
                    ))}
                  </span>
                  <span className="text-sm font-semibold text-foreground" aria-hidden="true">
                    {book.rating.toFixed(1).replace(/\.0$/, "")} / 5
                  </span>
                </div>
              )}
              <p className="lede mt-4 max-w-[58ch]">{book.description}</p>

              <dl className="mt-6 grid gap-x-8 gap-y-3 border-t border-border pt-5 text-sm sm:grid-cols-2">
                {book.originalTitle && (
                  <div>
                    <dt className="meta-label">{t("bookshelf.originalTitle")}</dt>
                    <dd className="mt-1 text-foreground">{book.originalTitle}</dd>
                  </div>
                )}
                {book.language && (
                  <div>
                    <dt className="meta-label">{t("bookshelf.language")}</dt>
                    <dd className="mt-1 text-foreground">{book.language}</dd>
                  </div>
                )}
                {book.genre.length > 0 && (
                  <div>
                    <dt className="meta-label">{t("bookshelf.genres")}</dt>
                    <dd className="mt-1 text-foreground">{book.genre.join(" · ")}</dd>
                  </div>
                )}
                {started && (
                  <div>
                    <dt className="meta-label">{t("bookshelf.started")}</dt>
                    <dd className="mt-1 inline-flex items-center gap-1.5 text-foreground">
                      <CalendarDays className="size-3.5 text-primary" aria-hidden="true" />
                      {started}
                    </dd>
                  </div>
                )}
                {completed && (
                  <div>
                    <dt className="meta-label">{t("bookshelf.finished")}</dt>
                    <dd className="mt-1 inline-flex items-center gap-1.5 text-foreground">
                      <CalendarDays className="size-3.5 text-primary" aria-hidden="true" />
                      {completed}
                    </dd>
                  </div>
                )}
              </dl>
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="shell">
          <div
            className={
              related.length > 0
                ? "mx-auto grid max-w-5xl gap-10 lg:grid-cols-[minmax(0,1fr)_16rem] lg:items-start lg:gap-12"
                : "mx-auto max-w-[76ch]"
            }
          >
            <div className="min-w-0">
              <h2 className="section-title text-[1.65rem]">{t("bookshelf.review")}</h2>
              <div className="mt-5">
                <MdxContent moduleKey={book.moduleKey} assetBase={book.assetBase} />
              </div>
              <div className="mt-9 border-t border-border pt-6">
                <Link
                  to={shelfPath}
                  className="inline-flex min-h-10 items-center gap-2 text-sm font-semibold text-primary hover:text-primary-hover"
                >
                  <ArrowLeft className="size-4 rtl:rotate-180" aria-hidden="true" />
                  {t("bookshelf.backToBookshelf")}
                </Link>
              </div>
            </div>

            {related.length > 0 && (
              <aside className="lg:sticky lg:top-28" aria-labelledby="book-related-title">
                <h2 id="book-related-title" className="meta-label">
                  {t("bookshelf.relatedArticles")}
                </h2>
                <ul className="mt-3 space-y-3">
                  {related.map((article) => (
                    <li key={article.id} className="bento-card p-4">
                      <p className="meta-label">{getCategoryLabel(t, article.category)}</p>
                      <Link
                        to={articleRoutePath(locale, article.slug)}
                        className="mt-1.5 block font-display text-[1.02rem] leading-snug font-semibold text-foreground hover:text-primary hover:underline hover:underline-offset-4"
                      >
                        {article.title}
                      </Link>
                      <p className="mt-2 inline-flex items-center gap-3 text-[0.7rem] text-muted-foreground">
                        <span className="inline-flex items-center gap-1">
                          <Clock3 className="size-3" aria-hidden="true" />
                          {getReadingTimeLabel(t, article.readingTime)}
                        </span>
                      </p>
                    </li>
                  ))}
                </ul>
              </aside>
            )}
          </div>
        </div>
      </section>
    </>
  );
};
