import { getCredentials } from "@/lib/data";
import { Credential } from "@/types";
import {
  FileCheck,
  Receipt,
  Landmark,
  ClipboardList,
  ShieldCheck,
} from "lucide-react";

// ── Map credential type strings → icon components ──────────
const typeIconMap: Record<string, React.ElementType> = {
  "Business Registration": FileCheck,
  "VAT Registration": Receipt,
  "Tax Identification": Landmark,
  "Experience & Project Credentials": ClipboardList,
};

function CredentialCard({ credential }: { credential: Credential }) {
  const Icon = typeIconMap[credential.type] || ShieldCheck;

  return (
    <article className="ati-card flex flex-col overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:shadow-lg hover:border-ati-navy/20">
      {/* Top accent bar */}
      <div className="h-1 w-full bg-gradient-to-r from-ati-navy to-ati-orange" />

      <div className="flex flex-grow flex-col p-8">
        {/* Icon + type */}
        <div className="mb-6 flex items-start gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-ati-navy text-white">
            <Icon className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-ati-orange">
              {credential.type}
            </p>
            <h3 className="mt-1 text-xl font-bold text-ati-navy">
              {credential.title}
            </h3>
          </div>
        </div>

        <p className="flex-grow text-sm leading-relaxed text-ati-muted">
          {credential.description}
        </p>

        {/* Verified badge */}
        <div className="mt-6 flex items-center gap-2 border-t border-ati-border pt-5">
          <ShieldCheck className="h-4 w-4 text-ati-green" />
          <span className="text-xs font-semibold text-ati-green">
            Verified & Official Document
          </span>
        </div>
      </div>
    </article>
  );
}

export default function CredentialsList() {
  const credentials = getCredentials().filter((c) => c.publicDisplay);

  return (
    <section className="ati-section bg-ati-background">
      <div className="ati-container">
        {/* Section Header */}
        <div className="mb-14 max-w-3xl">
          <p className="mb-3 text-sm font-bold tracking-wider text-ati-orange uppercase">
            Official Documents
          </p>
          <h2 className="mb-4 text-3xl font-bold text-ati-navy md:text-4xl">
            Our Credentials & Certifications
          </h2>
          <p className="text-lg leading-relaxed text-ati-muted">
            Apurbo Trade International maintains full legal compliance and
            professional registration across all required regulatory bodies in
            Bangladesh.
          </p>
        </div>

        {/* Grid */}
        <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-2">
          {credentials.map((credential) => (
            <CredentialCard key={credential.id} credential={credential} />
          ))}
        </div>
      </div>
    </section>
  );
}

