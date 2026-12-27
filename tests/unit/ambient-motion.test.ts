import { describe, expect, it } from "vitest";
import {
  AMBIENT_MOTION_STORAGE_KEY,
  MAX_SNOW_BANK_HEIGHT,
  SEASONAL_GROUND_MAX_HEIGHT,
  SNOWMAN_ACCUMULATION_THRESHOLD,
  detectAmbientContext,
  getSeasonalAccumulationHeight,
  getSnowBankHeight,
  getDayPhase,
  getMeteorologicalSeason,
  readAmbientMotionPreference,
  resolveHemisphere,
  writeAmbientMotionPreference,
} from "@/lib/ambient-motion";

describe("seasonal ambient motion helpers", () => {
  it("maps meteorological months to northern and southern seasons", () => {
    expect(getMeteorologicalSeason(0, "northern")).toBe("winter");
    expect(getMeteorologicalSeason(2, "northern")).toBe("spring");
    expect(getMeteorologicalSeason(5, "northern")).toBe("summer");
    expect(getMeteorologicalSeason(8, "northern")).toBe("autumn");
    expect(getMeteorologicalSeason(11, "northern")).toBe("winter");
    expect(getMeteorologicalSeason(0, "southern")).toBe("summer");
    expect(getMeteorologicalSeason(3, "southern")).toBe("autumn");
    expect(getMeteorologicalSeason(6, "southern")).toBe("winter");
    expect(getMeteorologicalSeason(9, "southern")).toBe("spring");
  });

  it("approximates hemisphere from time zone and locale region without geolocation", () => {
    expect(resolveHemisphere("Australia/Sydney", "en-AU")).toBe("southern");
    expect(resolveHemisphere("America/Argentina/Buenos_Aires", "es-AR")).toBe("southern");
    expect(resolveHemisphere("America/Sao_Paulo", "pt-BR")).toBe("southern");
    expect(resolveHemisphere("Pacific/Auckland", "en-NZ")).toBe("southern");
    expect(resolveHemisphere("Asia/Tehran", "fa-IR")).toBe("northern");
    expect(resolveHemisphere("Europe/Berlin", "de-DE")).toBe("northern");
    expect(resolveHemisphere("America/New_York", "en-US")).toBe("northern");
    expect(resolveHemisphere("Etc/Unknown", "en-NZ")).toBe("southern");
    expect(resolveHemisphere(null, null)).toBe("northern");
  });

  it("classifies local day and night phases", () => {
    expect(getDayPhase(0)).toBe("night");
    expect(getDayPhase(5)).toBe("night");
    expect(getDayPhase(6)).toBe("day");
    expect(getDayPhase(12)).toBe("day");
    expect(getDayPhase(17)).toBe("day");
    expect(getDayPhase(18)).toBe("night");
    expect(getDayPhase(23)).toBe("night");
  });

  it("combines local month, time zone, and hour into an ambient context", () => {
    const aprilNoon = new Date(2026, 3, 15, 12, 0, 0);
    expect(detectAmbientContext(aprilNoon, "America/New_York", "en-US")).toMatchObject({
      season: "spring",
      hemisphere: "northern",
      phase: "day",
      hour: 12,
    });
    expect(detectAmbientContext(aprilNoon, "Australia/Sydney", "en-AU")).toMatchObject({
      season: "autumn",
      hemisphere: "southern",
      phase: "day",
    });
    const julyNight = new Date(2026, 6, 10, 23, 0, 0);
    expect(detectAmbientContext(julyNight, "Europe/Berlin", "de-DE")).toMatchObject({
      season: "summer",
      phase: "night",
      hour: 23,
    });
  });

  it("grows the snow bank monotonically and gates the snowman behind enough accumulation", () => {
    expect(getSnowBankHeight(0)).toBe(0);
    expect(getSnowBankHeight(-10)).toBe(0);
    expect(getSnowBankHeight(10)).toBeGreaterThan(0);
    expect(getSnowBankHeight(50)).toBeGreaterThan(getSnowBankHeight(10));
    expect(getSnowBankHeight(100)).toBe(MAX_SNOW_BANK_HEIGHT);
    expect(getSnowBankHeight(150)).toBe(MAX_SNOW_BANK_HEIGHT);
    expect(SNOWMAN_ACCUMULATION_THRESHOLD).toBeGreaterThan(50);
    expect(SNOWMAN_ACCUMULATION_THRESHOLD).toBeLessThan(100);
    for (const season of ["spring", "summer", "autumn", "winter"] as const) {
      expect(getSeasonalAccumulationHeight(season, 0)).toBe(0);
      expect(getSeasonalAccumulationHeight(season, 100)).toBe(SEASONAL_GROUND_MAX_HEIGHT[season]);
      expect(getSeasonalAccumulationHeight(season, 50)).toBeGreaterThan(0);
    }
    expect(getSeasonalAccumulationHeight("winter", 100)).toBe(MAX_SNOW_BANK_HEIGHT);
  });

  it("defaults ambient motion on and persists explicit off/on choices safely", () => {
    const storage = new Map<string, string>();
    const reader = { getItem: (key: string) => storage.get(key) ?? null };
    const writer = { setItem: (key: string, value: string) => void storage.set(key, value) };
    expect(readAmbientMotionPreference(reader)).toBe("on");
    writeAmbientMotionPreference("off", writer);
    expect(storage.get(AMBIENT_MOTION_STORAGE_KEY)).toBe("off");
    expect(readAmbientMotionPreference(reader)).toBe("off");
    writeAmbientMotionPreference("on", writer);
    expect(readAmbientMotionPreference(reader)).toBe("on");
    storage.set(AMBIENT_MOTION_STORAGE_KEY, "invalid");
    expect(readAmbientMotionPreference(reader)).toBe("on");
    const brokenReader = {
      getItem: () => {
        throw new Error("blocked");
      },
    };
    const brokenWriter = {
      setItem: () => {
        throw new Error("blocked");
      },
    };
    expect(readAmbientMotionPreference(brokenReader)).toBe("on");
    expect(() => writeAmbientMotionPreference("off", brokenWriter)).not.toThrow();
    expect(readAmbientMotionPreference(null)).toBe("on");
  });
});
