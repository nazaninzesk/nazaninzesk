import { useTranslation } from "react-i18next";

export const SkipLink = () => {
  const { t } = useTranslation();
  return (
    <a
      href="#main-content"
      className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-3 focus:z-[100] focus:inline-flex focus:min-h-10 focus:items-center focus:rounded-lg focus:bg-primary focus:px-4 focus:text-sm focus:font-semibold focus:text-primary-foreground focus:shadow-[var(--elevated-shadow)]"
    >
      {t("site.skipToContent")}
    </a>
  );
};
