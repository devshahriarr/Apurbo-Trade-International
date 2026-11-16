import { getProjects, getProjectBySlug } from "@/lib/data";
import { notFound } from "next/navigation";
import { Metadata } from "next";
import PageHero from "@/components/common/PageHero";
import ProjectDetail from "@/components/projects/ProjectDetail";
import ContactCTA from "@/components/home/ContactCTA";

// ── Static Params ──────────────────────────────────────────
export async function generateStaticParams() {
  const projects = getProjects();
  return projects.map((project) => ({
    slug: project.slug,
  }));
}

// ── Dynamic Metadata ───────────────────────────────────────
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const project = getProjectBySlug(slug);

  if (!project) {
    return { title: "Project Not Found | Apurbo Trade International" };
  }

  return {
    title: `${project.title} | Apurbo Trade International`,
    description: project.description,
    openGraph: {
      title: `${project.title} | ATI`,
      description: project.description,
      type: "article",
    },
  };
}

// ── Page Component ─────────────────────────────────────────
export default async function ProjectPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const project = getProjectBySlug(slug);

  if (!project) {
    notFound();
  }

  return (
    <>
      <PageHero
        eyebrow={project.category}
        title={project.title}
        description={`${project.location} · Completed ${new Date(project.completionDate).toLocaleDateString("en-GB", { year: "numeric", month: "long" })}`}
      />
      <ProjectDetail project={project} />
      <ContactCTA />
    </>
  );
}

