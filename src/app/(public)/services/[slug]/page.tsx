import { getServices, getServiceBySlug } from "@/lib/data";
import { notFound } from "next/navigation";
import { Metadata } from "next";
import PageHero from "@/components/common/PageHero";
import ServiceDetail from "@/components/services/ServiceDetail";
import ContactCTA from "@/components/home/ContactCTA";

export async function generateStaticParams() {
  const services = getServices();
  return services.map((service) => ({
    slug: service.slug,
  }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const service = getServiceBySlug(slug);

  if (!service) {
    return { title: "Service Not Found" };
  }

  return {
    title: service.title,
    description: service.summary,
    openGraph: {
      title: `${service.title} | Apurbo Trade International`,
      description: service.summary,
      images: service.image ? [{ url: service.image }] : undefined,
    },
  };
}

export default async function ServicePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const service = getServiceBySlug(slug);

  if (!service) {
    notFound();
  }

  return (
    <>
      <PageHero 
        title={service.title} 
        description={service.summary}
      />
      <ServiceDetail service={service} />
      <ContactCTA />
    </>
  );
}
