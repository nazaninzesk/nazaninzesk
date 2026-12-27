export const AMBIENT_MOTION_STORAGE_KEY = "zahra-ambient-motion";
export const SNOW_ACCUMULATION_INTERVAL_MS = 600;
export const SNOW_ACCUMULATION_MAX = 100;
export const SNOWMAN_ACCUMULATION_THRESHOLD = 70;
export const MAX_SNOW_BANK_HEIGHT = 42;

export type AmbientMotionPreference = "on" | "off";
export type Season = "spring" | "summer" | "autumn" | "winter";

export const SEASONAL_GROUND_MAX_HEIGHT: Record<Season, number> = {
  spring: 32,
  summer: 34,
  autumn: 36,
  winter: 42,
};

/** Seasonal ground bank height in pixels for a 0–100 accumulation level. */
export const getSeasonalAccumulationHeight = (season: Season, level: number): number => {
  const clamped = Math.max(0, Math.min(SNOW_ACCUMULATION_MAX, level));
  if (clamped <= 0) return 0;
  const max = SEASONAL_GROUND_MAX_HEIGHT[season];
  return Math.round(4 + (clamped / SNOW_ACCUMULATION_MAX) * (max - 4));
};

/** Snow bank height in pixels for a 0–100 accumulation level. */
export const getSnowBankHeight = (level: number): number =>
  getSeasonalAccumulationHeight("winter", level);
export type DayPhase = "day" | "night";
export type Hemisphere = "northern" | "southern";

export interface AmbientContext {
  season: Season;
  hemisphere: Hemisphere;
  phase: DayPhase;
  hour: number;
}

export const isAmbientMotionPreference = (value: unknown): value is AmbientMotionPreference =>
  value === "on" || value === "off";

type StorageReader = Pick<Storage, "getItem">;
type StorageWriter = Pick<Storage, "setItem">;

/** Missing, invalid, or inaccessible storage falls back to the default enabled state. */
export const readAmbientMotionPreference = (
  storage?: StorageReader | null,
): AmbientMotionPreference => {
  if (!storage) return "on";
  try {
    const value = storage.getItem(AMBIENT_MOTION_STORAGE_KEY);
    return value === "off" ? "off" : "on";
  } catch {
    return "on";
  }
};

export const writeAmbientMotionPreference = (
  preference: AmbientMotionPreference,
  storage?: StorageWriter | null,
): void => {
  if (!storage) return;
  try {
    storage.setItem(AMBIENT_MOTION_STORAGE_KEY, preference);
  } catch {
    // Storage can be unavailable in private browsing; the in-memory choice still works.
  }
};

const SOUTHERN_TIME_ZONE_PREFIXES = ["Australia/", "Antarctica/", "America/Argentina/"];
const SOUTHERN_TIME_ZONES = new Set([
  "America/Sao_Paulo",
  "America/Santiago",
  "America/Montevideo",
  "America/Asuncion",
  "America/La_Paz",
  "America/Lima",
  "America/Recife",
  "America/Fortaleza",
  "America/Bahia",
  "America/Belem",
  "America/Manaus",
  "America/Cuiaba",
  "America/Campo_Grande",
  "America/Porto_Velho",
  "America/Rio_Branco",
  "America/Maceio",
  "America/Araguaina",
  "America/Eirunepe",
  "America/Noronha",
  "America/Santarem",
  "Africa/Johannesburg",
  "Africa/Windhoek",
  "Africa/Maputo",
  "Africa/Harare",
  "Africa/Gaborone",
  "Africa/Maseru",
  "Africa/Mbabane",
  "Africa/Lusaka",
  "Africa/Blantyre",
  "Africa/Lilongwe",
  "Africa/Luanda",
  "Africa/Dar_es_Salaam",
  "Africa/Kigali",
  "Africa/Bujumbura",
  "Africa/Kinshasa",
  "Africa/Lubumbashi",
  "Africa/Brazzaville",
  "Indian/Antananarivo",
  "Indian/Mauritius",
  "Indian/Reunion",
  "Indian/Mayotte",
  "Indian/Comoro",
  "Pacific/Auckland",
  "Pacific/Chatham",
  "Pacific/Norfolk",
  "Pacific/Fiji",
  "Pacific/Apia",
  "Pacific/Tongatapu",
  "Pacific/Efate",
  "Pacific/Noumea",
  "Pacific/Guadalcanal",
  "Pacific/Port_Moresby",
  "Pacific/Tahiti",
  "Pacific/Gambier",
  "Pacific/Marquesas",
  "Pacific/Easter",
  "Pacific/Pitcairn",
  "Pacific/Rarotonga",
  "Pacific/Niue",
  "Pacific/Funafuti",
  "Pacific/Nauru",
  "Pacific/Pago_Pago",
]);
const SOUTHERN_REGIONS = new Set([
  "AQ",
  "AR",
  "AU",
  "BO",
  "BW",
  "CL",
  "FJ",
  "LS",
  "MG",
  "MU",
  "MZ",
  "NA",
  "NC",
  "NZ",
  "PE",
  "PY",
  "RE",
  "SB",
  "SZ",
  "TO",
  "UY",
  "VU",
  "WS",
  "ZA",
  "ZM",
  "ZW",
  "TZ",
  "AO",
  "MW",
]);

