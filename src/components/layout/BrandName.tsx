import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { useLocale } from "@/app/LocaleProvider";
import { usePortfolio } from "@/app/PortfolioProvider";
import { assetUrl, localizePath } from "@/lib/url";
import { cn } from "@/lib/utils";

/** Plain-text typographic identity. An optional logo renders only when explicitly enabled and validated. */
export const BrandName = ({
  variant = "header",
  className,
}: {
  variant?: "header" | "footer";
  className?: string;
}) => {
  const { t } = useTranslation();
  const { locale } = useLocale();
  const { site, brand } = usePortfolio();
  const name = site.localizedNames[locale];
  const logoActive = site.logo.enabled && brand.logo.available && Boolean(brand.logo.url);

  return (
    <Link
      to={localizePath(locale, "/")}
      aria-label={t("site.homeAria", { name })}
      data-brand-name="true"
      className={cn(
        "inline-flex items-center gap-2 rounded-sm font-display leading-none font-semibold tracking-[-0.015em] whitespace-nowrap transition-opacity duration-150 hover:opacity-80",
        variant === "header"
          ? "text-[1.12rem] text-foreground sm:text-[1.28rem]"
          : "text-[1.45rem] text-footer-foreground sm:text-[1.6rem]",
        className,
      )}
    >
      {logoActive && brand.logo.url && (
        <img
          src={assetUrl(brand.logo.url)}
          alt=""
          aria-hidden="true"
          className={variant === "header" ? "h-7 w-auto" : "h-8 w-auto"}
        />
      )}
      <span>{name}</span>
    </Link>
  );
};
