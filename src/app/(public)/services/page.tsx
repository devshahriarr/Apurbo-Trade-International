import { Metadata } from "next";
import PageHero from "@/components/common/PageHero";
import ServicesGrid from "@/components/services/ServicesGrid";
import WhyChooseUs from "@/components/home/WhyChooseUs";
import ContactCTA from "@/components/home/ContactCTA";

export const metadata: Metadata = {
  title: "Our Services",
  description:
    "Explore Apurbo Trade International's full range of services: construction & engineering, HVAC, electrical, fire safety, industrial, procurement & supply solutions.",
  openGraph: {
    title: "Our Services | Apurbo Trade International",
    description:
      "Professional contracting, engineering, procurement and supply solutions for modern infrastructure.",
  },
};

export default function ServicesPage() {
  return (
    <>
      <PageHero 
        title="Our Services" 
        description="Professional contracting, engineering, procurement and supply solutions for modern infrastructure."
        eyebrow="What We Do"
      />
      <ServicesGrid />
      <WhyChooseUs />
      <ContactCTA />
    </>
  );
}
