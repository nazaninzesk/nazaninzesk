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
import {
  detectAmbientContext,
  readAmbientMotionPreference,
  writeAmbientMotionPreference,
  type AmbientContext,
  type AmbientMotionPreference,
  type DayPhase,
  type Hemisphere,
  type Season,
} from "@/lib/ambient-motion";

interface AmbientMotionContextValue {
  ready: boolean;
  preference: AmbientMotionPreference;
  checked: boolean;
  enabled: boolean;
  reducedMotion: boolean;
  season: Season | null;
  phase: DayPhase | null;
  hemisphere: Hemisphere | null;
  toggle: () => void;
}

const AmbientMotionContext = createContext<AmbientMotionContextValue | null>(null);

const readAmbientContext = (): AmbientContext => {
  let timeZone: string | null;
  let locale: string | null;
  try {
    timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone ?? null;
  } catch {
    timeZone = null;
  }
  try {
    locale = typeof navigator !== "undefined" ? navigator.language : null;
  } catch {
    locale = null;
  }
  return detectAmbientContext(new Date(), timeZone, locale);
};

export const AmbientMotionProvider = ({ children }: { children: ReactNode }) => {
  const [ready, setReady] = useState(false);
  const [preference, setPreferenceState] = useState<AmbientMotionPreference>("on");
  const [reducedMotion, setReducedMotion] = useState(false);
  const [context, setContext] = useState<AmbientContext | null>(null);
  const preferenceRef = useRef<AmbientMotionPreference>("on");

  useEffect(() => {
    const stored = readAmbientMotionPreference(window.localStorage);
    preferenceRef.current = stored;
    setPreferenceState(stored);

    let media: MediaQueryList | null = null;
    try {
      media = window.matchMedia("(prefers-reduced-motion: reduce)");
    } catch {
      media = null;
    }
    const applyReducedMotion = (matches: boolean) => setReducedMotion(matches);
    applyReducedMotion(media?.matches ?? false);
    const handleReducedMotionChange = (event: MediaQueryListEvent) => {
      applyReducedMotion(event.matches);
    };
    if (media && typeof media.addEventListener === "function") {
      media.addEventListener("change", handleReducedMotionChange);
    }

    const updateContext = () => setContext(readAmbientContext());
    updateContext();
    const contextTimer = window.setInterval(updateContext, 60_000);
    setReady(true);

    return () => {
      window.clearInterval(contextTimer);
      if (media && typeof media.removeEventListener === "function") {
        media.removeEventListener("change", handleReducedMotionChange);
      }
    };
  }, []);

  const toggle = useCallback(() => {
    const next: AmbientMotionPreference = preferenceRef.current === "on" ? "off" : "on";
    preferenceRef.current = next;
    writeAmbientMotionPreference(next, typeof window !== "undefined" ? window.localStorage : null);
    setPreferenceState(next);
  }, []);

  const checked = preference === "on" && !reducedMotion;
  const enabled = ready && checked && context !== null;

  const value = useMemo<AmbientMotionContextValue>(
    () => ({
      ready,
      preference,
      checked,
      enabled,
      reducedMotion,
      season: context?.season ?? null,
      phase: context?.phase ?? null,
      hemisphere: context?.hemisphere ?? null,
      toggle,
    }),
    [ready, preference, checked, enabled, reducedMotion, context, toggle],
  );

  return <AmbientMotionContext.Provider value={value}>{children}</AmbientMotionContext.Provider>;
};

export const useAmbientMotion = (): AmbientMotionContextValue => {
  const context = useContext(AmbientMotionContext);
  if (!context) throw new Error("useAmbientMotion must be used inside AmbientMotionProvider");
  return context;
};
