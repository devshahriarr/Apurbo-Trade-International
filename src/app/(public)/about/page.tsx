import { Metadata } from "next";
import AboutHero from "@/components/about/AboutHero";
import CompanyOverview from "@/components/about/CompanyOverview";
import BusinessActivities from "@/components/home/BusinessActivities";
import VisionMission from "@/components/home/VisionMission";
import CoreValues from "@/components/home/CoreValues";
import WhyChooseUs from "@/components/home/WhyChooseUs";
import ProprietorMessage from "@/components/home/ProprietorMessage";
import ContactCTA from "@/components/home/ContactCTA";

export const metadata: Metadata = {
  title: "About Us",
  description:
    "Learn about Apurbo Trade International — our history, vision, mission, core values, and the proprietor behind Bangladesh's trusted contracting and supply firm.",
  openGraph: {
    title: "About Us | Apurbo Trade International",
    description:
      "Our history, vision, mission, core values, and the team behind ATI.",
  },
};

export default function AboutPage() {
  return (
    <>
      <AboutHero />
      <CompanyOverview />
      <BusinessActivities />
      <VisionMission />
      <CoreValues />
      <WhyChooseUs />
      <ProprietorMessage />
      <ContactCTA />
    </>
  );
}
