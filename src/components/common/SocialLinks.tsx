import { Mail } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { ConfiguredSocialLink } from "@/config/social-links";
import { cn } from "@/lib/utils";
import { GithubIcon, LinkedinIcon } from "./BrandIcons";

const ICONS = {
  github: GithubIcon,
  linkedin: LinkedinIcon,
  email: Mail,
} as const;

export interface SocialLinksProps {
  links: ConfiguredSocialLink[];
  variant?: "icons" | "footer";
  className?: string;
}

export const SocialLinks = ({ links, variant = "icons", className }: SocialLinksProps) => {
  const { t } = useTranslation();
  if (links.length === 0) return null;

  if (variant === "footer") {
    return (
      <ul className={cn("flex flex-col gap-1", className)}>
        {links.map((link) => {
          const Icon = ICONS[link.id];
          const label = t(link.labelKey);
          return (
            <li key={link.id}>
              <a
                href={link.href}
                {...(link.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                aria-label={link.external ? t("social.opensInNewTab", { label }) : label}
                data-social={link.id}
                className="group inline-flex min-h-10 items-center gap-2.5 text-sm text-footer-muted transition-colors duration-150 hover:text-footer-foreground"
              >
                <Icon
                  className="size-4 shrink-0 text-footer-accent transition-transform duration-150 group-hover:scale-105"
                  aria-hidden="true"
                />
                <span>{label}</span>
              </a>
            </li>
          );
        })}
      </ul>
    );
  }

  return (
    <ul className={cn("flex flex-wrap items-center gap-2", className)}>
      {links.map((link) => {
        const Icon = ICONS[link.id];
        const label = t(link.labelKey);
        return (
          <li key={link.id}>
            <a
              href={link.href}
              {...(link.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
              aria-label={link.external ? t("social.opensInNewTab", { label }) : label}
              title={label}
              data-social={link.id}
              className="inline-flex size-10 items-center justify-center rounded-[0.65rem] border border-border bg-card/80 text-muted-foreground transition-[color,background-color,border-color] duration-150 hover:border-primary/40 hover:bg-accent hover:text-accent-foreground"
            >
              <Icon className="size-[1.05rem]" aria-hidden="true" />
            </a>
          </li>
        );
      })}
    </ul>
  );
};
