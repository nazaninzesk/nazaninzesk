import type { AppLocale } from "../lib/url";

export interface LocalizedText {
  en: string;
  fa: string;
}

export const PORTRAIT_PLACEHOLDER_SRC = "/images/portrait-placeholder.svg";

export type PortraitMode = "off" | "photo" | "placeholder";

export interface PortraitConfig {
  /**
   * "off" keeps the hero photo-free.
   * "photo" uses an approved local image in src with localized alt text.
   * "placeholder" enables the built-in neutral botanical placeholder artwork.
   */
  mode: PortraitMode;
  /** Public path such as /images/profile.webp. Required only in "photo" mode. */
  src: string | null;
  /** Required in "photo" mode; optional localized override in "placeholder" mode. */
  alt: LocalizedText | null;
}

export interface OptionalBrandAsset {
  /** Opt-in switch. Disabled by default for logo. */
  enabled: boolean;
  /** Public path such as /images/profile.webp. Never a remote URL. */
  src: string | null;
  /** Required descriptive alternative text when enabled. */
  alt: LocalizedText | null;
}

export interface SiteConfig {
  localizedNames: Record<AppLocale, string>;
  portrait: PortraitConfig;
  logo: OptionalBrandAsset;
  resumePdf: { enabled: boolean; src: string | null };
  ogImage: string;
  contact: {
    email: string | null;
    github: string | null;
    linkedin: string | null;
  };
  journal: { pageSize: number };
  contactForm: {
    providerName: string | null;
    endpoint: string | null;
  };
  github: {
    username: string | null;
    profileUrl: string | null;
    selectedRepositories: string[];
    cacheFile: string;
  };
  analytics: {
    enabled: boolean;
    provider: null;
  };
}

/**
 * Public, owner-editable site configuration.
 * Names, contact details and approved brand assets live here; personal story and
 * professional details live in Markdown/MDX under content/.
 */
export const baseSiteConfig: SiteConfig = {
  localizedNames: {
    en: "Zahra Eskandari",
    fa: "زهرا اسکندری",
  },
  portrait: { mode: "off", src: null, alt: null },
  logo: { enabled: false, src: null, alt: null },
  resumePdf: { enabled: false, src: null },
  ogImage: "/images/og-default.png",
  contact: {
    email: "nazaninzesk@gmail.com",
    github: "https://github.com/nazaninzesk",
    linkedin: null,
  },
  journal: { pageSize: 6 },
  contactForm: {
    providerName: null,
    endpoint: null,
  },
  github: {
    username: null,
    profileUrl: null,
    selectedRepositories: [],
    cacheFile: "content/github-cache.json",
  },
  analytics: {
    enabled: false,
    provider: null,
  },
};

const createFixtureOverrides = (): Partial<SiteConfig> => ({
  portrait: {
    mode: "photo",
    src: "/__fixtures__/test-portrait.svg",
    alt: {
      en: "Fixture test artwork verifying the optional portrait frame — not a photograph of the owner",
      fa: "تصویر آزمایشی برای بررسی قاب اختیاری عکس — تصویر واقعی صاحب سایت نیست",
    },
  },
  resumePdf: { enabled: true, src: "/documents/fixture-resume.pdf" },
  contact: {
    email: "fixture@example.com",
    github: "https://example.com/fixture-github",
    linkedin: "https://example.com/fixture-linkedin",
  },
  journal: { pageSize: 2 },
});

/**
 * Fixture overrides exist only for automated visual/behavioral tests and are
 * compiled out of production bundles via the build-time fixture constant.
 */
export const resolveSiteConfig = (fixture: boolean): SiteConfig => {
  if (!fixture) return baseSiteConfig;
  if (typeof __FIXTURE_BUILD__ !== "undefined") {
    if (!__FIXTURE_BUILD__) return baseSiteConfig;
  } else if (
    typeof process === "undefined" ||
    (process.env.PORTFOLIO_FIXTURE !== "1" && process.env.NODE_ENV !== "test")
  ) {
    return baseSiteConfig;
  }
  const overrides = createFixtureOverrides();
  return {
    ...baseSiteConfig,
    ...overrides,
    localizedNames: { ...baseSiteConfig.localizedNames },
    contact: { ...baseSiteConfig.contact, ...overrides.contact },
    journal: { ...baseSiteConfig.journal, ...overrides.journal },
  };
};

export const isFixtureRuntime = (): boolean => {
  if (typeof __FIXTURE_BUILD__ !== "undefined") return __FIXTURE_BUILD__;
  if (typeof process !== "undefined") return process.env.PORTFOLIO_FIXTURE === "1";
  return false;
};

export const getRuntimeSiteConfig = (): SiteConfig => resolveSiteConfig(isFixtureRuntime());
