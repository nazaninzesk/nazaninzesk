import { ArrowRight, ExternalLink, FolderKanban, Star } from "lucide-react";
import { motion } from "motion/react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { useLocale } from "@/app/LocaleProvider";
import { GithubIcon } from "@/components/common/BrandIcons";
import { EntryCover } from "@/components/content/EntryCover";
import { Badge } from "@/components/ui/badge";
import type { ProjectEntry } from "@/content/types";
import { getCategoryLabel, getProjectStatusLabel, getProjectTypeLabel } from "@/lib/labels";
import { projectRoutePath } from "@/lib/routing/route-manifest";
import { cn } from "@/lib/utils";

export interface ProjectCardProps {
  project: ProjectEntry;
  className?: string;
  compact?: boolean;
}

export const ProjectCard = ({ project, className, compact = false }: ProjectCardProps) => {
  const { t } = useTranslation();
  const { locale } = useLocale();
  const href = projectRoutePath(locale, project.slug);
  const visibleTech = project.technologies.slice(0, compact ? 3 : 4);
  const extraTech = project.technologies.length - visibleTech.length;

  return (
    <motion.article
      whileHover={{ y: -3 }}
      transition={{ duration: 0.2, ease: "easeOut" }}
      data-project-card={project.slug}
      className={cn(
        "group bento-card flex h-full flex-col overflow-hidden transition-[border-color,box-shadow] duration-200 hover:border-primary/35 hover:shadow-[var(--card-shadow)]",
        className,
      )}
    >
      <EntryCover
        src={project.cover}
        alt=""
        fallbackIcon={FolderKanban}
        className={cn(compact ? "aspect-[16/9]" : "aspect-[16/10]", "border-b border-border")}
      />
      <div className="flex flex-1 flex-col p-5 pt-4.5">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
          <span className="font-semibold text-primary">
            {getCategoryLabel(t, project.category)}
          </span>
          <span aria-hidden="true" className="text-border">
            ·
          </span>
          <span>{getProjectStatusLabel(t, project.status)}</span>
          {project.featured && (
            <>
              <span aria-hidden="true" className="text-border">
                ·
              </span>
              <span className="inline-flex items-center gap-1 font-medium text-accent-foreground">
                <Star className="size-3 fill-current" aria-hidden="true" />
                {t("projects.featured")}
              </span>
            </>
          )}
        </div>

        <h3 className="card-title mt-2 text-[1.15rem]">
          <Link
            to={href}
            className="rounded-sm decoration-primary/50 underline-offset-4 transition-colors duration-150 hover:text-primary hover:underline"
          >
            {project.title}
          </Link>
        </h3>
        {project.projectType && (
          <p className="mt-1.5 text-xs text-muted-foreground">
            {getProjectTypeLabel(t, project.projectType)}
          </p>
        )}
        <p className="mt-2.5 line-clamp-3 text-sm leading-relaxed text-muted-foreground">
          {project.description}
        </p>

        {visibleTech.length > 0 && (
          <ul className="mt-4 flex flex-wrap gap-1.5" aria-label={t("projects.technologiesAria")}>
            {visibleTech.map((tech) => (
              <li key={tech}>
                <Badge variant="outline" className="font-mono text-[0.6875rem] font-medium">
                  {tech}
                </Badge>
              </li>
            ))}
            {extraTech > 0 && (
              <li>
                <Badge variant="ghost" className="font-mono">
                  +{extraTech}
                </Badge>
              </li>
            )}
          </ul>
        )}

        <div className="mt-auto flex items-center justify-between gap-3 border-t border-border/70 pt-4">
          <Link
            to={href}
            className="group/link inline-flex min-h-9 items-center gap-1.5 rounded-sm text-sm font-semibold text-primary transition-colors duration-150 hover:text-primary-hover"
          >
            {t("projects.caseStudy")}
            <ArrowRight
              className="size-3.5 transition-transform duration-150 group-hover/link:translate-x-0.5 rtl:rotate-180 rtl:group-hover/link:-translate-x-0.5"
              aria-hidden="true"
            />
          </Link>
          {(project.repository || project.demo) && (
            <div className="flex items-center gap-1">
              {project.repository && (
                <a
                  href={project.repository}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={t("projects.repositoryAria", { title: project.title })}
                  title={t("projects.repository")}
                  className="inline-flex size-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
                >
                  <GithubIcon className="size-4" aria-hidden="true" />
                </a>
              )}
              {project.demo && (
                <a
                  href={project.demo}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={t("projects.demoAria", { title: project.title })}
                  title={t("projects.demo")}
                  className="inline-flex size-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
                >
                  <ExternalLink className="size-4" aria-hidden="true" />
                </a>
              )}
            </div>
          )}
        </div>
      </div>
    </motion.article>
  );
};
