import { ChevronDown } from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useLocation } from "react-router";
import { useLocale } from "@/app/LocaleProvider";
import { usePortfolio } from "@/app/PortfolioProvider";
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
} from "@/components/ui/navigation-menu";
import {
  getVisibleCareerNavigation,
  getVisiblePrimaryNavigation,
  isNavActive,
} from "@/lib/navigation";
import { cn } from "@/lib/utils";
import { NAV_ICONS } from "./nav-icons";

const linkBase =
  "inline-flex h-9 flex-row items-center gap-1.5 rounded-full px-3 py-0 text-[0.8125rem] font-semibold whitespace-nowrap transition-colors duration-150";
const linkInactive =
  "bg-transparent text-muted-foreground hover:bg-accent hover:text-accent-foreground focus-visible:bg-accent focus-visible:text-accent-foreground";
const linkActive =
  "bg-primary text-primary-foreground hover:bg-primary-hover hover:text-primary-foreground focus-visible:bg-primary-hover focus-visible:text-primary-foreground";

export const DesktopNavigation = ({ className }: { className?: string }) => {
  const { t } = useTranslation();
  const location = useLocation();
  const { locale, dir } = useLocale();
  const { features, manifest } = usePortfolio();
  const [openMenu, setOpenMenu] = useState<string>("");
  const items = getVisiblePrimaryNavigation(locale, features, manifest);
  const careerItems = getVisibleCareerNavigation(locale, features);
  const careerActive = careerItems.some((item) => isNavActive(location.pathname, item.href));

  useEffect(() => {
    setOpenMenu("");
  }, [location.pathname]);

  if (items.length === 0) return null;

  return (
    <NavigationMenu
      dir={dir}
      viewport={false}
      value={openMenu}
      onValueChange={setOpenMenu}
      aria-label={t("nav.primary")}
      className={cn(
        "relative z-10 hidden max-w-none flex-none items-center justify-center lg:flex",
        className,
      )}
    >
      <NavigationMenuList className="gap-2.5">
        {items.map((item) => {
          const active = isNavActive(location.pathname, item.href);
          if (item.id === "career" && careerItems.length > 0) {
            return (
              <NavigationMenuItem key={item.id} className="flex items-center gap-0.5">
                <NavigationMenuLink
                  asChild
                  className={cn(linkBase, careerActive ? linkActive : linkInactive)}
                >
                  <Link
                    to={item.href}
                    aria-current={careerActive ? "page" : undefined}
                    data-nav-item={item.id}
                  >
                    {t(item.labelKey)}
                  </Link>
                </NavigationMenuLink>
                <NavigationMenuTrigger
                  showIcon={false}
                  aria-label={t("nav.careerMenuToggle")}
                  data-career-menu-trigger="true"
                  className="inline-flex size-8 items-center justify-center rounded-full bg-transparent p-0 text-muted-foreground transition-colors duration-150 hover:bg-accent hover:text-accent-foreground focus-visible:bg-accent focus-visible:text-accent-foreground focus-visible:outline-none data-[state=open]:bg-accent data-[state=open]:text-accent-foreground"
                >
                  <ChevronDown
                    className="size-3.5 transition-transform duration-200 group-data-[state=open]:rotate-180"
                    aria-hidden="true"
                  />
                </NavigationMenuTrigger>
                <NavigationMenuContent>
                  <div className="w-64 p-0.5">
                    <p className="px-2.5 pt-1 pb-2 text-[0.6875rem] font-bold tracking-[0.16em] text-muted-foreground uppercase">
                      {t("nav.careerMenuAria")}
                    </p>
                    <ul className="grid gap-0.5">
                      {careerItems.map((child) => {
                        const Icon = NAV_ICONS[child.icon];
                        const childActive = isNavActive(location.pathname, child.href);
                        return (
                          <li key={child.id}>
                            <NavigationMenuLink
                              asChild
                              className={cn(
                                "flex flex-row items-center gap-2.5 rounded-lg px-2.5 py-2 text-[0.8125rem] font-medium transition-colors duration-150",
                                childActive
                                  ? "bg-accent text-accent-foreground"
                                  : "text-foreground hover:bg-muted hover:text-foreground focus:bg-muted focus:text-foreground",
                              )}
                            >
                              <Link
                                to={child.href}
                                aria-current={childActive ? "page" : undefined}
                                onClick={() => setOpenMenu("")}
                              >
                                <Icon className="size-4 text-primary" aria-hidden="true" />
                                <span>{t(child.labelKey)}</span>
                              </Link>
                            </NavigationMenuLink>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                </NavigationMenuContent>
              </NavigationMenuItem>
            );
          }
          return (
            <NavigationMenuItem key={item.id}>
              <NavigationMenuLink
                asChild
                className={cn(linkBase, active ? linkActive : linkInactive)}
              >
                <Link
                  to={item.href}
                  aria-current={active ? "page" : undefined}
                  data-nav-item={item.id}
                >
                  {t(item.labelKey)}
                </Link>
              </NavigationMenuLink>
            </NavigationMenuItem>
          );
        })}
      </NavigationMenuList>
    </NavigationMenu>
  );
};
