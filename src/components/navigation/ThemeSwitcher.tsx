import { Moon, Sun } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useTheme } from "@/app/ThemeProvider";
import { usePortfolio } from "@/app/PortfolioProvider";
import type { ThemePreference } from "@/lib/theme";
import { cn } from "@/lib/utils";

export const ThemeSwitcher = ({ variant = "compact" }: { variant?: "compact" | "labeled" }) => {
  const { t } = useTranslation();
  const { preference, setPreference } = useTheme();
  const { features } = usePortfolio();
  if (!features.themeSwitcher) return null;
  const labeled = variant === "labeled";
  const isDark = preference === "dark";
  const nextPreference: ThemePreference = isDark ? "light" : "dark";
  const Icon = isDark ? Sun : Moon;
  const label = t(isDark ? "nav.themeSwitchToLight" : "nav.themeSwitchToDark");

  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      data-theme-switcher={variant}
      data-theme-toggle="true"
      data-theme-current={preference}
      onClick={() => setPreference(nextPreference)}
      className={cn(
        "inline-flex items-center justify-center border border-border bg-card font-semibold text-foreground shadow-xs transition-colors duration-150 hover:bg-accent hover:text-accent-foreground",
        labeled
          ? "h-10 w-full gap-2 rounded-xl px-3 text-xs"
          : "size-9 rounded-full text-muted-foreground",
      )}
    >
      <Icon className={cn(labeled ? "size-4" : "size-3.5")} aria-hidden="true" />
      {labeled && <span>{label}</span>}
    </button>
  );
};
