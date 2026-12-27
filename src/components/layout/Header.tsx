import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { useLocale } from "@/app/LocaleProvider";
import { usePortfolio } from "@/app/PortfolioProvider";
import { GlobalSearch } from "@/features/search/GlobalSearch";
import { DesktopNavigation } from "@/components/navigation/DesktopNavigation";
import { LanguageSwitcher } from "@/components/navigation/LanguageSwitcher";
import { MobileNavigation } from "@/components/navigation/MobileNavigation";
import { ThemeSwitcher } from "@/components/navigation/ThemeSwitcher";
import { Button } from "@/components/ui/button";
import { localizePath } from "@/lib/url";
import { BrandName } from "./BrandName";

export const Header = () => {
  const { t } = useTranslation();
  const { locale } = useLocale();
  const { features } = usePortfolio();

  return (
    <header
      data-site-header="true"
      className="sticky top-0 z-40 border-b border-border bg-background/90 backdrop-blur-md supports-[backdrop-filter]:bg-background/82"
    >
      <div className="shell flex h-16 items-center gap-3 lg:h-[4.5rem] lg:gap-4">
        <BrandName variant="header" className="shrink-0" />
        <DesktopNavigation className="mx-auto" />
        <div className="ms-auto flex shrink-0 items-center gap-1.5 lg:ms-0 lg:gap-2">
          {features.globalSearch && <GlobalSearch />}
          {features.themeSwitcher && (
            <div className="hidden md:block">
              <ThemeSwitcher />
            </div>
          )}
          {features.internationalization && (
            <div className="hidden sm:block">
              <LanguageSwitcher variant="dropdown" />
            </div>
          )}
          {features.resume && (
            <Button
              asChild
              variant="outline"
              size="sm"
              className="hidden h-9 rounded-full px-4 xl:inline-flex"
            >
              <Link to={localizePath(locale, "/resume/")}>{t("nav.resume")}</Link>
            </Button>
          )}
          <MobileNavigation />
        </div>
      </div>
    </header>
  );
};
