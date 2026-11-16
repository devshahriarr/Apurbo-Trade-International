import {
  getWhyChooseUs,
  getProjects,
  getCredentials,
} from "@/lib/data";
import {
  CheckCircle2,
  Award,
  Clock,
  Handshake,
  ShieldCheck,
  TrendingUp,
} from "lucide-react";

// Icon map for why-choose-us items (positional fallback by index)
const indexIcons = [Award, Clock, Handshake, ShieldCheck, TrendingUp, CheckCircle2];

export default function WhyChooseUsDetail() {
  const reasons = getWhyChooseUs();
  const projects = getProjects();
  const credentials = getCredentials().filter((c) => c.publicDisplay);

  // ── Derived Stats ─────────────────────────────────────────
  const stats = [
    {
      value: `${projects.length}+`,
      label: "Projects Completed",
    },
    {
      value: `${credentials.length}`,
      label: "Active Certifications",
    },
    {
      value: "5+",
      label: "Years in Operation",
    },
    {
      value: "100%",
      label: "Client Satisfaction Goal",
    },
  ];

  return (
    <>
      {/* ── Stats Band ──────────────────────────────────────── */}
      <section className="bg-ati-navy py-16 text-white">
        <div className="ati-container">
          <div className="grid grid-cols-2 gap-8 md:grid-cols-4">
            {stats.map((stat, i) => (
              <div key={i} className="text-center">
                <p className="text-4xl font-bold text-ati-orange md:text-5xl">
                  {stat.value}
                </p>
                <p className="mt-2 text-sm font-semibold text-white/70 uppercase tracking-wider">
                  {stat.label}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Reasons Grid ────────────────────────────────────── */}
      <section className="ati-section bg-ati-background">
        <div className="ati-container">
          <div className="mb-14 max-w-3xl">
            <p className="mb-3 text-sm font-bold tracking-wider text-ati-orange uppercase">
              The ATI Advantage
            </p>
            <h2 className="mb-4 text-3xl font-bold text-ati-navy md:text-4xl">
              Why Clients Choose Apurbo Trade International
            </h2>
            <p className="text-lg leading-relaxed text-ati-muted">
              We combine technical competence, transparent operations, and a
              results-driven approach to deliver reliable contracting, supply,
              and engineering solutions across Bangladesh.
            </p>
          </div>

          <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
            {reasons.map((reason, index) => {
              const Icon = indexIcons[index % indexIcons.length];
              return (
                <article
                  key={reason.id}
                  className="ati-card flex flex-col p-8 transition-all duration-300 hover:-translate-y-1 hover:shadow-lg hover:border-ati-navy/20"
                >
                  <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-ati-orange/10 text-ati-orange">
                    <Icon className="h-7 w-7" />
                  </div>
                  <h3 className="mb-3 text-xl font-bold text-ati-navy">
                    {reason.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-ati-muted">
                    {reason.description}
                  </p>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── Commitment Statement ─────────────────────────────── */}
      <section className="ati-section bg-white">
        <div className="ati-container">
          <div className="mx-auto max-w-4xl rounded-3xl border border-ati-border bg-ati-navy p-10 text-white lg:p-16 relative overflow-hidden">
            {/* Decorative blobs */}
            <div className="pointer-events-none absolute -top-16 -left-16 h-48 w-48 rounded-full bg-ati-orange/10 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-16 -right-16 h-48 w-48 rounded-full bg-white/5 blur-3xl" />

            <div className="relative z-10 text-center">
              <div className="mb-6 inline-flex h-16 w-16 items-center justify-center rounded-full bg-ati-orange/10">
                <Award className="h-8 w-8 text-ati-orange" />
              </div>
              <h2 className="mb-6 text-3xl font-bold leading-tight md:text-4xl">
                Our Commitment to Excellence
              </h2>
              <p className="mx-auto max-w-2xl text-lg leading-relaxed text-white/80">
                Every project we undertake reflects our dedication to quality
                workmanship, timely delivery, and transparent communication.
                We treat each client relationship as a long-term partnership
                built on trust and consistent performance.
              </p>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
