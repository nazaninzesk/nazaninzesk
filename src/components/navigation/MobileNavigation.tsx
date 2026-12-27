import { Menu } from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useLocation } from "react-router";
import { useLocale } from "@/app/LocaleProvider";
import { usePortfolio } from "@/app/PortfolioProvider";
import { getConfiguredSocialLinks } from "@/config/social-links";
import { SocialLinks } from "@/components/common/SocialLinks";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  getVisibleCareerNavigation,
  getVisibleFooterExplore,
  getVisiblePrimaryNavigation,
  isNavActive,
} from "@/lib/navigation";
import { localizePath } from "@/lib/url";
import { cn } from "@/lib/utils";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { NAV_ICONS } from "./nav-icons";
import { ThemeSwitcher } from "./ThemeSwitcher";

const mobileLinkClass = (active: boolean) =>
  cn(
    "flex min-h-11 items-center gap-3 rounded-xl px-3 py-2 text-[0.9375rem] font-medium transition-colors duration-150",
    active
      ? "bg-primary text-primary-foreground"
      : "text-foreground hover:bg-muted focus-visible:bg-muted",
  );

export const MobileNavigation = () => {
  const { t } = useTranslation();
  const { locale, isRtl } = useLocale();
  const { features, manifest, site } = usePortfolio();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const items = getVisiblePrimaryNavigation(locale, features, manifest);
  const careerItems = getVisibleCareerNavigation(locale, features).filter(
    (item) => item.id !== "career-overview",
  );
  const secondaryItems = getVisibleFooterExplore(locale, features, manifest).filter(
    (item) => item.id === "bookshelf" || item.id === "beyond-code",
  );
  const socialLinks = getConfiguredSocialLinks(site);

  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  const close = () => setOpen(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={t("nav.openMenu")}
          data-mobile-menu-trigger="true"
          className="size-10 rounded-full border border-border bg-card text-foreground hover:bg-accent lg:hidden"
        >
          <Menu className="size-5" aria-hidden="true" />
        </Button>
      </SheetTrigger>
      <SheetContent
        side={isRtl ? "left" : "right"}
        closeLabel={t("nav.closeMenu")}
        className="w-[min(23rem,92vw)] gap-0 p-0 sm:max-w-sm"
      >
        <SheetHeader className="border-b border-border px-5 pt-5 pb-4 pe-14 text-start">
          <p className="eyebrow text-[0.65rem]">{site.localizedNames[locale]}</p>
          <SheetTitle className="mt-2 font-display text-2xl leading-tight font-semibold text-foreground">
            {t("nav.mobileTitle")}
          </SheetTitle>
          <SheetDescription className="text-sm leading-relaxed text-muted-foreground">
            {t("nav.mobileDescription")}
          </SheetDescription>
        </SheetHeader>

        <nav aria-label={t("nav.primary")} className="flex-1 overflow-y-auto px-4 py-4">
          <ul className="flex flex-col gap-2">
            {items.map((item) => {
              const Icon = NAV_ICONS[item.icon];
              const active = isNavActive(location.pathname, item.href);
              return (
                <li key={item.id}>
                  <Link
                    to={item.href}
                    onClick={close}
                    aria-current={active ? "page" : undefined}
                    data-mobile-nav-item={item.id}
                    className={mobileLinkClass(active)}
                  >
                    <Icon className="size-[1.125rem] shrink-0" aria-hidden="true" />
                    <span>{t(item.labelKey)}</span>
                  </Link>
                  {item.id === "career" && careerItems.length > 0 && (
                    <ul className="mt-1 ms-5 flex flex-col gap-0.5 border-s border-border ps-3">
                      {careerItems.map((child) => {
                        const ChildIcon = NAV_ICONS[child.icon];
                        const childActive = isNavActive(location.pathname, child.href);
                        return (
                          <li key={child.id}>
                            <Link
                              to={child.href}
                              onClick={close}
                              aria-current={childActive ? "page" : undefined}
                              className={cn(
                                "flex min-h-10 items-center gap-2.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors duration-150",
                                childActive
                                  ? "bg-accent text-accent-foreground"
                                  : "text-muted-foreground hover:bg-muted hover:text-foreground",
                              )}
                            >
                              <ChildIcon className="size-4 shrink-0" aria-hidden="true" />
                              <span>{t(child.labelKey)}</span>
                            </Link>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </li>
              );
            })}
          </ul>

          {secondaryItems.length > 0 && (
            <div className="mt-4 border-t border-border pt-4">
              <p className="meta-label px-3">{t("footer.explore")}</p>
              <ul className="mt-1 flex flex-col gap-0.5">
                {secondaryItems.map((item) => {
                  const Icon = NAV_ICONS[item.icon];
                  return (
                    <li key={item.id}>
                      <Link
                        to={item.href}
                        onClick={close}
                        className="flex min-h-11 items-center gap-3 rounded-xl px-3 py-2 text-[0.9375rem] font-medium text-muted-foreground transition-colors duration-150 hover:bg-muted hover:text-foreground"
                      >
                        <Icon className="size-[1.125rem] shrink-0" aria-hidden="true" />
                        <span>{t(item.labelKey)}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </nav>

        <div className="flex flex-col gap-4 border-t border-border bg-muted/25 px-5 py-5">
          {features.themeSwitcher && <ThemeSwitcher variant="labeled" />}
          {features.internationalization && (
            <LanguageSwitcher variant="inline" onNavigate={close} />
          )}
          {features.resume && (
            <Button asChild className="w-full">
              <Link to={localizePath(locale, "/resume/")} onClick={close}>
                {t("nav.resume")}
              </Link>
            </Button>
          )}
          {socialLinks.length > 0 && <SocialLinks links={socialLinks} className="justify-start" />}
        </div>
      </SheetContent>
    </Sheet>
  );
};
