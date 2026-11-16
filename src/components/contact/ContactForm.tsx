"use client";

import { useState, FormEvent } from "react";
import { Send, CheckCircle2, AlertCircle, Loader2 } from "lucide-react";

type FormState = "idle" | "loading" | "success" | "error";

interface FormData {
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
}

const initialForm: FormData = {
  name: "",
  email: "",
  phone: "",
  subject: "",
  message: "",
};

export default function ContactForm() {
  const [form, setForm] = useState<FormData>(initialForm);
  const [state, setState] = useState<FormState>("idle");
  const [errors, setErrors] = useState<Partial<FormData>>({});

  // ── Validation ────────────────────────────────────────────
  function validate(): boolean {
    const newErrors: Partial<FormData> = {};

    if (!form.name.trim() || form.name.trim().length < 2)
      newErrors.name = "Full name is required (min 2 characters).";

    if (!form.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email))
      newErrors.email = "A valid email address is required.";

    if (!form.subject.trim())
      newErrors.subject = "Please provide a subject.";

    if (!form.message.trim() || form.message.trim().length < 20)
      newErrors.message = "Message must be at least 20 characters.";

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }

  // ── Handlers ──────────────────────────────────────────────
  function handleChange(
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    // Clear individual field error on change
    if (errors[name as keyof FormData]) {
      setErrors((prev) => ({ ...prev, [name]: undefined }));
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!validate()) return;

    setState("loading");

    // Simulate network request (replace with real API call when backend is ready)
    await new Promise((r) => setTimeout(r, 1500));

    // For now: always succeed with a confirmation message
    setState("success");
    setForm(initialForm);
  }

  // ── Success State ─────────────────────────────────────────
  if (state === "success") {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-ati-green/30 bg-ati-green/5 p-12 text-center">
        <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-ati-green/10">
          <CheckCircle2 className="h-9 w-9 text-ati-green" />
        </div>
        <h3 className="mb-3 text-2xl font-bold text-ati-navy">
          Message Sent!
        </h3>
        <p className="mb-6 max-w-sm text-ati-muted">
          Thank you for reaching out. We&apos;ll get back to you within 1–2
          business days.
        </p>
        <button
          onClick={() => setState("idle")}
          className="rounded-lg border border-ati-navy px-6 py-2.5 text-sm font-semibold text-ati-navy transition hover:bg-ati-navy hover:text-white"
        >
          Send Another Message
        </button>
      </div>
    );
  }

  // ── Shared input class ────────────────────────────────────
  const inputBase =
    "w-full rounded-lg border bg-white px-4 py-3 text-sm text-ati-dark placeholder:text-ati-muted focus:outline-none focus:ring-2 transition-colors";
  const inputNormal = `${inputBase} border-ati-border focus:border-ati-navy focus:ring-ati-navy/20`;
  const inputError = `${inputBase} border-ati-red/60 focus:border-ati-red focus:ring-ati-red/20`;

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6">
      {/* Name & Email */}
      <div className="grid gap-6 sm:grid-cols-2">
        <div>
          <label
            htmlFor="name"
            className="mb-1.5 block text-sm font-semibold text-ati-navy"
          >
            Full Name <span className="text-ati-red">*</span>
          </label>
          <input
            id="name"
            name="name"
            type="text"
            autoComplete="name"
            placeholder="e.g. Mr. Ahmed"
            value={form.name}
            onChange={handleChange}
            className={errors.name ? inputError : inputNormal}
            aria-describedby={errors.name ? "name-error" : undefined}
          />
          {errors.name && (
            <p id="name-error" className="mt-1.5 flex items-center gap-1 text-xs text-ati-red">
              <AlertCircle className="h-3.5 w-3.5" />
              {errors.name}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="email"
            className="mb-1.5 block text-sm font-semibold text-ati-navy"
          >
            Email Address <span className="text-ati-red">*</span>
          </label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={form.email}
            onChange={handleChange}
            className={errors.email ? inputError : inputNormal}
            aria-describedby={errors.email ? "email-error" : undefined}
          />
          {errors.email && (
            <p id="email-error" className="mt-1.5 flex items-center gap-1 text-xs text-ati-red">
              <AlertCircle className="h-3.5 w-3.5" />
              {errors.email}
            </p>
          )}
        </div>
      </div>

      {/* Phone & Subject */}
      <div className="grid gap-6 sm:grid-cols-2">
        <div>
          <label
            htmlFor="phone"
            className="mb-1.5 block text-sm font-semibold text-ati-navy"
          >
            Phone Number{" "}
            <span className="text-xs font-normal text-ati-muted">(optional)</span>
          </label>
          <input
            id="phone"
            name="phone"
            type="tel"
            autoComplete="tel"
            placeholder="+880 1X00 000000"
            value={form.phone}
            onChange={handleChange}
            className={inputNormal}
          />
        </div>

        <div>
          <label
            htmlFor="subject"
            className="mb-1.5 block text-sm font-semibold text-ati-navy"
          >
            Subject <span className="text-ati-red">*</span>
          </label>
          <select
            id="subject"
            name="subject"
            value={form.subject}
            onChange={handleChange}
            className={errors.subject ? inputError : inputNormal}
            aria-describedby={errors.subject ? "subject-error" : undefined}
          >
            <option value="" disabled>
              Select a subject…
            </option>
            <option value="Project Inquiry">Project Inquiry</option>
            <option value="Procurement & Supply">Procurement &amp; Supply</option>
            <option value="Quotation Request">Quotation Request</option>
            <option value="Partnership Opportunity">Partnership Opportunity</option>
            <option value="General Inquiry">General Inquiry</option>
          </select>
          {errors.subject && (
            <p id="subject-error" className="mt-1.5 flex items-center gap-1 text-xs text-ati-red">
              <AlertCircle className="h-3.5 w-3.5" />
              {errors.subject}
            </p>
          )}
        </div>
      </div>

      {/* Message */}
      <div>
        <label
          htmlFor="message"
          className="mb-1.5 block text-sm font-semibold text-ati-navy"
        >
          Message <span className="text-ati-red">*</span>
        </label>
        <textarea
          id="message"
          name="message"
          rows={6}
          placeholder="Describe your project, requirement, or inquiry in detail…"
          value={form.message}
          onChange={handleChange}
          className={`resize-none ${errors.message ? inputError : inputNormal}`}
          aria-describedby={errors.message ? "message-error" : undefined}
        />
        <div className="mt-1.5 flex items-start justify-between">
          {errors.message ? (
            <p id="message-error" className="flex items-center gap-1 text-xs text-ati-red">
              <AlertCircle className="h-3.5 w-3.5" />
              {errors.message}
            </p>
          ) : (
            <span />
          )}
          <span className="text-xs text-ati-muted">
            {form.message.length} chars
          </span>
        </div>
      </div>

      {/* Error Banner */}
      {state === "error" && (
        <div className="flex items-center gap-3 rounded-lg border border-ati-red/30 bg-ati-red/5 p-4 text-sm text-ati-red">
          <AlertCircle className="h-5 w-5 shrink-0" />
          Something went wrong. Please try again or contact us directly by phone.
        </div>
      )}

      {/* Submit */}
      <button
        type="submit"
        disabled={state === "loading"}
        className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-ati-orange px-8 py-4 text-base font-semibold text-white transition-all hover:bg-ati-orange-dark hover:-translate-y-0.5 hover:shadow-lg focus:outline-none focus:ring-2 focus:ring-ati-orange/50 disabled:opacity-60 disabled:pointer-events-none"
      >
        {state === "loading" ? (
          <>
            <Loader2 className="h-5 w-5 animate-spin" />
            Sending…
          </>
        ) : (
          <>
            <Send className="h-5 w-5" />
            Send Message
          </>
        )}
      </button>

      <p className="text-center text-xs text-ati-muted">
        We respond within 1–2 business days.{" "}
        <span className="text-ati-red">*</span> Required fields.
      </p>
    </form>
  );
}

