export const THEME_STORAGE_KEY = "zahra-theme";
export const THEME_PREFERENCES = ["light", "dark"] as const;

export type ThemePreference = (typeof THEME_PREFERENCES)[number];
export type ResolvedTheme = ThemePreference;

export const isThemePreference = (value: unknown): value is ThemePreference =>
  typeof value === "string" && (THEME_PREFERENCES as readonly string[]).includes(value);

export const resolveInitialTheme = (
  stored: ThemePreference | null,
  systemPrefersDark: boolean,
): ThemePreference => stored ?? (systemPrefersDark ? "dark" : "light");

type StorageReader = Pick<Storage, "getItem">;
type StorageWriter = Pick<Storage, "setItem">;

/** Returns only an explicit persisted choice; null means the first visit or invalid data. */
export const readStoredTheme = (storage?: StorageReader | null): ThemePreference | null => {
  if (!storage) return null;
  try {
    const value = storage.getItem(THEME_STORAGE_KEY);
    return isThemePreference(value) ? value : null;
  } catch {
    return null;
  }
};

export const writeStoredTheme = (
  preference: ThemePreference,
  storage?: StorageWriter | null,
): void => {
  if (!storage) return;
  try {
    storage.setItem(THEME_STORAGE_KEY, preference);
  } catch {
    // Storage can be unavailable in private browsing; the in-memory choice still works.
  }
};
