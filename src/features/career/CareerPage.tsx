import { ArrowRight, Award, Briefcase, FileText, GraduationCap, Sparkles } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { useLocale } from "@/app/LocaleProvider";
import { usePortfolio } from "@/app/PortfolioProvider";
import { PageHeader } from "@/components/common/PageHeader";
import { PageSeo } from "@/components/seo/Seo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDate, formatDateRange } from "@/lib/dates";
import {
  getCareerMilestones,
  getCertifications,
  getCoreSkills,
  getEducation,
  getExperience,
  getSkillCategories,
} from "@/lib/portfolio";
import { breadcrumbJsonLd, graph } from "@/lib/seo/jsonld";
import { getBasePath, getSiteUrl, localizePath } from "@/lib/url";
import { cn } from "@/lib/utils";

const HubLink = ({ to, children }: { to: string; children: string }) => (
  <Link
    to={to}
    className="group inline-flex min-h-10 items-center gap-1.5 rounded-sm text-sm font-semibold text-primary hover:text-primary-hover"
  >
    {children}
    <ArrowRight
      className="size-3.5 transition-transform group-hover:translate-x-0.5 rtl:rotate-180 rtl:group-hover:-translate-x-0.5"
      aria-hidden="true"
    />
  </Link>
);

export const CareerPage = () => {
  const { t } = useTranslation();
  const { locale } = useLocale();
  const { manifest, site, features } = usePortfolio();
  const name = site.localizedNames[locale];
  const homePath = localizePath(locale, "/");
  const careerPath = localizePath(locale, "/career/");
  const experiencePath = localizePath(locale, "/experience/");
  const educationPath = localizePath(locale, "/education/");
  const skillsPath = localizePath(locale, "/skills/");
  const resumePath = localizePath(locale, "/resume/");
  const siteUrl = getSiteUrl();
  const basePath = getBasePath();

  const experience = features.experience ? getExperience(manifest, locale) : [];
  const education = features.education ? getEducation(manifest, locale) : [];
  const certifications = features.education ? getCertifications(manifest, locale) : [];
  const skillCategories = features.skills ? getSkillCategories(manifest.skills, locale) : [];
  const coreSkills = features.skills ? getCoreSkills(manifest.skills, locale).slice(0, 6) : [];
  const milestones = getCareerMilestones(manifest, locale, 5);

  const breadcrumbs = breadcrumbJsonLd(
    [
      { name: t("nav.home"), path: homePath },
      { name: t("career.title"), path: careerPath },
    ],
    siteUrl,
    basePath,
  );

  const hubCards = [
    features.experience
      ? {
          id: "experience",
          icon: Briefcase,
          title: t("career.experienceTitle"),
          body: t("career.experienceBody"),
          href: experiencePath,
          linkLabel: t("career.experienceLink"),
        }
      : null,
    features.education
      ? {
          id: "education",
          icon: GraduationCap,
          title: t("career.educationTitle"),
          body: t("career.educationBody"),
          href: educationPath,
          linkLabel: t("career.educationLink"),
        }
      : null,
    features.skills
      ? {
          id: "skills",
          icon: Sparkles,
          title: t("career.skillsTitle"),
          body: t("career.skillsBody"),
          href: skillsPath,
          linkLabel: t("career.skillsLink"),
        }
      : null,
  ].filter((item): item is NonNullable<typeof item> => item !== null);

  return (
    <>
      <PageSeo
        title={`${t("career.seoTitle")} — ${name}`}
        description={t("career.seoDescription")}
        path={careerPath}
        jsonLd={graph(breadcrumbs)}
      />
      <PageHeader
        eyebrow={t("career.eyebrow")}
        title={t("career.title")}
        description={t("career.description")}
        breadcrumbs={[{ label: t("nav.home"), href: homePath }, { label: t("career.title") }]}
      />

      <section className="section">
        <div className="shell">
          <div
            className={cn(
              "grid gap-4",
              hubCards.length >= 2 && "md:grid-cols-2",
              hubCards.length === 3 && "lg:grid-cols-3",
            )}
          >
            {hubCards.map((card) => {
              const Icon = card.icon;
              return (
                <article
                  key={card.id}
                  className="bento-card flex h-full flex-col p-5 sm:p-6"
                  data-career-card={card.id}
                >
                  <span className="inline-flex size-11 items-center justify-center rounded-xl border border-primary/20 bg-accent text-accent-foreground">
                    <Icon className="size-5" aria-hidden="true" />
                  </span>
                  <h2 className="section-title mt-5 text-[1.5rem]">{card.title}</h2>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{card.body}</p>

                  <div className="mt-5 flex-1 rounded-xl border border-border bg-background/60 p-3.5">
                    {card.id === "experience" &&
                      (experience.length > 0 ? (
                        <ul className="space-y-3">
                          {experience.slice(0, 2).map((entry) => {
                            const range = formatDateRange(
                              entry.startDate,
                              entry.endDate,
                              entry.current,
                              locale,
                              t("common.present"),
                            );
                            return (
                              <li key={entry.id}>
                                <div className="flex items-start justify-between gap-2">
                                  <p className="text-sm font-semibold text-foreground">
                                    {entry.position}
                                  </p>
                                  {entry.current && (
                                    <Badge
                                      variant="success"
                                      className="px-1.5 py-0 text-[0.625rem]"
                                    >
                                      {t("common.current")}
                                    </Badge>
                                  )}
                                </div>
                                <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                                  {entry.organization}
                                  {range ? ` · ${range}` : ""}
                                </p>
                              </li>
                            );
                          })}
                        </ul>
                      ) : (
                        <p className="text-sm text-muted-foreground">{t("career.emptyPreview")}</p>
                      ))}
                    {card.id === "education" &&
                      (education.length > 0 ? (
                        <ul className="space-y-3">
                          {education.slice(0, 2).map((entry) => {
                            const range = formatDateRange(
                              entry.startDate,
                              entry.endDate,
                              entry.current,
                              locale,
                              t("common.present"),
                            );
                            return (
                              <li key={entry.id}>
                                <p className="text-sm font-semibold text-foreground">
                                  {entry.degree}
                                </p>
                                <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                                  {entry.institution}
                                  {range ? ` · ${range}` : ""}
                                </p>
                              </li>
                            );
                          })}
                        </ul>
                      ) : (
                        <p className="text-sm text-muted-foreground">{t("career.emptyPreview")}</p>
                      ))}
                    {card.id === "skills" &&
                      (skillCategories.length > 0 ? (
                        <ul className="flex flex-wrap gap-1.5">
                          {coreSkills.map((skill) => (
                            <li key={skill.name}>
                              <Badge variant="outline" className="font-normal">
                                {skill.name}
                              </Badge>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-sm text-muted-foreground">{t("career.emptyPreview")}</p>
                      ))}
                  </div>

                  <div className="mt-4">
                    <HubLink to={card.href}>{card.linkLabel}</HubLink>
                  </div>
                </article>
              );
            })}
          </div>

          {features.education && certifications.length > 0 && (
            <div className="mt-14" aria-labelledby="career-certifications-title">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className="eyebrow">{t("career.certificationsTitle")}</p>
                  <h2 id="career-certifications-title" className="section-title mt-2.5">
                    {t("career.certificationsTitle")}
                  </h2>
                  <p className="mt-2 max-w-[58ch] text-sm leading-relaxed text-muted-foreground">
                    {t("career.certificationsBody")}
                  </p>
                </div>
                <HubLink to={educationPath}>{t("nav.education")}</HubLink>
              </div>
              <ul className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {certifications.map((certification) => {
                  const issued = formatDate(certification.issuedAt, locale, { month: "long" });
                  return (
                    <li
                      key={certification.id}
                      className="bento-card flex h-full items-start gap-3.5 p-5"
                    >
                      <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl border border-primary/20 bg-accent text-accent-foreground">
                        <Award className="size-[1.15rem]" aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <h3 className="font-heading text-sm leading-snug font-bold text-foreground">
                          {certification.name}
                        </h3>
                        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                          {certification.issuer}
                          {issued ? ` · ${issued}` : ""}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </div>
      </section>

      {milestones.length > 0 && (
        <section
          className="border-y border-border bg-card/35 py-14 sm:py-16"
          aria-labelledby="milestones-title"
        >
          <div className="shell grid gap-9 lg:grid-cols-[0.75fr_1.25fr] lg:gap-14">
            <div>
              <p className="eyebrow">{t("career.eyebrow")}</p>
              <h2 id="milestones-title" className="section-title mt-2.5">
                {t("career.milestonesTitle")}
              </h2>
            </div>
            <ol className="relative">
              {milestones.map((milestone, index) => {
                const dateText =
                  milestone.date.length === 7
                    ? formatDateRange(milestone.date, null, false, locale, t("common.present"))
                    : formatDate(milestone.date, locale);
                return (
                  <li
                    key={milestone.id}
                    className="relative grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 pb-6 last:pb-0"
                  >
                    <span className="relative flex w-4 justify-center">
                      {index < milestones.length - 1 && (
                        <span
                          aria-hidden="true"
                          className="absolute top-3 bottom-[-0.25rem] w-px bg-border"
                        />
                      )}
                      <span className="relative mt-1.5 size-2.5 rounded-full border-2 border-card bg-primary" />
                    </span>
                    <div>
                      <p className="font-mono text-xs font-medium text-primary">{dateText}</p>
                      <div className="mt-1 flex flex-wrap items-center gap-2">
                        <h3 className="font-heading text-[0.95rem] leading-snug font-bold text-foreground">
                          {milestone.title}
                        </h3>
                        {milestone.kind !== "experience" && (
                          <Badge variant="outline" className="px-1.5 py-0 text-[0.625rem]">
                            {milestone.kind === "education"
                              ? t("nav.education")
                              : t("career.certificationsTitle")}
                          </Badge>
                        )}
                        {milestone.current && (
                          <Badge variant="success" className="px-1.5 py-0 text-[0.625rem]">
                            {t("common.current")}
                          </Badge>
                        )}
                      </div>
                      <p className="mt-0.5 text-sm text-muted-foreground">{milestone.subtitle}</p>
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>
        </section>
      )}

      {features.resume && (
        <section className="section">
          <div className="shell">
            <div className="bento-card flex flex-col gap-6 p-7 sm:flex-row sm:items-center sm:justify-between sm:p-9">
              <div className="max-w-2xl">
                <p className="eyebrow">{t("resume.eyebrow")}</p>
                <h2 className="section-title mt-2.5">{t("career.resumeTitle")}</h2>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground sm:text-[0.9375rem]">
                  {t("career.resumeBody")}
                </p>
              </div>
              <Button asChild size="lg" className="shrink-0 rounded-full">
                <Link to={resumePath}>
                  <FileText aria-hidden="true" />
                  {t("career.resumeCta")}
                </Link>
              </Button>
            </div>
          </div>
        </section>
      )}
    </>
  );
};
