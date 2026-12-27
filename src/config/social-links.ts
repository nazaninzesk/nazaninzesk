import type { SiteConfig } from "./site";

export type SocialLinkId = "github" | "linkedin" | "email";

export interface ConfiguredSocialLink {
  id: SocialLinkId;
  labelKey: string;
  href: string;
  external: boolean;
}

/**
 * Only channels explicitly configured in site.ts are returned.
 * Empty strings and missing values never render as dead links.
 */
export const getConfiguredSocialLinks = (site: SiteConfig): ConfiguredSocialLink[] => {
  const links: ConfiguredSocialLink[] = [];
  const github = site.contact.github?.trim();
  const linkedin = site.contact.linkedin?.trim();
  const email = site.contact.email?.trim();

  if (github) links.push({ id: "github", labelKey: "social.github", href: github, external: true });
  if (linkedin) {
    links.push({ id: "linkedin", labelKey: "social.linkedin", href: linkedin, external: true });
  }
  if (email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    links.push({ id: "email", labelKey: "social.email", href: `mailto:${email}`, external: false });
  }
  return links;
};
