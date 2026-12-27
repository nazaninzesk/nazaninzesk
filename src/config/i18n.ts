export type ContentFallbackMode = "localized-home" | "listing";

/** Language-switcher behavior when the current page has no translation in the target locale. */
export const i18nConfig: { contentFallback: ContentFallbackMode } = {
  contentFallback: "localized-home",
};
