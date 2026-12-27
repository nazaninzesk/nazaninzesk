import { Component, type ErrorInfo, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/app/LocaleProvider";
import { assetUrl, localizePath } from "@/lib/url";

interface ErrorBoundaryProps {
  children: ReactNode;
  fallback: (reset: () => void) => ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(_error: Error, _info: ErrorInfo): void {
    // React has already surfaced the error to the console; the boundary swaps in an accessible fallback.
  }

  private reset = (): void => {
    this.setState({ hasError: false });
  };

  render(): ReactNode {
    if (this.state.hasError) return this.props.fallback(this.reset);
    return this.props.children;
  }
}

export const ErrorFallback = ({ reset }: { reset: () => void }) => {
  const { t } = useTranslation();
  const { locale } = useLocale();
  const homeHref = assetUrl(localizePath(locale, "/"));
  return (
    <main
      id="main-content"
      className="flex min-h-screen flex-col items-center justify-center bg-background px-5 py-16 text-center text-foreground"
    >
      <p className="eyebrow">{t("site.errorTitle")}</p>
      <h1 className="page-title mt-4 max-w-xl">{t("site.errorTitle")}</h1>
      <p className="lede mt-4 max-w-[48ch]">{t("site.errorBody")}</p>
      <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => {
            reset();
            window.location.reload();
          }}
          className="inline-flex h-10 items-center justify-center rounded-[0.6rem] bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-hover"
        >
          {t("site.reload")}
        </button>
        <a
          href={homeHref}
          className="inline-flex h-10 items-center justify-center rounded-[0.6rem] border border-input bg-card px-4 text-sm font-semibold text-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
        >
          {t("site.goHome")}
        </a>
      </div>
    </main>
  );
};
