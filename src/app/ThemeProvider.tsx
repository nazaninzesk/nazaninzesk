import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { flushSync } from "react-dom";
import {
  readStoredTheme,
  resolveInitialTheme,
  writeStoredTheme,
  type ResolvedTheme,
  type ThemePreference,
} from "@/lib/theme";

interface ThemeContextValue {
  preference: ThemePreference;
  resolvedTheme: ResolvedTheme;
  setPreference: (preference: ThemePreference) => void;
}

interface ViewTransitionLike {
  finished: Promise<void>;
}

type ViewTransitionDocument = Document & {
  startViewTransition?: (update: () => void) => ViewTransitionLike;
};

/** Keep in sync with the theme transition duration in globals.css. */
const THEME_CSS_TRANSITION_MS = 460;

const ThemeContext = createContext<ThemeContextValue | null>(null);

const applyThemeToDocument = (theme: ThemePreference): void => {
  const root = document.documentElement;
  root.classList.toggle("dark", theme === "dark");
  root.style.colorScheme = theme;
};

const prefersReducedMotion = (): boolean => {
  try {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  } catch {
    return false;
  }
};

export const ThemeProvider = ({ children }: { children: ReactNode }) => {
  const [preference, setPreferenceState] = useState<ThemePreference>("light");
  const [hydrated, setHydrated] = useState(false);
  const preferenceRef = useRef<ThemePreference>("light");
  const transitionTimer = useRef<number | null>(null);
  const viewTransitionId = useRef(0);

  useEffect(() => {
    const stored = readStoredTheme(window.localStorage);
    let systemDark = false;
    try {
      systemDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    } catch {
      // matchMedia can be unavailable in unusual embeds; fall back to light detection.
    }
    const initial = resolveInitialTheme(stored, systemDark);
    if (stored === null) {
      // Detect from the operating system only on the first visit, then keep it as the saved choice.
      writeStoredTheme(initial, window.localStorage);
    }
    preferenceRef.current = initial;
    setPreferenceState(initial);
    setHydrated(true);
  }, []);

  const resolvedTheme: ResolvedTheme = hydrated ? preference : "light";

  useEffect(() => {
    if (!hydrated || typeof document === "undefined") return;
    applyThemeToDocument(resolvedTheme);
  }, [hydrated, resolvedTheme]);

  useEffect(
    () => () => {
      if (transitionTimer.current !== null) {
        window.clearTimeout(transitionTimer.current);
      }
      if (typeof document !== "undefined") {
        document.documentElement.classList.remove("theme-transition", "theme-view-transition");
      }
    },
    [],
  );

  const setPreference = useCallback((next: ThemePreference) => {
    if (next === preferenceRef.current) return;
    preferenceRef.current = next;
    writeStoredTheme(next, typeof window !== "undefined" ? window.localStorage : null);

    if (typeof document === "undefined") {
      setPreferenceState(next);
      return;
    }

    const root = document.documentElement;
    const reducedMotion = prefersReducedMotion();
    const viewTransitionDocument = document as ViewTransitionDocument;

    const apply = (withCssTransition: boolean) => {
      if (transitionTimer.current !== null) {
        window.clearTimeout(transitionTimer.current);
        transitionTimer.current = null;
      }
      if (withCssTransition) {
        root.classList.remove("theme-view-transition");
        root.classList.add("theme-transition");
        // Flush styles in the old theme before swapping tokens so every element animates.
        void root.offsetWidth;
        transitionTimer.current = window.setTimeout(() => {
          root.classList.remove("theme-transition");
          transitionTimer.current = null;
        }, THEME_CSS_TRANSITION_MS);
      } else {
        root.classList.remove("theme-transition");
      }
      applyThemeToDocument(next);
      flushSync(() => {
        setPreferenceState(next);
      });
    };

    if (
      !reducedMotion &&
      document.visibilityState === "visible" &&
      typeof viewTransitionDocument.startViewTransition === "function"
    ) {
      const transitionId = ++viewTransitionId.current;
      try {
        // Snapshot cross-fade covers gradients and images; fallback below animates color tokens.
        const transition = viewTransitionDocument.startViewTransition(() => {
          // Disable per-element transitions while the new snapshot is captured so it shows
          // final theme colors, not a half-transitioned frame.
          root.classList.add("theme-view-transition");
          apply(false);
        });
        void Promise.resolve(transition.finished)
          .catch(() => undefined)
          .finally(() => {
            if (viewTransitionId.current === transitionId) {
              root.classList.remove("theme-view-transition");
            }
          });
        return;
      } catch {
        root.classList.remove("theme-view-transition");
        // Unsupported or interrupted view transition: fall through to the CSS transition.
      }
    }

    apply(!reducedMotion);
  }, []);

  const value = useMemo<ThemeContextValue>(
    () => ({ preference, resolvedTheme, setPreference }),
    [preference, resolvedTheme, setPreference],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
};

export const useTheme = (): ThemeContextValue => {
  const context = useContext(ThemeContext);
  if (!context) throw new Error("useTheme must be used inside ThemeProvider");
  return context;
};
