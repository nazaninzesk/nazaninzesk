import { Fragment } from "react";
import { ChevronRight } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { cn } from "@/lib/utils";

export interface Crumb {
  label: string;
  href?: string;
}

export const Breadcrumbs = ({ items, className }: { items: Crumb[]; className?: string }) => {
  const { t } = useTranslation();
  if (items.length === 0) return null;
  return (
    <Breadcrumb aria-label={t("common.breadcrumb")} className={className}>
      <BreadcrumbList className="text-xs sm:text-[0.8125rem]">
        {items.map((item, index) => {
          const isLast = index === items.length - 1;
          return (
            <Fragment key={`${item.label}-${index}`}>
              <BreadcrumbItem>
                {isLast || !item.href ? (
                  <BreadcrumbPage className="max-w-[16rem] truncate font-medium text-foreground sm:max-w-[24rem]">
                    {item.label}
                  </BreadcrumbPage>
                ) : (
                  <BreadcrumbLink asChild>
                    <Link
                      to={item.href}
                      className="inline-flex min-h-7 items-center hover:text-primary"
                    >
                      {item.label}
                    </Link>
                  </BreadcrumbLink>
                )}
              </BreadcrumbItem>
              {!isLast && (
                <BreadcrumbSeparator className={cn("text-muted-foreground/70")}>
                  <ChevronRight className="size-3.5 rtl:rotate-180" />
                </BreadcrumbSeparator>
              )}
            </Fragment>
          );
        })}
      </BreadcrumbList>
    </Breadcrumb>
  );
};
