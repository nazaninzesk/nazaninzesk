import { Award, BookOpenCheck, ExternalLink, GraduationCap } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { useLocale } from "@/app/LocaleProvider";
import { usePortfolio } from "@/app/PortfolioProvider";
import { EmptyState } from "@/components/common/EmptyState";
import { PageHeader } from "@/components/common/PageHeader";
import { PageSeo } from "@/components/seo/Seo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDate, formatDateRange } from "@/lib/dates";
import { findProjectByTranslationKey, getCertifications, getEducation } from "@/lib/portfolio";
import { projectRoutePath } from "@/lib/routing/route-manifest";
import { breadcrumbJsonLd, graph } from "@/lib/seo/jsonld";
import { assetUrl, getBasePath, getSiteUrl, localizePath } from "@/lib/url";

export const EducationPage = () => {
  const { t } = useTranslation();
  const { locale } = useLocale();
  const { manifest, site, features } = usePortfolio();
  const entries = getEducation(manifest, locale);
  const certifications = getCertifications(manifest, locale);
  const name = site.localizedNames[locale];
  const homePath = localizePath(locale, "/");
  const pagePath = localizePath(locale, "/education/");
  const siteUrl = getSiteUrl();
  const basePath = getBasePath();
  const breadcrumbs = breadcrumbJsonLd(
    [
      { name: t("nav.home"), path: homePath },
      { name: t("education.title"), path: pagePath },
    ],
    siteUrl,
    basePath,
  );

  return (
    <>
      <PageSeo
        title={`${t("education.seoTitle")} — ${name}`}
        description={t("education.seoDescription")}
        path={pagePath}
        jsonLd={graph(breadcrumbs)}
      />
      <PageHeader
        eyebrow={t("education.eyebrow")}
        title={t("education.title")}
        description={t("education.description")}
        breadcrumbs={[{ label: t("nav.home"), href: homePath }, { label: t("education.title") }]}
      />

      <section className="section">
        <div className="shell space-y-12">
          {entries.length === 0 && certifications.length === 0 ? (
            <EmptyState
              icon={GraduationCap}
              title={t("education.emptyTitle")}
              body={t("education.emptyBody")}
              action={
                features.resume ? (
                  <Button asChild>
                    <Link to={localizePath(locale, "/resume/")}>{t("common.viewResume")}</Link>
                  </Button>
                ) : undefined
              }
            />
          ) : (
            <>
              {entries.length > 0 && (
                <div className="grid gap-5 lg:grid-cols-2">
                  {entries.map((entry) => {
                    const range = formatDateRange(
                      entry.startDate,
                      entry.endDate,
                      entry.current,
                      locale,
                      t("common.present"),
                    );
                    const projects = entry.projects
                      .map((key) => findProjectByTranslationKey(manifest, locale, key))
                      .filter(
                        (project): project is NonNullable<typeof project> => project !== null,
                      );
                    return (
                      <article
                        key={entry.id}
                        className="bento-card flex h-full flex-col p-6 sm:p-7"
                        data-education-entry={entry.slug}
                      >
                        <div className="flex items-start justify-between gap-4">
                          <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-xl border border-primary/20 bg-accent text-accent-foreground">
                            <GraduationCap className="size-5" aria-hidden="true" />
                          </span>
                          {entry.current && (
                            <Badge variant="success">{t("education.current")}</Badge>
                          )}
                        </div>
                        <h2 className="mt-5 font-display text-[1.45rem] leading-snug font-semibold tracking-[-0.015em] text-foreground">
                          {entry.degree}
                        </h2>
                        <p className="mt-1.5 text-sm font-medium text-primary">
                          {entry.fieldOfStudy}
                        </p>
                        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                          {entry.institution}
                          {entry.location ? ` · ${entry.location}` : ""}
                        </p>
                        {range && (
                          <p className="mt-3 inline-flex w-fit rounded-full border border-border bg-background px-3 py-1 font-mono text-[0.7rem] text-muted-foreground">
                            {range}
                          </p>
                        )}
                        {entry.description && (
                          <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
                            {entry.description}
                          </p>
                        )}

                        {entry.coursework.length > 0 && (
                          <div className="mt-5">
                            <h3 className="meta-label">{t("education.coursework")}</h3>
                            <ul className="mt-2 flex flex-wrap gap-1.5">
                              {entry.coursework.map((course) => (
                                <li key={course}>
                                  <Badge variant="outline" className="font-normal">
                                    {course}
                                  </Badge>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}

                        {projects.length > 0 && (
                          <div className="mt-5">
                            <h3 className="meta-label">{t("education.projects")}</h3>
                            <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1.5">
                              {projects.map((project) => (
                                <li key={project.id}>
                                  <Link
                                    to={projectRoutePath(locale, project.slug)}
                                    className="link-underline text-sm font-medium text-primary"
                                  >
                                    {project.title}
                                  </Link>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}

                        {(entry.certificateUrl || entry.certificateImage) && (
                          <div className="mt-auto flex flex-wrap items-center gap-3 border-t border-border pt-5">
                            {entry.certificateImage && (
                              <img
                                src={assetUrl(entry.certificateImage)}
                                alt={`${entry.degree} — ${entry.institution}`}
                                loading="lazy"
                                decoding="async"
                                className="h-20 w-auto rounded-lg border border-border bg-card object-cover"
                              />
                            )}
                            {entry.certificateUrl && (
                              <Button asChild variant="outline" size="sm" className="rounded-full">
                                <a
                                  href={entry.certificateUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                >
                                  {t("education.certificate")}
                                  <ExternalLink aria-hidden="true" />
                                </a>
                              </Button>
                            )}
                          </div>
                        )}
                      </article>
                    );
                  })}
                </div>
              )}

              {certifications.length > 0 && (
                <div aria-labelledby="certifications-title">
                  <div className="mb-5">
                    <h2 id="certifications-title" className="section-title">
                      {t("education.certificationsTitle")}
                    </h2>
                    <p className="mt-2 max-w-[60ch] text-sm leading-relaxed text-muted-foreground">
                      {t("education.certificationsDescription")}
                    </p>
                  </div>
                  <div className="grid gap-4 md:grid-cols-2">
                    {certifications.map((certification) => {
                      const issued = formatDate(certification.issuedAt, locale, { month: "long" });
                      const expires = formatDate(certification.expiresAt, locale, {
                        month: "long",
                      });
                      return (
                        <article
                          key={certification.id}
                          className="bento-card flex h-full flex-col p-5 sm:p-6"
                          data-certification-entry={certification.slug}
                        >
                          <div className="flex items-start gap-3">
                            <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl border border-primary/20 bg-accent text-accent-foreground">
                              <Award className="size-[1.15rem]" aria-hidden="true" />
                            </span>
                            <div className="min-w-0">
                              <h3 className="font-heading text-[1rem] leading-snug font-bold text-foreground">
                                {certification.name}
                              </h3>
                              <p className="mt-1 text-sm text-muted-foreground">
                                {certification.issuer}
                              </p>
                            </div>
                          </div>
                          {certification.description && (
                            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                              {certification.description}
                            </p>
                          )}
                          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted-foreground">
                            {issued && (
                              <span>
                                {t("education.issued")}: {issued}
                              </span>
                            )}
                            {expires && (
                              <span>
                                {t("education.expires")}: {expires}
                              </span>
                            )}
                          </div>
                          {certification.credentialUrl && (
                            <div className="mt-5 border-t border-border pt-4">
                              <Button asChild variant="outline" size="sm" className="rounded-full">
                                <a
                                  href={certification.credentialUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                >
                                  {t("education.credential")}
                                  <ExternalLink aria-hidden="true" />
                                </a>
                              </Button>
                            </div>
                          )}
                        </article>
                      );
                    })}
                  </div>
                </div>
              )}
            </>
          )}

          <div className="bento-card grid gap-5 p-6 sm:grid-cols-[auto_minmax(0,1fr)] sm:items-start sm:p-8">
            <span className="inline-flex size-12 items-center justify-center rounded-2xl border border-primary/20 bg-accent text-accent-foreground">
              <BookOpenCheck className="size-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="section-title text-[1.45rem]">
                {t("education.lifeLongLearningTitle")}
              </h2>
              <p className="mt-2 max-w-[68ch] text-sm leading-relaxed text-muted-foreground">
                {t("education.lifeLongLearningBody")}
              </p>
            </div>
          </div>
        </div>
      </section>
    </>
  );
};