/**
 * Approximate hemisphere from the browser time zone and locale region without
 * requesting geolocation. Unknown locations default to the northern hemisphere.
 */
export const resolveHemisphere = (timeZone?: string | null, locale?: string | null): Hemisphere => {
  const zone = (timeZone ?? "").trim();
  if (zone) {
    if (
      SOUTHERN_TIME_ZONES.has(zone) ||
      SOUTHERN_TIME_ZONE_PREFIXES.some((prefix) => zone.startsWith(prefix))
    ) {
      return "southern";
    }
  }
  const region = (locale ?? "").trim().split(/[-_]/).pop()?.toUpperCase() ?? "";
  if (SOUTHERN_REGIONS.has(region)) return "southern";
  return "northern";
};

const NORTHERN_SEASONS: readonly Season[] = [
  "winter",
  "winter",
  "spring",
  "spring",
  "spring",
  "summer",
  "summer",
  "summer",
  "autumn",
  "autumn",
  "autumn",
  "winter",
];
const SOUTHERN_SEASONS: readonly Season[] = [
  "summer",
  "summer",
  "autumn",
  "autumn",
  "autumn",
  "winter",
  "winter",
  "winter",
  "spring",
  "spring",
  "spring",
  "summer",
];

/** Meteorological seasons: Mar–May spring, Jun–Aug summer, Sep–Nov autumn, Dec–Feb winter. */
export const getMeteorologicalSeason = (monthIndex: number, hemisphere: Hemisphere): Season => {
  const normalized = ((Math.trunc(monthIndex) % 12) + 12) % 12;
  return (hemisphere === "southern" ? SOUTHERN_SEASONS : NORTHERN_SEASONS)[normalized] ?? "winter";
};

export const getDayPhase = (hour: number): DayPhase => (hour >= 6 && hour < 18 ? "day" : "night");

export const detectAmbientContext = (
  now: Date = new Date(),
  timeZone?: string | null,
  locale?: string | null,
): AmbientContext => {
  let resolvedZone = timeZone;
  if (resolvedZone === undefined) {
    try {
      resolvedZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    } catch {
      resolvedZone = null;
    }
  }
  let resolvedLocale = locale;
  if (resolvedLocale === undefined) {
    try {
      resolvedLocale = typeof navigator !== "undefined" ? navigator.language : null;
    } catch {
      resolvedLocale = null;
    }
  }
  const hemisphere = resolveHemisphere(resolvedZone, resolvedLocale);
  const hour = now.getHours();
  return {
    hemisphere,
    season: getMeteorologicalSeason(now.getMonth(), hemisphere),
    phase: getDayPhase(hour),
    hour,
  };
};
