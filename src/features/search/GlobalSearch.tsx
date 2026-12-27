import { Search } from "lucide-react";
import { lazy, Suspense, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { usePortfolio } from "@/app/PortfolioProvider";

const SearchDialog = lazy(() => import("./SearchDialog"));

export const GlobalSearch = () => {
  const { t } = useTranslation();
  const { features } = usePortfolio();
  const [mounted, setMounted] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!features.globalSearch) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setMounted(true);
        setOpen(true);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [features.globalSearch]);

  if (!features.globalSearch) return null;

  const openDialog = () => {
    setMounted(true);
    setOpen(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={openDialog}
        aria-label={`${t("search.open")} ⌘K — ${t("search.openAria")}`}
        data-search-trigger="true"
        className="inline-flex size-10 items-center justify-center rounded-full border border-border bg-card text-muted-foreground transition-colors duration-150 hover:border-primary/40 hover:bg-accent hover:text-accent-foreground lg:h-9 lg:w-auto lg:gap-2 lg:px-3"
      >
        <Search className="size-4" aria-hidden="true" />
        <span className="hidden text-xs font-semibold lg:inline">{t("search.open")}</span>
        <kbd className="hidden font-mono text-[0.65rem] text-muted-foreground xl:inline-flex">
          ⌘K
        </kbd>
      </button>
      {mounted && (
        <Suspense fallback={null}>
          <SearchDialog open={open} onOpenChange={setOpen} />
        </Suspense>
      )}
    </>
  );
};
