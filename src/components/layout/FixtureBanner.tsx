import { FlaskConical } from "lucide-react";
import { useTranslation } from "react-i18next";
import { usePortfolio } from "@/app/PortfolioProvider";

/** Rendered only in explicit test-fixture builds. */
export const FixtureBanner = () => {
  const { fixture } = usePortfolio();
  const { t } = useTranslation();
  if (!fixture) return null;
  return (
    <div
      role="status"
      data-fixture-banner="true"
      className="border-b border-warning/30 bg-warning-surface px-4 py-2 text-center text-xs font-semibold text-foreground"
    >
      <span className="inline-flex items-center gap-2">
        <FlaskConical className="size-3.5 text-warning" aria-hidden="true" />
        {t("site.fixtureBanner")}
      </span>
    </div>
  );
};
