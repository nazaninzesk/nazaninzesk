import type { ReactElement } from "react";
import { Route, Routes } from "react-router";
import { AboutPage } from "@/features/about/AboutPage";
import { BeyondCodePage } from "@/features/beyond-code/BeyondCodePage";
import { BookDetailPage } from "@/features/bookshelf/BookDetailPage";
import { BookshelfPage } from "@/features/bookshelf/BookshelfPage";
import { CareerPage } from "@/features/career/CareerPage";
import { ContactPage } from "@/features/contact/ContactPage";
import { EducationPage } from "@/features/education/EducationPage";
import { ExperiencePage } from "@/features/experience/ExperiencePage";
import { HomePage } from "@/features/home/HomePage";
import { ArticlePage } from "@/features/journal/ArticlePage";
import { JournalPage } from "@/features/journal/JournalPage";
import { JournalTaxonomyPage } from "@/features/journal/JournalTaxonomyPage";
import { NotFoundPage } from "@/features/not-found/NotFoundPage";
import { PrivacyPage } from "@/features/privacy/PrivacyPage";
import { ProjectDetailPage } from "@/features/projects/ProjectDetailPage";
import { ProjectsPage } from "@/features/projects/ProjectsPage";
import { ResumePage } from "@/features/resume/ResumePage";
import { SkillsPage } from "@/features/skills/SkillsPage";
import { usePortfolio } from "@/app/PortfolioProvider";
import type { AppLocale } from "@/lib/locales";
import type { RouteDescriptor } from "@/lib/routing/route-manifest";
import { localizePath } from "@/lib/url";
import { SiteLayout } from "@/components/layout/SiteLayout";

const relativeRoutePath = (locale: AppLocale, segment: string): string => {
  const localized = localizePath(locale, segment);
  return localized === "/" ? (locale === "fa" ? "" : "") : localized.replace(/^\/+/, "");
};

const buildRoutes = (locale: AppLocale, routes: readonly RouteDescriptor[]): ReactElement[] => {
  const elements: ReactElement[] = [];
  const localeRoutes = routes.filter((route) => route.locale === locale);
  const hasPath = (segment: string) =>
    localeRoutes.some((route) => route.path === localizePath(locale, segment));
  const hasKind = (kind: RouteDescriptor["kind"]) =>
    localeRoutes.some((route) => route.kind === kind);

  const add = (key: string, segment: string, element: ReactElement, index = false) => {
    if (!hasPath(segment)) return;
    if (index) {
      elements.push(<Route key={`${locale}-${key}`} index element={element} />);
    } else {
      elements.push(
        <Route
          key={`${locale}-${key}`}
          path={relativeRoutePath(locale, segment)}
          element={element}
        />,
      );
    }
  };

  if (locale === "en") {
    if (hasPath("/")) elements.push(<Route key="en-home" index element={<HomePage />} />);
  } else if (hasPath("/")) {
    elements.push(<Route key="fa-home" path="fa" element={<HomePage />} />);
  }

  add("about", "/about/", <AboutPage />);
  add("projects", "/projects/", <ProjectsPage />);
  if (hasPath("/projects/") && hasKind("project")) {
    elements.push(
      <Route
        key={`${locale}-project`}
        path={relativeRoutePath(locale, "/projects/:slug/")}
        element={<ProjectDetailPage />}
      />,
    );
  }
  add("career", "/career/", <CareerPage />);
  add("experience", "/experience/", <ExperiencePage />);
  add("education", "/education/", <EducationPage />);
  add("skills", "/skills/", <SkillsPage />);
  add("resume", "/resume/", <ResumePage />);
  add("contact", "/contact/", <ContactPage />);
  add("privacy", "/privacy/", <PrivacyPage />);

  add("journal", "/journal/", <JournalPage />);
  if (hasPath("/journal/")) {
    if (hasKind("article")) {
      elements.push(
        <Route
          key={`${locale}-article`}
          path={relativeRoutePath(locale, "/journal/:slug/")}
          element={<ArticlePage />}
        />,
      );
    }
    if (hasKind("journal-category")) {
      elements.push(
        <Route
          key={`${locale}-journal-category`}
          path={relativeRoutePath(locale, "/journal/categories/:slug/")}
          element={<JournalTaxonomyPage kind="category" />}
        />,
      );
    }
    if (hasKind("journal-tag")) {
      elements.push(
        <Route
          key={`${locale}-journal-tag`}
          path={relativeRoutePath(locale, "/journal/tags/:slug/")}
          element={<JournalTaxonomyPage kind="tag" />}
        />,
      );
    }
  }

  add("beyond-code", "/beyond-code/", <BeyondCodePage />);
  add("bookshelf", "/bookshelf/", <BookshelfPage />);
  if (hasPath("/bookshelf/") && hasKind("book")) {
    elements.push(
      <Route
        key={`${locale}-book`}
        path={relativeRoutePath(locale, "/bookshelf/:slug/")}
        element={<BookDetailPage />}
      />,
    );
  }

  return elements;
};

export const AppRoutes = () => {
  const { routes } = usePortfolio();
  return (
    <Routes>
      <Route element={<SiteLayout />}>
        {buildRoutes("en", routes)}
        {buildRoutes("fa", routes)}
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
};
