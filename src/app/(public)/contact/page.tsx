import PageHero from "@/components/common/PageHero";
import ContactSection from "@/components/contact/ContactSection";

export const metadata = {
  title: "Contact Us | Apurbo Trade International",
  description:
    "Get in touch with Apurbo Trade International for project inquiries, procurement requirements, quotation requests, or any business partnership opportunities.",
};

export default function ContactPage() {
  return (
    <>
      <PageHero
        eyebrow="Get in Touch"
        title="Contact Us"
        description="Have a project requirement or business inquiry? Our team is ready to respond within 1–2 business days."
      />
      <ContactSection />
    </>
  );
}
