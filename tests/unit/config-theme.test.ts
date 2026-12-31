import { mkdtempSync, readdirSync, writeFileSync, mkdirSync, rmSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { baseSiteConfig, resolveSiteConfig } from "@/config/site";
import { baseFeatures, resolveFeatures } from "@/config/features";
import { getConfiguredSocialLinks } from "@/config/social-links";
import {
  readStoredTheme,
  resolveInitialTheme,
  writeStoredTheme,
  THEME_STORAGE_KEY,
} from "@/lib/theme";
import { getTestContent } from "../helpers/content";

describe("site identity and opt-in brand assets", () => {
  it("uses the approved localized names and photo-free/logo-free defaults", () => {
    expect(baseSiteConfig.localizedNames).toEqual({
      en: "Zahra Eskandari",
      fa: "زهرا اسکندری",
    });
    expect(baseSiteConfig.portrait).toEqual({ mode: "off", src: null, alt: null });
    expect(baseSiteConfig.logo).toEqual({ enabled: false, src: null, alt: null });
    expect(baseSiteConfig.resumePdf).toEqual({ enabled: false, src: null });
    expect(baseSiteConfig.contact).toEqual({
      email: "nazaninzesk@gmail.com",
      github: "https://github.com/nazaninzesk",
      linkedin: null,
    });
    expect(baseSiteConfig.analytics.enabled).toBe(false);
    expect(baseSiteConfig.github.username).toBeNull();
    expect(baseSiteConfig.github.selectedRepositories).toEqual([]);
    expect(getConfiguredSocialLinks(baseSiteConfig).map((link) => [link.id, link.href])).toEqual([
      ["github", "https://github.com/nazaninzesk"],
      ["email", "mailto:nazaninzesk@gmail.com"],
    ]);
    // The approved contact handle is allowed; no other mockup/reference names may leak into config.
    const serialized = JSON.stringify(baseSiteConfig).replaceAll("nazaninzesk", "");
    expect(serialized).not.toMatch(/nazanin|NZE|taskflow|pixora|devtracker/i);
  });

  it("returns the same production config and isolates fixture overrides", () => {
    expect(resolveSiteConfig(false)).toBe(baseSiteConfig);
    const fixture = resolveSiteConfig(true);
    expect(fixture).not.toBe(baseSiteConfig);
    expect(fixture.localizedNames).toEqual(baseSiteConfig.localizedNames);
    expect(fixture.portrait.mode).toBe("photo");
    expect(fixture.portrait.src).toBe("/__fixtures__/test-portrait.svg");
    expect(fixture.portrait.alt?.en).toMatch(/Fixture test artwork/);
    expect(fixture.portrait.alt?.fa.length).toBeGreaterThan(5);
    expect(fixture.resumePdf).toEqual({
      enabled: true,
      src: "/documents/fixture-resume.pdf",
    });
    expect(fixture.contact.email).toBe("fixture@example.com");
    expect(fixture.journal.pageSize).toBe(2);
    expect(baseSiteConfig.portrait.mode).toBe("off");
    expect(baseSiteConfig.contact.email).toBe("nazaninzesk@gmail.com");
  });

  it("only returns configured social channels", () => {
    const links = getConfiguredSocialLinks({
      ...baseSiteConfig,
      contact: {
        email: "owner@example.com",
        github: "https://example.com/gh",
        linkedin: null,
      },
    });
    expect(links.map((link) => link.id)).toEqual(["github", "email"]);
    expect(links[1]?.href).toBe("mailto:owner@example.com");
    expect(links[0]?.external).toBe(true);
  });

  it("keeps production brand assets disabled and excludes unapproved images", () => {
    const manifestPath = join(process.cwd(), "src/generated/content-manifest.json");
    const content = getTestContent("production");
    expect(content.brand.portrait.available).toBe(false);
    expect(content.brand.logo.available).toBe(false);
    expect(content.brand.resumePdf.available).toBe(false);
    const serializedManifest = JSON.stringify(content.manifest);
    expect(serializedManifest).not.toContain("__fixtures__");
    expect(serializedManifest).not.toContain("fixture@example.com");
    if (readFileSync(manifestPath, "utf8").includes("test-portrait")) {
      expect(serializedManifest).not.toContain("test-portrait");
    }
    const publicFiles = readdirSync(join(process.cwd(), "public"), { recursive: true }).map(
      (file) => String(file).replaceAll("\\", "/"),
    );
    expect(publicFiles.some((file) => /logo|monogram|avatar|test-portrait/i.test(file))).toBe(
      false,
    );
    expect(publicFiles.some((file) => /concept-design|image\.webp/i.test(file))).toBe(false);
    expect(publicFiles.some((file) => file.endsWith("images/portrait-placeholder.svg"))).toBe(true);
  });
});

describe("feature flags", () => {
  it("keeps future and optional features disabled by default", () => {
    const defaults = resolveFeatures(false);
    expect(defaults).toMatchObject({
      home: true,
      about: true,
      projects: true,
      career: true,
      experience: true,
      education: true,
      skills: true,
      resume: true,
      contact: true,
      journal: false,
      journalSearch: false,
      journalRSS: false,
      beyondCode: false,
      bookshelf: false,
      githubIntegration: false,
      contactForm: false,
      globalSearch: false,
      analytics: false,
      profilePhoto: false,
      customLogo: false,
      internationalization: true,
      themeSwitcher: true,
    });
    expect(defaults).toEqual({ ...baseFeatures, profilePhoto: false, customLogo: false });
  });

  it("derives profilePhoto and customLogo from site configuration", () => {
    const fixture = resolveFeatures(true);
    expect(fixture.journal).toBe(true);
    expect(fixture.journalSearch).toBe(true);
    expect(fixture.journalRSS).toBe(true);
    expect(fixture.beyondCode).toBe(true);
    expect(fixture.bookshelf).toBe(true);
    expect(fixture.globalSearch).toBe(true);
    expect(fixture.analytics).toBe(false);
    expect(fixture.profilePhoto).toBe(true);
    expect(fixture.customLogo).toBe(false);
  });
});

describe("theme preferences", () => {
  it("detects the initial theme from the system only when no stored choice exists", () => {
    expect(resolveInitialTheme(null, true)).toBe("dark");
    expect(resolveInitialTheme(null, false)).toBe("light");
    expect(resolveInitialTheme("light", true)).toBe("light");
    expect(resolveInitialTheme("dark", false)).toBe("dark");
  });

  it("reads and writes only valid explicit light/dark preferences without throwing", () => {
    const storage = new Map<string, string>();
    const reader = { getItem: (key: string) => storage.get(key) ?? null };
    const writer = { setItem: (key: string, value: string) => void storage.set(key, value) };
    expect(readStoredTheme(reader)).toBeNull();
    writeStoredTheme("dark", writer);
    expect(storage.get(THEME_STORAGE_KEY)).toBe("dark");
    expect(readStoredTheme(reader)).toBe("dark");
    writeStoredTheme("light", writer);
    expect(readStoredTheme(reader)).toBe("light");
    for (const invalid of ["invalid", "system", ""]) {
      storage.set(THEME_STORAGE_KEY, invalid);
      expect(readStoredTheme(reader)).toBeNull();
    }
    const broken = {
      getItem: () => {
        throw new Error("blocked");
      },
    };
    expect(readStoredTheme(broken)).toBeNull();
    expect(() =>
      writeStoredTheme("light", {
        setItem: () => {
          throw new Error("blocked");
        },
      }),
    ).not.toThrow();
    expect(readStoredTheme(null)).toBeNull();
  });

  it("stays safe when storage is unavailable", () => {
    const temp = mkdtempSync(join(tmpdir(), "zahra-theme-test-"));
    try {
      mkdirSync(join(temp, "nested"), { recursive: true });
      writeFileSync(join(temp, "nested", "file.txt"), "ok");
      expect(() => writeStoredTheme("light", null)).not.toThrow();
    } finally {
      rmSync(temp, { recursive: true, force: true });
    }
  });
});
