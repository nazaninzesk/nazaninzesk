export type NavIconName =
  | "home"
  | "user"
  | "folder-kanban"
  | "briefcase"
  | "notebook-pen"
  | "mail"
  | "file-text"
  | "graduation-cap"
  | "sparkles"
  | "library"
  | "compass"
  | "shield";

export interface NavDefinition {
  id: string;
  labelKey: string;
  /** Locale-neutral canonical route path. */
  path: string;
  icon: NavIconName;
}

export const primaryNavigation: NavDefinition[] = [
  { id: "home", labelKey: "nav.home", path: "/", icon: "home" },
  { id: "about", labelKey: "nav.about", path: "/about/", icon: "user" },
  { id: "projects", labelKey: "nav.projects", path: "/projects/", icon: "folder-kanban" },
  { id: "career", labelKey: "nav.career", path: "/career/", icon: "briefcase" },
  { id: "journal", labelKey: "nav.journal", path: "/journal/", icon: "notebook-pen" },
  { id: "contact", labelKey: "nav.contact", path: "/contact/", icon: "mail" },
];

export const careerNavigation: NavDefinition[] = [
  { id: "career-overview", labelKey: "nav.careerOverview", path: "/career/", icon: "compass" },
  { id: "experience", labelKey: "nav.experience", path: "/experience/", icon: "briefcase" },
  { id: "education", labelKey: "nav.education", path: "/education/", icon: "graduation-cap" },
  { id: "skills", labelKey: "nav.skills", path: "/skills/", icon: "sparkles" },
];

export const footerExplorePaths = [
  { id: "about", labelKey: "nav.about", path: "/about/", icon: "user" },
  { id: "projects", labelKey: "nav.projects", path: "/projects/", icon: "folder-kanban" },
  { id: "journal", labelKey: "nav.journal", path: "/journal/", icon: "notebook-pen" },
  { id: "bookshelf", labelKey: "nav.bookshelf", path: "/bookshelf/", icon: "library" },
  { id: "beyond-code", labelKey: "nav.beyondCode", path: "/beyond-code/", icon: "compass" },
] satisfies NavDefinition[];

export const footerCareerPaths = [
  { id: "career", labelKey: "nav.career", path: "/career/", icon: "briefcase" },
  { id: "experience", labelKey: "nav.experience", path: "/experience/", icon: "briefcase" },
  { id: "education", labelKey: "nav.education", path: "/education/", icon: "graduation-cap" },
  { id: "skills", labelKey: "nav.skills", path: "/skills/", icon: "sparkles" },
  { id: "resume", labelKey: "nav.resume", path: "/resume/", icon: "file-text" },
] satisfies NavDefinition[];
