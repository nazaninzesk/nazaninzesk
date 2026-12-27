import { useEffect, useRef } from "react";
import { Outlet, useLocation } from "react-router";
import { AmbientBackground } from "./AmbientBackground";
import { FixtureBanner } from "./FixtureBanner";
import { Footer } from "./Footer";
import { Header } from "./Header";
import { SkipLink } from "./SkipLink";

export const SiteLayout = () => {
  const location = useLocation();
  const mainRef = useRef<HTMLElement>(null);
  const previousPathname = useRef(location.pathname);

  useEffect(() => {
    if (previousPathname.current === location.pathname) return;
    previousPathname.current = location.pathname;
    if (location.hash) {
      const target = document.getElementById(decodeURIComponent(location.hash.slice(1)));
      if (target) {
        target.scrollIntoView({ block: "start" });
        mainRef.current?.focus({ preventScroll: true });
        return;
      }
    }
    window.scrollTo({ top: 0, left: 0, behavior: "auto" });
    mainRef.current?.focus({ preventScroll: true });
  }, [location.pathname, location.hash]);

  return (
    <div className="relative flex min-h-screen flex-col text-foreground">
      <AmbientBackground />
      <SkipLink />
      <FixtureBanner />
      <Header />
      <main
        id="main-content"
        ref={mainRef}
        tabIndex={-1}
        className="relative flex-1 focus:outline-none"
      >
        <div key={location.pathname} className="page-enter">
          <Outlet />
        </div>
      </main>
      <Footer />
    </div>
  );
};
