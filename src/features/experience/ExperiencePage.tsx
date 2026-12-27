import { Briefcase, MapPin } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { useLocale } from "@/app/LocaleProvider";
import { usePortfolio } from "@/app/PortfolioProvider";
import { EmptyState } from "@/components/common/EmptyState";
import { PageHeader } from "@/components/common/PageHeader";
import { PageSeo } from "@/components/seo/Seo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDateRange } from "@/lib/dates";
import { getEmploymentTypeLabel, getWorkArrangementLabel } from "@/lib/labels";
import { findProjectByTranslationKey, getExperience } from "@/lib/portfolio";
import { projectRoutePath } from "@/lib/routing/route-manifest";
import { breadcrumbJsonLd, graph } from "@/lib/seo/jsonld";
import { getBasePath, getSiteUrl, localizePath } from "@/lib/url";

export const ExperiencePage = () => {
  const { t } = useTranslation();
  const { locale } = useLocale();
  const { manifest, site, features } = usePortfolio();
  const entries = getExperience(manifest, locale);
  const name = site.localizedNames[locale];
  const homePath = localizePath(locale, "/");
  const pagePath = localizePath(locale, "/experience/");
  const siteUrl = getSiteUrl();
  const basePath = getBasePath();
  const breadcrumbs = breadcrumbJsonLd(
    [
      { name: t("nav.home"), path: homePath },
      { name: t("experience.title"), path: pagePath },
    ],
    siteUrl,
    basePath,
  );

  return (
    <>
      <PageSeo
        title={`${t("experience.seoTitle")} — ${name}`}
        description={t("experience.seoDescription")}
        path={pagePath}
        jsonLd={graph(breadcrumbs)}
      />
      <PageHeader
        eyebrow={t("experience.eyebrow")}
        title={t("experience.title")}
        description={t("experience.description")}
        breadcrumbs={[{ label: t("nav.home"), href: homePath }, { label: t("experience.title") }]}
      />

      <section className="section">
        <div className="shell">
          {entries.length === 0 ? (
            <EmptyState
              icon={Briefcase}
              title={t("experience.emptyTitle")}
              body={t("experience.emptyBody")}
              action={
                features.resume ? (
                  <Button asChild>
                    <Link to={localizePath(locale, "/resume/")}>{t("common.viewResume")}</Link>
                  </Button>
                ) : undefined
              }
              secondaryAction={
                features.projects ? (
                  <Button asChild variant="outline">
                    <Link to={localizePath(locale, "/projects/")}>{t("nav.projects")}</Link>
                  </Button>
                ) : undefined
              }
            />
          ) : (
            <>
              <p className="mb-8 text-sm text-muted-foreground">{t("experience.sortNote")}</p>
              <ol className="relative mx-auto max-w-4xl">
                {entries.map((entry, index) => {
                  const range = formatDateRange(
                    entry.startDate,
                    entry.endDate,
                    entry.current,
                    locale,
                    t("common.present"),
                  );
                  const relatedProjects = entry.relatedProjects
                    .map((key) => findProjectByTranslationKey(manifest, locale, key))
                    .filter((project): project is NonNullable<typeof project> => project !== null);
                  return (
                    <li
                      key={entry.id}
                      className="relative grid gap-3 pb-8 ps-7 last:pb-0 sm:grid-cols-[10rem_minmax(0,1fr)] sm:gap-6 sm:ps-9"
                      data-experience-entry={entry.slug}
                    >
                      {index < entries.length - 1 && (
                        <span
                          aria-hidden="true"
                          className="absolute top-3 bottom-0 start-[0.4375rem] w-px bg-border"
                        />
                      )}
                      <span
                        aria-hidden="true"
                        className="absolute top-2 start-0 size-3.5 rounded-full border-2 border-background bg-primary shadow-[0_0_0_1px_var(--primary)]"
                      />
                      <div className="pt-0.5">
                        <p className="font-mono text-xs leading-relaxed font-medium tracking-tight text-primary">
                          {range ?? entry.startDate}
                        </p>
                        {entry.current && (
                          <Badge variant="success" className="mt-2">
                            {t("experience.current")}
                          </Badge>
                        )}
                      </div>
                      <article className="bento-card p-5 sm:p-6">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <h2 className="font-heading text-[1.1rem] leading-snug font-bold text-foreground">
                              {entry.position}
                            </h2>
                            <p className="mt-1 text-sm font-medium text-muted-foreground">
                              {entry.organization}
                            </p>
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <Badge variant="secondary">
                              {getEmploymentTypeLabel(t, entry.employmentType)}
                            </Badge>
                            {entry.workArrangement && (
                              <Badge variant="outline">
                                {getWorkArrangementLabel(t, entry.workArrangement)}
                              </Badge>
                            )}
                          </div>
                        </div>

                        {entry.location && (
                          <p className="mt-3 inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                            <MapPin className="size-3.5 text-primary" aria-hidden="true" />
                            {entry.location}
                          </p>
                        )}

                        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                          {entry.description}
                        </p>

                        {entry.responsibilities.length > 0 && (
                          <div className="mt-5">
                            <h3 className="meta-label">{t("experience.responsibilities")}</h3>
                            <ul className="mt-2 list-disc space-y-1.5 ps-5 text-sm leading-relaxed text-foreground marker:text-primary">
                              {entry.responsibilities.map((item) => (
                                <li key={item}>{item}</li>
                              ))}
                            </ul>
                          </div>
                        )}

                        {entry.achievements.length > 0 && (
                          <div className="mt-4">
                            <h3 className="meta-label">{t("experience.achievements")}</h3>
                            <ul className="mt-2 list-disc space-y-1.5 ps-5 text-sm leading-relaxed text-foreground marker:text-primary">
                              {entry.achievements.map((item) => (
                                <li key={item}>{item}</li>
                              ))}
                            </ul>
                          </div>
                        )}

                        {entry.technologies.length > 0 && (
                          <div className="mt-5">
                            <h3 className="meta-label">{t("experience.technologies")}</h3>
                            <ul className="mt-2 flex flex-wrap gap-1.5">
                              {entry.technologies.map((tech) => (
                                <li key={tech}>
                                  <Badge variant="outline" className="font-mono font-medium">
                                    {tech}
                                  </Badge>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}

                        {relatedProjects.length > 0 && (
                          <div className="mt-5 border-t border-border pt-4">
                            <h3 className="meta-label">{t("experience.relatedProjects")}</h3>
                            <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1.5">
                              {relatedProjects.map((project) => (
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
                      </article>
                    </li>
                  );
                })}
              </ol>
            </>
          )}
        </div>
      </section>
    </>
  );
};
