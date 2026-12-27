import type { AnchorHTMLAttributes, ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { isExternalUrl } from "@/lib/url";

export interface SmartLinkProps extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href"> {
  href: string;
  children: ReactNode;
}

const PROTOCOL_HANDLERS = /^(?:mailto:|tel:)/i;

/** Routes internal links through React Router and hardens external links. */
export const SmartLink = ({ href, children, ...props }: SmartLinkProps) => {
  const { t } = useTranslation();

  if (href.startsWith("#")) {
    return (
      <a href={href} {...props}>
        {children}
      </a>
    );
  }
  if (PROTOCOL_HANDLERS.test(href)) {
    return (
      <a href={href} {...props}>
        {children}
      </a>
    );
  }
  if (isExternalUrl(href)) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" {...props}>
        {children}
        <span className="sr-only"> ({t("common.opensNewTab")})</span>
      </a>
    );
  }
  return (
    <Link to={href} {...props}>
      {children}
    </Link>
  );
};
