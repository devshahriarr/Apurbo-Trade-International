import { getContact, getCompany } from "@/lib/data";
import { Phone, Mail, MapPin, Clock, MessageCircle } from "lucide-react";
import ContactForm from "./ContactForm";

export default function ContactSection() {
  const contact = getContact();
  const company = getCompany();

  const contactDetails = [
    {
      icon: Phone,
      label: "Cell",
      value: contact.phone.cell,
      href: `tel:${contact.phone.cell.replace(/\s/g, "")}`,
    },
    {
      icon: Phone,
      label: "Office",
      value: contact.phone.office,
      href: `tel:${contact.phone.office.replace(/\s/g, "")}`,
    },
    {
      icon: Mail,
      label: "Email",
      value: contact.email,
      href: `mailto:${contact.email}`,
    },
    {
      icon: MapPin,
      label: "Office",
      value: contact.headOffice.fullAddress,
      href: `https://maps.google.com/?q=${encodeURIComponent(contact.headOffice.fullAddress)}`,
    },
  ];

  return (
    <section className="ati-section bg-ati-background">
      <div className="ati-container">
        <div className="grid gap-12 lg:grid-cols-5 lg:gap-16">

          {/* ── LEFT: Info Panel ────────────────────────────── */}
          <div className="lg:col-span-2 space-y-8">

            {/* Header */}
            <div>
              <p className="mb-3 text-sm font-bold uppercase tracking-wider text-ati-orange">
                Contact Us
              </p>
              <h2 className="text-3xl font-bold text-ati-navy md:text-4xl">
                Let&apos;s Discuss Your Project
              </h2>
              <p className="mt-4 leading-relaxed text-ati-muted">
                Whether you have a contracting requirement, procurement
                inquiry, or just want to explore a partnership — we&apos;re
                here to help.
              </p>
            </div>

            {/* Contact Details */}
            <div className="space-y-4">
              {contactDetails.map((item, i) => {
                const Icon = item.icon;
                return (
                  <a
                    key={i}
                    href={item.href}
                    target={item.label === "Office" && item.icon === MapPin ? "_blank" : undefined}
                    rel={item.label === "Office" && item.icon === MapPin ? "noopener noreferrer" : undefined}
                    className="group flex items-start gap-4 rounded-xl border border-ati-border bg-white p-4 transition-all hover:border-ati-navy/30 hover:shadow-sm"
                  >
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-ati-orange/10 text-ati-orange">
                      <Icon className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold uppercase tracking-wider text-ati-muted">
                        {item.label}
                      </p>
                      <p className="mt-0.5 break-words text-sm font-semibold text-ati-navy group-hover:text-ati-orange transition-colors">
                        {item.value}
                      </p>
                    </div>
                  </a>
                );
              })}
            </div>

            {/* Business Hours */}
            <div className="rounded-xl border border-ati-border bg-white p-6">
              <div className="mb-3 flex items-center gap-2">
                <Clock className="h-5 w-5 text-ati-orange" />
                <h3 className="font-bold text-ati-navy">Business Hours</h3>
              </div>
              <div className="space-y-1 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-ati-muted">{contact.businessHours.days}</span>
                  <span className="font-semibold text-ati-navy">
                    {contact.businessHours.time}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-ati-muted">Friday</span>
                  <span className="font-semibold text-ati-red">Closed</span>
                </div>
              </div>
            </div>

            {/* WhatsApp quick-action */}
            <a
              href={`https://wa.me/${contact.phone.cell.replace(/[\s+]/g, "")}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#25D366] bg-[#25D366]/5 px-6 py-3.5 text-sm font-semibold text-[#128C7E] transition-all hover:bg-[#25D366] hover:text-white"
            >
              <MessageCircle className="h-5 w-5" />
              Chat on WhatsApp
            </a>
          </div>

          {/* ── RIGHT: Form Panel ────────────────────────────── */}
          <div className="lg:col-span-3">
            <div className="rounded-2xl border border-ati-border bg-white p-8 shadow-sm lg:p-10">
              <div className="mb-8">
                <h3 className="text-xl font-bold text-ati-navy">
                  Send Us a Message
                </h3>
                <p className="mt-1 text-sm text-ati-muted">
                  Fill in the form below and our team at{" "}
                  <span className="font-semibold text-ati-navy">
                    {company.shortName}
                  </span>{" "}
                  will respond within 1–2 business days.
                </p>
              </div>
              <ContactForm />
            </div>
          </div>

        </div>
      </div>
    </section>
  );
}

