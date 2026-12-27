import { MotionConfig } from "motion/react";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AmbientMotionProvider } from "./AmbientMotionProvider";
import { LocaleProvider } from "./LocaleProvider";
import { PortfolioProvider, type PortfolioOverrides } from "./PortfolioProvider";
import { ThemeProvider } from "./ThemeProvider";
import { ErrorBoundary, ErrorFallback } from "./ErrorBoundary";
import { AppRoutes } from "./routes";

export interface AppProps {
  fixture?: boolean;
  overrides?: PortfolioOverrides;
}

/**
 * Router-agnostic application tree. The router (BrowserRouter, StaticRouter,
 * or MemoryRouter in tests) is provided by the entry point.
 */
export const App = ({ fixture, overrides }: AppProps) => (
  <PortfolioProvider fixture={fixture} overrides={overrides}>
    <ThemeProvider>
      <AmbientMotionProvider>
        <LocaleProvider>
          <ErrorBoundary fallback={(reset) => <ErrorFallback reset={reset} />}>
            <MotionConfig reducedMotion="user">
              <TooltipProvider delayDuration={200}>
                <AppRoutes />
              </TooltipProvider>
            </MotionConfig>
          </ErrorBoundary>
        </LocaleProvider>
      </AmbientMotionProvider>
    </ThemeProvider>
  </PortfolioProvider>
);
