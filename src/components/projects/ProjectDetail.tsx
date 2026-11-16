import { Project } from "@/types";
import {
  MapPin,
  Calendar,
  User,
  FileText,
  CheckCircle2,
  ArrowLeft,
  Tag,
} from "lucide-react";
import Link from "next/link";
import Image from "next/image";

interface ProjectDetailProps {
  project: Project;
}

function formatDate(dateStr: string): string {
  if (!dateStr) return "—";
  const date = new Date(dateStr);
  return date.toLocaleDateString("en-GB", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

export default function ProjectDetail({ project }: ProjectDetailProps) {
  return (
    <section className="ati-section bg-ati-background">
      <div className="ati-container">

        {/* Back Link */}
        <div className="mb-10">
          <Link
            href="/projects"
            className="inline-flex items-center gap-2 text-sm font-semibold text-ati-muted transition-colors hover:text-ati-navy focus:outline-none focus:ring-2 focus:ring-ati-navy/30 rounded"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to All Projects
          </Link>
        </div>

        <div className="grid gap-10 lg:grid-cols-3 lg:gap-14">

          {/* ── LEFT: Main Content ─────────────────────────── */}
          <div className="lg:col-span-2 space-y-10">

            {/* Header */}
            <div>
              <span className="mb-4 inline-block rounded-full bg-ati-orange/10 px-4 py-1.5 text-xs font-bold tracking-wider text-ati-orange uppercase">
                {project.category}
              </span>
              <h1 className="text-3xl font-bold leading-tight text-ati-navy md:text-4xl lg:text-5xl">
                {project.title}
              </h1>
            </div>

            {/* Description */}
            <div className="rounded-2xl border border-ati-border bg-white p-8">
              <h2 className="mb-4 text-lg font-bold text-ati-navy">
                Project Overview
              </h2>
              <p className="leading-relaxed text-ati-dark text-base">
                {project.description}
              </p>
            </div>

            {/* Scope of Work */}
            {project.scope && project.scope.length > 0 && (
              <div className="rounded-2xl border border-ati-border bg-white p-8">
                <h2 className="mb-6 text-lg font-bold text-ati-navy">
                  Scope of Work
                </h2>
                <ul className="grid gap-3 sm:grid-cols-2">
                  {project.scope.map((item, index) => (
                    <li key={index} className="flex items-start gap-3">
                      <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-ati-orange" />
                      <span className="text-sm font-medium leading-relaxed text-ati-dark">
                        {item}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Completion Certificate Image (if available) */}
            {project.certificateImage && (
              <div className="rounded-2xl border border-ati-border bg-white p-8">
                <h2 className="mb-6 text-lg font-bold text-ati-navy">
                  Completion Certificate
                </h2>
                <div className="relative aspect-[3/4] w-full max-w-sm overflow-hidden rounded-xl border border-ati-border shadow-md">
                  <Image
                    src={project.certificateImage}
                    alt={`Completion certificate for ${project.title}`}
                    fill
                    className="object-contain"
                  />
                </div>
              </div>
            )}

            {/* Project Images (if any) */}
            {project.images && project.images.length > 0 && (
              <div className="rounded-2xl border border-ati-border bg-white p-8">
                <h2 className="mb-6 text-lg font-bold text-ati-navy">
                  Project Gallery
                </h2>
                <div className="grid gap-4 sm:grid-cols-2">
                  {project.images.map((img, index) => (
                    <div
                      key={index}
                      className="relative aspect-[4/3] overflow-hidden rounded-xl border border-ati-border"
                    >
                      <Image
                        src={img}
                        alt={`${project.title} — image ${index + 1}`}
                        fill
                        className="object-cover"
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}

          </div>

          {/* ── RIGHT: Sidebar Info Card ───────────────────── */}
          <div className="lg:col-span-1">
            <div className="sticky top-24 space-y-6">

              {/* Project Details Card */}
              <div className="rounded-2xl border border-ati-border bg-white p-8 shadow-sm">
                <h2 className="mb-6 text-base font-bold uppercase tracking-wider text-ati-navy">
                  Project Details
                </h2>

                <dl className="space-y-5">
                  {/* Client */}
                  <div className="flex items-start gap-3">
                    <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-ati-orange/10">
                      <User className="h-4 w-4 text-ati-orange" />
                    </div>
                    <div>
                      <dt className="text-xs font-bold uppercase tracking-wider text-ati-muted">
                        Client
                      </dt>
                      <dd className="mt-0.5 text-sm font-semibold text-ati-navy">
                        {project.client}
                      </dd>
                    </div>
                  </div>

                  {/* Location */}
                  <div className="flex items-start gap-3">
                    <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-ati-orange/10">
                      <MapPin className="h-4 w-4 text-ati-orange" />
                    </div>
                    <div>
                      <dt className="text-xs font-bold uppercase tracking-wider text-ati-muted">
                        Location
                      </dt>
                      <dd className="mt-0.5 text-sm font-semibold text-ati-navy">
                        {project.location}
                      </dd>
                    </div>
                  </div>

                  {/* Completion Date */}
                  {project.completionDate && (
                    <div className="flex items-start gap-3">
                      <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-ati-orange/10">
                        <Calendar className="h-4 w-4 text-ati-orange" />
                      </div>
                      <div>
                        <dt className="text-xs font-bold uppercase tracking-wider text-ati-muted">
                          Completed
                        </dt>
                        <dd className="mt-0.5 text-sm font-semibold text-ati-navy">
                          {formatDate(project.completionDate)}
                        </dd>
                      </div>
                    </div>
                  )}

                  {/* Category */}
                  <div className="flex items-start gap-3">
                    <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-ati-orange/10">
                      <Tag className="h-4 w-4 text-ati-orange" />
                    </div>
                    <div>
                      <dt className="text-xs font-bold uppercase tracking-wider text-ati-muted">
                        Category
                      </dt>
                      <dd className="mt-0.5 text-sm font-semibold text-ati-navy">
                        {project.category}
                      </dd>
                    </div>
                  </div>

                  {/* Work Order No */}
                  {project.workOrderNo && (
                    <div className="flex items-start gap-3">
                      <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-ati-orange/10">
                        <FileText className="h-4 w-4 text-ati-orange" />
                      </div>
                      <div>
                        <dt className="text-xs font-bold uppercase tracking-wider text-ati-muted">
                          Work Order No.
                        </dt>
                        <dd className="mt-0.5 font-mono text-sm font-semibold text-ati-navy">
                          {project.workOrderNo}
                        </dd>
                      </div>
                    </div>
                  )}
                </dl>
              </div>

              {/* CTA Box */}
              <div className="relative overflow-hidden rounded-2xl bg-ati-navy p-8 text-white">
                <div className="absolute -right-6 -top-6 h-24 w-24 rounded-full bg-ati-orange/20 blur-2xl" />
                <div className="relative z-10">
                  <p className="mb-2 text-xs font-bold uppercase tracking-wider text-ati-orange">
                    Start a Project
                  </p>
                  <h3 className="mb-3 text-lg font-bold leading-tight">
                    Have a similar project requirement?
                  </h3>
                  <p className="mb-6 text-sm leading-relaxed text-white/70">
                    Contact us to discuss your project scope, timeline, and budget.
                  </p>
                  <Link
                    href="/contact"
                    className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-ati-orange px-5 py-3 text-sm font-semibold text-white transition-all hover:bg-ati-orange-dark focus:outline-none focus:ring-2 focus:ring-ati-orange/50"
                  >
                    Get in Touch
                  </Link>
                </div>
              </div>

            </div>
          </div>

        </div>
      </div>
    </section>
  );
}

