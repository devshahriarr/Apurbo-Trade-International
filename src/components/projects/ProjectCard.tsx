import { Project } from "@/types";
import Link from "next/link";
import { MapPin, Calendar, User, ArrowRight } from "lucide-react";

interface ProjectCardProps {
  project: Project;
}

function formatDate(dateStr: string): string {
  if (!dateStr) return "";
  const date = new Date(dateStr);
  return date.toLocaleDateString("en-GB", {
    year: "numeric",
    month: "short",
  });
}

export default function ProjectCard({ project }: ProjectCardProps) {
  return (
    <article className="ati-card group flex flex-col overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:border-ati-navy/20">
      
      {/* Category badge header */}
      <div className="flex items-center justify-between gap-3 border-b border-ati-border bg-ati-navy/[0.03] px-6 py-4">
        <span className="inline-block rounded-full bg-ati-orange/10 px-3 py-1 text-xs font-bold tracking-wider text-ati-orange uppercase">
          {project.category}
        </span>
        {project.completionDate && (
          <span className="flex items-center gap-1.5 text-xs text-ati-muted">
            <Calendar className="h-3.5 w-3.5" />
            {formatDate(project.completionDate)}
          </span>
        )}
      </div>

      {/* Body */}
      <div className="flex flex-grow flex-col p-6 lg:p-8">
        <h3 className="mb-3 text-xl font-bold leading-tight text-ati-navy group-hover:text-ati-orange transition-colors">
          {project.title}
        </h3>

        <p className="mb-5 flex-grow text-sm leading-relaxed text-ati-muted line-clamp-3">
          {project.description}
        </p>

        {/* Meta: client & location */}
        <div className="mb-6 space-y-2">
          <div className="flex items-center gap-2 text-sm">
            <User className="h-4 w-4 shrink-0 text-ati-orange" />
            <span className="font-medium text-ati-navy/80 truncate">{project.client}</span>
          </div>
          <div className="flex items-center gap-2 text-sm">
            <MapPin className="h-4 w-4 shrink-0 text-ati-orange" />
            <span className="text-ati-muted truncate">{project.location}</span>
          </div>
        </div>

        {/* Scope preview — first 2 items */}
        {project.scope && project.scope.length > 0 && (
          <div className="mb-6 rounded-lg bg-ati-background p-4">
            <p className="mb-2 text-xs font-bold uppercase tracking-wider text-ati-muted">
              Scope
            </p>
            <ul className="space-y-1">
              {project.scope.slice(0, 2).map((item, i) => (
                <li key={i} className="flex items-start gap-2 text-xs text-ati-dark">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-ati-orange" />
                  {item}
                </li>
              ))}
              {project.scope.length > 2 && (
                <li className="text-xs text-ati-muted pl-3.5">
                  +{project.scope.length - 2} more items
                </li>
              )}
            </ul>
          </div>
        )}

        {/* CTA */}
        <Link
          href={`/projects/${project.slug}`}
          className="mt-auto inline-flex items-center gap-2 text-sm font-semibold text-ati-orange transition-colors hover:text-ati-orange-dark focus:outline-none focus:ring-2 focus:ring-ati-orange/30 rounded"
          aria-label={`View details for ${project.title}`}
        >
          View Full Details
          <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
        </Link>
      </div>
    </article>
  );
}

