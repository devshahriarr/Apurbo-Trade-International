import PageHero from "@/components/common/PageHero";
import WhyChooseUsDetail from "@/components/home/WhyChooseUsDetail";
import ContactCTA from "@/components/home/ContactCTA";

export const metadata = {
  title: "Why Choose Us | Apurbo Trade International",
  description:
    "Discover why clients across Bangladesh trust Apurbo Trade International for contracting, procurement, engineering, and supply projects — quality, reliability, and results.",
};

export default function WhyUsPage() {
  return (
    <>
      <PageHero
        eyebrow="The ATI Advantage"
        title="Why Choose Us"
        description="A track record of successful project delivery, certified credentials, and an unwavering commitment to quality and client satisfaction."
      />
      <WhyChooseUsDetail />
      <ContactCTA />
    </>
  );
}
