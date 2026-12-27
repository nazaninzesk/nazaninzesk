import { ArrowRight, ExternalLink, Mail } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { useLocale } from "@/app/LocaleProvider";
import { usePortfolio } from "@/app/PortfolioProvider";
import { EmptyState } from "@/components/common/EmptyState";
import { PageHeader } from "@/components/common/PageHeader";
import { PageSeo } from "@/components/seo/Seo";
import { Button } from "@/components/ui/button";
import { GithubIcon, LinkedinIcon } from "@/components/common/BrandIcons";
import { getConfiguredSocialLinks } from "@/config/social-links";
import { getAvailabilityLabel } from "@/lib/labels";
import { getProfile } from "@/lib/portfolio";
import { breadcrumbJsonLd, graph } from "@/lib/seo/jsonld";
import { getBasePath, getSiteUrl, localizePath } from "@/lib/url";
import { ContactForm } from "./ContactForm";

const CHANNEL_ICONS = {
  github: GithubIcon,
  linkedin: LinkedinIcon,
  email: Mail,
} as const;

export const ContactPage = () => {
  const { t } = useTranslation();
  const { locale } = useLocale();
  const { manifest, features, site } = usePortfolio();
  const profile = getProfile(manifest, locale);
  const siteUrl = getSiteUrl();
  const basePath = getBasePath();
  const homePath = localizePath(locale, "/");
  const pagePath = localizePath(locale, "/contact/");
  const profilePath = localizePath(locale, "/about/");
  const channels = getConfiguredSocialLinks(site);
  const formActive = Boolean(
    features.contactForm && site.contactForm.endpoint && site.contactForm.providerName,
  );

  const breadcrumbs = breadcrumbJsonLd(
    [
      { name: t("nav.home"), path: homePath },
      { name: t("contact.title"), path: pagePath },
    ],
    siteUrl,
    basePath,
  );

  return (
    <>
      <PageSeo
        title={`${t("contact.seoTitle")} — ${site.localizedNames[locale]}`}
        description={t("contact.seoDescription")}
        path={pagePath}
        jsonLd={graph(breadcrumbs)}
      />
      <PageHeader
        eyebrow={t("contact.eyebrow")}
        title={t("contact.title")}
        description={t("contact.description")}
        breadcrumbs={[{ label: t("nav.home"), href: homePath }, { label: t("contact.title") }]}
      >
        {profile.availability && (
          <p className="mt-5 inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1.5 text-xs font-semibold text-foreground">
            <span className="size-2 rounded-full bg-primary" aria-hidden="true" />
            {t("contact.availability")}: {getAvailabilityLabel(t, profile.availability)}
          </p>
        )}
      </PageHeader>

      <section className="section">
        <div className="shell">
          <div
            className={
              formActive ? "grid gap-8 lg:grid-cols-[0.9fr_1.1fr] lg:items-start" : "grid gap-8"
            }
          >
            <div>
              <h2 className="section-title text-[1.55rem]">{t("contact.channelsTitle")}</h2>
              {channels.length > 0 ? (
                <ul className="mt-5 grid gap-4 sm:grid-cols-2">
                  {channels.map((channel) => {
                    const Icon = CHANNEL_ICONS[channel.id];
                    const label = t(channel.labelKey);
                    const displayValue =
                      channel.id === "email"
                        ? (site.contact.email ?? channel.href.replace(/^mailto:/, ""))
                        : channel.href.replace(/^https?:\/\//, "").replace(/\/$/, "");
                    return (
                      <li key={channel.id}>
                        <a
                          href={channel.href}
                          {...(channel.external
                            ? { target: "_blank", rel: "noopener noreferrer" }
                            : {})}
                          data-contact-channel={channel.id}
                          className="group bento-card flex h-full items-start gap-4 p-5 transition-[border-color,box-shadow] duration-200 hover:border-primary/35 hover:shadow-[var(--card-shadow)]"
                        >
                          <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-xl border border-primary/20 bg-accent text-accent-foreground">
                            <Icon className="size-5" aria-hidden="true" />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="meta-label block">{label}</span>
                            <span className="mt-1 block break-words text-sm font-semibold text-foreground group-hover:text-primary">
                              {displayValue}
                            </span>
                            {channel.external && (
                              <span className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-primary">
                                {t("common.external")}
                                <ExternalLink className="size-3" aria-hidden="true" />
                                <span className="sr-only"> ({t("common.opensNewTab")})</span>
                              </span>
                            )}
                          </span>
                        </a>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <EmptyState
                  icon={Mail}
                  title={t("contact.channelsEmptyTitle")}
                  body={t("contact.channelsEmptyBody")}
                  className="mt-5"
                  action={
                    features.resume ? (
                      <Button asChild>
                        <Link to={localizePath(locale, "/resume/")}>{t("common.viewResume")}</Link>
                      </Button>
                    ) : undefined
                  }
                  secondaryAction={
                    features.about ? (
                      <Button asChild variant="outline">
                        <Link to={profilePath}>
                          {t("nav.about")}
                          <ArrowRight className="rtl:rotate-180" aria-hidden="true" />
                        </Link>
                      </Button>
                    ) : undefined
                  }
                />
              )}

              {!formActive && channels.length > 0 && (
                <p className="mt-5 text-sm leading-relaxed text-muted-foreground">
                  {t("contact.formDisabledNote")}
                </p>
              )}
            </div>

            {formActive && site.contactForm.endpoint && site.contactForm.providerName && (
              <ContactForm
                endpoint={site.contactForm.endpoint}
                providerName={site.contactForm.providerName}
              />
            )}
          </div>
        </div>
      </section>
    </>
  );
};
