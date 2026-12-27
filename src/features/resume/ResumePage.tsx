import { Download, Mail, MapPin, Printer } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { useLocale } from "@/app/LocaleProvider";
import { usePortfolio } from "@/app/PortfolioProvider";
import { GithubIcon, LinkedinIcon } from "@/components/common/BrandIcons";
import { Breadcrumbs } from "@/components/common/Breadcrumbs";
import { PageSeo } from "@/components/seo/Seo";
import { Button } from "@/components/ui/button";
import { formatDate, formatDateRange } from "@/lib/dates";
import {
  getCertifications,
  getEducation,
  getExperience,
  getFeaturedProjects,
  getLocalizedText,
  getProfile,
  getProjects,
  getSkillCategories,
} from "@/lib/portfolio";
import { breadcrumbJsonLd, graph } from "@/lib/seo/jsonld";
import { assetUrl, getBasePath, getSiteUrl, localizePath } from "@/lib/url";

const SectionTitle = ({ children }: { children: string }) => (
  <h2 className="border-b border-border pb-2 font-heading text-[0.7rem] font-bold tracking-[0.18em] text-primary uppercase print:text-[9pt]">
    {children}
  </h2>
);

export const ResumePage = () => {
  const { t } = useTranslation();
  const { locale, isRtl } = useLocale();
  const { manifest, site, brand, features } = usePortfolio();
  const profile = getProfile(manifest, locale);
  const name = site.localizedNames[locale];
  const homePath = localizePath(locale, "/");
  const resumePath = localizePath(locale, "/resume/");
  const careerPath = localizePath(locale, "/career/");
  const siteUrl = getSiteUrl();
  const basePath = getBasePath();

  const email = site.contact.email?.trim() || null;
  const github = site.contact.github?.trim() || null;
  const linkedin = site.contact.linkedin?.trim() || null;

  const experience = features.experience ? getExperience(manifest, locale) : [];
  const education = features.education ? getEducation(manifest, locale) : [];
  const certifications = features.education ? getCertifications(manifest, locale) : [];
  const skillCategories = features.skills ? getSkillCategories(manifest.skills, locale) : [];
  const skillCount = skillCategories.reduce((total, category) => total + category.skills.length, 0);
  const resumeProjects = features.projects
    ? (() => {
        const featured = getFeaturedProjects(manifest, locale, 3);
        return featured.length > 0 ? featured : getProjects(manifest, locale).slice(0, 3);
      })()
    : [];
  const languages = profile.languages;
  const updated = formatDate(profile.updatedAt, locale, { month: "long" });
  const resumePdfActive = Boolean(
    site.resumePdf.enabled && brand.resumePdf.available && brand.resumePdf.url,
  );
  const hasDetails =
    experience.length > 0 ||
    education.length > 0 ||
    skillCount > 0 ||
    resumeProjects.length > 0 ||
    certifications.length > 0;

  const breadcrumbs = breadcrumbJsonLd(
    [
      { name: t("nav.home"), path: homePath },
      { name: t("resume.seoTitle"), path: resumePath },
    ],
    siteUrl,
    basePath,
  );

  return (
    <>
      <PageSeo
        title={`${t("resume.seoTitle")} — ${name}`}
        description={t("resume.seoDescription")}
        path={resumePath}
        jsonLd={graph(breadcrumbs)}
      />

      <section className="section pt-7 sm:pt-9">
        <div className="shell max-w-5xl">
          <div
            className="mb-5 flex flex-wrap items-center justify-between gap-4 print:hidden"
            data-print-hidden="true"
          >
            <Breadcrumbs
              items={[{ label: t("nav.home"), href: homePath }, { label: t("resume.seoTitle") }]}
            />
            <Button asChild variant="ghost" size="sm" className="rounded-full">
              <Link to={careerPath}>{t("resume.backToCareer")}</Link>
            </Button>
          </div>

          <div className="mb-5 flex flex-col gap-4 print:hidden" data-print-hidden="true">
            <div className="flex flex-wrap items-center gap-3">
              {resumePdfActive && brand.resumePdf.url && (
                <Button asChild variant="outline" className="rounded-full">
                  <a href={assetUrl(brand.resumePdf.url)} download>
                    <Download aria-hidden="true" />
                    {t("resume.download")}
                  </a>
                </Button>
              )}
              <Button type="button" onClick={() => window.print()} className="rounded-full">
                <Printer aria-hidden="true" />
                {t("resume.print")}
              </Button>
            </div>
            {!resumePdfActive && (
              <p className="text-xs leading-relaxed text-muted-foreground">
                {t("resume.pdfUnavailable")} {t("resume.printHint")}
              </p>
            )}
          </div>

          <article
            className="resume-paper rounded-[calc(var(--radius)+8px)] border border-border bg-card p-6 text-card-foreground shadow-[var(--card-shadow)] sm:p-9 lg:p-11"
            data-resume-paper="true"
            dir={isRtl ? "rtl" : "ltr"}
          >
            <header className="border-b border-border pb-6">
              <p className="eyebrow print:hidden">{t("resume.eyebrow")}</p>
              <h1 className="mt-2 font-display text-[clamp(2.2rem,4vw,3rem)] leading-tight font-semibold tracking-[-0.025em] text-foreground print:mt-0 print:text-[24pt]">
                {name}
              </h1>
              <p className="mt-2 font-heading text-base font-semibold text-primary sm:text-lg">
                {profile.title}
              </p>
              <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted-foreground">
                {profile.location && (
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="size-3.5 text-primary" aria-hidden="true" />
                    {profile.location}
                  </span>
                )}
                {email && (
                  <a
                    href={`mailto:${email}`}
                    className="inline-flex min-h-8 items-center gap-1.5 rounded-sm font-medium text-foreground hover:text-primary hover:underline hover:underline-offset-4"
                  >
                    <Mail className="size-3.5 text-primary" aria-hidden="true" />
                    {email}
                  </a>
                )}
                {github && (
                  <a
                    href={github}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-8 items-center gap-1.5 rounded-sm font-medium text-foreground hover:text-primary hover:underline hover:underline-offset-4"
                  >
                    <GithubIcon className="size-3.5 text-primary" aria-hidden="true" />
                    {t("social.github")}
                    <span className="sr-only"> ({t("common.opensNewTab")})</span>
                  </a>
                )}
                {linkedin && (
                  <a
                    href={linkedin}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-8 items-center gap-1.5 rounded-sm font-medium text-foreground hover:text-primary hover:underline hover:underline-offset-4"
                  >
                    <LinkedinIcon className="size-3.5 text-primary" aria-hidden="true" />
                    {t("social.linkedin")}
                    <span className="sr-only"> ({t("common.opensNewTab")})</span>
                  </a>
                )}
              </div>
              {updated && (
                <p className="mt-3 text-[0.7rem] text-muted-foreground">
                  {t("resume.lastUpdated", { date: updated })}
                </p>
              )}
            </header>

            <div className="mt-7 space-y-8">
              <section>
                <SectionTitle>{t("resume.summary")}</SectionTitle>
                <p className="mt-3 max-w-[76ch] text-sm leading-relaxed text-foreground">
                  {profile.summary}
                </p>
                {profile.availability && (
                  <p className="mt-2 text-xs font-medium text-muted-foreground">
                    {t(`availability.${profile.availability}`)}
                  </p>
                )}
              </section>

              {experience.length > 0 && (
                <section>
                  <SectionTitle>{t("resume.experience")}</SectionTitle>
                  <div className="mt-4 space-y-5">
                    {experience.map((entry) => {
                      const range = formatDateRange(
                        entry.startDate,
                        entry.endDate,
                        entry.current,
                        locale,
                        t("common.present"),
                      );
                      return (
                        <div key={entry.id} data-resume-experience={entry.slug}>
                          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                            <h3 className="font-heading text-[0.95rem] font-bold text-foreground">
                              {entry.position}{" "}
                              <span className="font-medium text-muted-foreground">
                                · {entry.organization}
                              </span>
                            </h3>
                            {range && (
                              <p className="font-mono text-[0.7rem] text-primary">{range}</p>
                            )}
                          </div>
                          <p className="mt-1 text-xs text-muted-foreground">
                            {[
                              t(`employmentTypes.${entry.employmentType}`),
                              entry.location,
                              entry.workArrangement
                                ? t(`workArrangements.${entry.workArrangement}`)
                                : null,
                            ]
                              .filter(Boolean)
                              .join(" · ")}
                            {entry.current ? ` · ${t("experience.current")}` : ""}
                          </p>
                          <p className="mt-2 text-sm leading-relaxed text-foreground/90">
                            {entry.description}
                          </p>
                          {(entry.responsibilities.length > 0 || entry.achievements.length > 0) && (
                            <ul className="mt-2 list-disc space-y-1 ps-5 text-sm leading-relaxed text-muted-foreground marker:text-primary">
                              {[...entry.responsibilities, ...entry.achievements].map((item) => (
                                <li key={item}>{item}</li>
                              ))}
                            </ul>
                          )}
                          {entry.technologies.length > 0 && (
                            <p className="mt-2 text-xs text-muted-foreground">
                              <span className="font-semibold text-foreground">
                                {t("experience.technologies")}:
                              </span>{" "}
                              {entry.technologies.join(", ")}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}

              {resumeProjects.length > 0 && (
                <section>
                  <SectionTitle>{t("resume.selectedProjects")}</SectionTitle>
                  <div className="mt-4 space-y-4">
                    {resumeProjects.map((project) => (
                      <div key={project.id} data-resume-project={project.slug}>
                        <h3 className="font-heading text-[0.95rem] font-bold text-foreground">
                          {project.title}
                        </h3>
                        <p className="mt-1 text-sm leading-relaxed text-foreground/90">
                          {project.description}
                        </p>
                        {project.technologies.length > 0 && (
                          <p className="mt-1.5 text-xs text-muted-foreground">
                            <span className="font-semibold text-foreground">
                              {t("projects.technologies")}:
                            </span>{" "}
                            {project.technologies.join(", ")}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {education.length > 0 && (
                <section>
                  <SectionTitle>{t("resume.education")}</SectionTitle>
                  <div className="mt-4 space-y-4">
                    {education.map((entry) => {
                      const range = formatDateRange(
                        entry.startDate,
                        entry.endDate,
                        entry.current,
                        locale,
                        t("common.present"),
                      );
                      return (
                        <div key={entry.id} data-resume-education={entry.slug}>
                          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                            <h3 className="font-heading text-[0.95rem] font-bold text-foreground">
                              {entry.degree}{" "}
                              <span className="font-medium text-muted-foreground">
                                · {entry.institution}
                              </span>
                            </h3>
                            {range && (
                              <p className="font-mono text-[0.7rem] text-primary">{range}</p>
                            )}
                          </div>
                          <p className="mt-1 text-xs text-muted-foreground">
                            {[entry.fieldOfStudy, entry.location].filter(Boolean).join(" · ")}
                          </p>
                          {entry.description && (
                            <p className="mt-2 text-sm leading-relaxed text-foreground/90">
                              {entry.description}
                            </p>
                          )}
                          {entry.coursework.length > 0 && (
                            <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                              <span className="font-semibold text-foreground">
                                {t("education.coursework")}:
                              </span>{" "}
                              {entry.coursework.join(", ")}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}

              {skillCategories.length > 0 && (
                <section>
                  <SectionTitle>{t("resume.skills")}</SectionTitle>
                  <div className="mt-4 grid gap-x-8 gap-y-3 sm:grid-cols-2">
                    {skillCategories.map((category) => (
                      <div key={category.id}>
                        <h3 className="font-heading text-xs font-bold text-foreground">
                          {getLocalizedText(category.title, locale)}
                        </h3>
                        <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                          {category.skills.map((skill) => skill.name).join(", ")}
                        </p>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {certifications.length > 0 && (
                <section>
                  <SectionTitle>{t("resume.certifications")}</SectionTitle>
                  <div className="mt-4 space-y-3">
                    {certifications.map((certification) => {
                      const issued = formatDate(certification.issuedAt, locale, { month: "long" });
                      return (
                        <div key={certification.id}>
                          <p className="text-sm font-semibold text-foreground">
                            {certification.name}{" "}
                            <span className="font-normal text-muted-foreground">
                              · {certification.issuer}
                            </span>
                          </p>
                          <p className="mt-0.5 text-xs text-muted-foreground">
                            {[
                              issued ? `${t("education.issued")}: ${issued}` : null,
                              certification.credentialUrl ? certification.credentialUrl : null,
                            ]
                              .filter(Boolean)
                              .join(" · ")}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}

              {languages.length > 0 && (
                <section>
                  <SectionTitle>{t("resume.languages")}</SectionTitle>
                  <ul className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm">
                    {languages.map((language) => (
                      <li key={language.name}>
                        <span className="font-semibold text-foreground">{language.name}</span>
                        {language.level ? (
                          <span className="text-muted-foreground"> — {language.level}</span>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              {!hasDetails && (
                <p className="rounded-xl border border-border bg-muted/30 px-4 py-3 text-sm leading-relaxed text-muted-foreground print:hidden">
                  {t("resume.emptyNote")}
                </p>
              )}

              {hasDetails && (
                <p className="text-xs leading-relaxed text-muted-foreground print:hidden">
                  {t("resume.printHint")}
                </p>
              )}
            </div>
          </article>
        </div>
      </section>
    </>
  );
};
