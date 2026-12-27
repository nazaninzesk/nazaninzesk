import { isFixtureRuntime, resolveSiteConfig } from "./site";

export interface FeatureFlags {
  home: boolean;
  about: boolean;
  projects: boolean;
  career: boolean;
  experience: boolean;
  education: boolean;
  skills: boolean;
  resume: boolean;
  contact: boolean;
  journal: boolean;
  journalSearch: boolean;
  journalRSS: boolean;
  beyondCode: boolean;
  bookshelf: boolean;
  githubIntegration: boolean;
  contactForm: boolean;
  globalSearch: boolean;
  analytics: boolean;
  /** Derived from site.portrait.mode !== "off"; not an independent switch. */
  profilePhoto: boolean;
  /** Derived from site.logo.enabled; not an independent switch. */
  customLogo: boolean;
  internationalization: boolean;
  themeSwitcher: boolean;
}

type BaseFeatureFlags = Omit<FeatureFlags, "profilePhoto" | "customLogo">;

/** Edit this object to expose or hide sections of the portfolio. */
export const baseFeatures: BaseFeatureFlags = {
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

  internationalization: true,
  themeSwitcher: true,
};

/** Fixture-only switches used by isolated tests and visual review. Never used for production deploys. */
const fixtureOverrides: Partial<BaseFeatureFlags> = {
  journal: true,
  journalSearch: true,
  journalRSS: true,
  beyondCode: true,
  bookshelf: true,
  globalSearch: true,
};

export const resolveFeatures = (fixture: boolean): FeatureFlags => {
  const site = resolveSiteConfig(fixture);
  return {
    ...baseFeatures,
    ...(fixture ? fixtureOverrides : {}),
    profilePhoto: site.portrait.mode !== "off",
    customLogo: site.logo.enabled,
  };
};

export const getRuntimeFeatures = (fixture = isFixtureRuntime()): FeatureFlags =>
  resolveFeatures(fixture);
