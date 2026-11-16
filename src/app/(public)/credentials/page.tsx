import PageHero from "@/components/common/PageHero";
import CredentialsList from "@/components/certificates/CredentialsList";
import ContactCTA from "@/components/home/ContactCTA";

export const metadata = {
  title: "Credentials & Certifications | Apurbo Trade International",
  description:
    "View Apurbo Trade International's official Trade License, VAT Certificate, TIN Certificate, and Work Completion Certificates — all verified government-issued documents.",
};

export default function CredentialsPage() {
  return (
    <>
      <PageHero
        eyebrow="Official Documents"
        title="Our Credentials"
        description="Fully licensed, tax-registered, and professionally certified — Apurbo Trade International operates with complete regulatory compliance across all business activities."
      />
      <CredentialsList />
      <ContactCTA />
    </>
  );
}
