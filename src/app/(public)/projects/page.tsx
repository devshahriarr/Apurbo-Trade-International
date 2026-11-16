import { getProjects } from "@/lib/data";
import PageHero from "@/components/common/PageHero";
import ProjectsFilter from "@/components/projects/ProjectsFilter";
import ContactCTA from "@/components/home/ContactCTA";

export const metadata = {
  title: "Our Projects | Apurbo Trade International",
  description:
    "Explore Apurbo Trade International's completed infrastructure, road construction, material supply, and engineering projects across Bangladesh.",
};

export default function ProjectsPage() {
  const projects = getProjects();

  return (
    <>
      <PageHero
        eyebrow="Track Record"
        title="Our Projects"
        description="A portfolio of successfully completed contracting, supply, and infrastructure projects delivered with quality and reliability."
      />
      <ProjectsFilter projects={projects} />
      <ContactCTA />
    </>
  );
}
