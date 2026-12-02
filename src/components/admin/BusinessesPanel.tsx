"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Building2, Check, Globe, Mail, Phone, Plus, X } from "lucide-react";
import shellStyles from "./admin.module.css";
import contentStyles from "./admin-content.module.css";
import type { AdminBusiness } from "./types";

const styles = { ...shellStyles, ...contentStyles };

interface BusinessFormState {
  name: string;
  nameBn: string;
  logo: string;
  address: string;
  phone: string;
  email: string;
  website: string;
  footerText: string;
  currency: string;
  isActive: boolean;
}

const emptyForm: BusinessFormState = {
  name: "",
  nameBn: "",
  logo: "",
  address: "",
  phone: "",
  email: "",
  website: "",
  footerText: "",
  currency: "BDT",
  isActive: true,
};

export default function BusinessesPanel() {
  const [items, setItems] = useState<AdminBusiness[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<AdminBusiness | null>(null);
  const [adding, setAdding] = useState(false);
  const [fields, setFields] = useState<BusinessFormState>(emptyForm);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/v1/businesses");
      const data = res.ok ? await res.json() : [];
      setItems(Array.isArray(data) ? data : []);
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/v1/businesses")
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        if (active) setItems(Array.isArray(data) ? data : []);
      })
      .catch(() => {
        if (active) setItems([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  function openEdit(b: AdminBusiness) {
    setEditing(b);
    setAdding(false);
    setError("");
    setMessage("");
    setFields({
      name: b.name ?? "",
      nameBn: b.nameBn ?? "",
      logo: b.logo ?? "",
      address: b.address ?? "",
      phone: b.phone ?? "",
      email: b.email ?? "",
      website: b.website ?? "",
      footerText: b.footerText ?? "",
      currency: b.currency || "BDT",
      isActive: b.isActive,
    });
  }

  function openAdd() {
    setEditing(null);
    setAdding(true);
    setError("");
    setMessage("");
    setFields(emptyForm);
  }

  function closeModal() {
    setEditing(null);
    setAdding(false);
    setError("");
  }

  async function save(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");

    const res = await fetch(
      editing ? `/api/v1/businesses/${editing.id}` : "/api/v1/businesses",
      {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(fields),
      }
    );

    const result = await res.json().catch(() => ({}));
    setSaving(false);

    if (!res.ok) {
      setError(result.error || "Unable to save business profile.");
      return;
    }

    if (adding) {
      window.location.reload();
      return;
    }

    setEditing(null);
    setAdding(false);
    setMessage("Business profile updated successfully.");
    void load();
  }

  return (
    <>
      <div className={styles.businessActions}>
        <p>
          Manage profiles, Bangla headers, logos, and footer notes independently
          for each business.
        </p>
        <button className={styles.primaryButton} onClick={openAdd}>
          <Plus size={15} />
          Add business
        </button>
      </div>

      {loading ? (
        <div className={styles.panel}>
          <div className={styles.empty}>Loading business profiles…</div>
        </div>
      ) : (
        <div className={styles.businessGrid}>
          {items.map((b) => (
            <article className={styles.businessCard} key={b.id}>
              <span className={styles.businessIcon}>
                {b.logo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={b.logo}
                    alt={b.name}
                    style={{ width: 28, height: 28, objectFit: "contain" }}
                  />
                ) : (
                  <Building2 size={18} />
                )}
              </span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 8,
                    marginBottom: 4,
                  }}
                >
                  <h2 style={{ margin: 0 }}>{b.name}</h2>
                  <span
                    className={`${styles.status} ${b.isActive ? styles.issued : styles.cancelled}`}
                  >
                    {b.isActive ? "Active" : "Inactive"}
                  </span>
                </div>
                {b.nameBn && (
                  <p lang="bn" style={{ color: "#314256", fontWeight: 600 }}>
                    {b.nameBn}
                  </p>
                )}
                <p>{b.address || "Address not configured yet"}</p>
                <p style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <Phone size={12} /> {b.phone || "No phone configured"}
                </p>
                {b.email && (
                  <p style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <Mail size={12} /> {b.email}
                  </p>
                )}
                {b.website && (
                  <p style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <Globe size={12} /> {b.website}
                  </p>
                )}
                <div style={{ marginTop: 10, display: "flex", gap: 12, alignItems: "center" }}>
                  <span className={styles.pill}>Currency: {b.currency}</span>
                  <button className={styles.editLink} onClick={() => openEdit(b)}>
                    Edit profile
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {message && (
        <p role="status" className={styles.toast}>
          {message}
        </p>
      )}

      {(editing || adding) && (
        <div
          className={styles.modalBackdrop}
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) closeModal();
          }}
        >
          <form className={styles.modal} onSubmit={save}>
            <div className={styles.modalHeading}>
              <div>
                <h2>{adding ? "Add business" : "Edit business profile"}</h2>
                <p>
                  {editing?.name ??
                    "Set up a separate business workspace with independent documents."}
                </p>
              </div>
              <button type="button" onClick={closeModal} aria-label="Close">
                <X size={18} />
              </button>
            </div>

            <div className={styles.formGrid}>
              <label className={styles.field}>
                <span>Business Name *</span>
                <input
                  required
                  value={fields.name}
                  onChange={(e) => setFields({ ...fields, name: e.target.value })}
                  placeholder="e.g. Apurbo Trade International"
                />
              </label>

              <label className={styles.field}>
                <span>Bangla Name (বাংলা নাম)</span>
                <input
                  lang="bn"
                  value={fields.nameBn}
                  onChange={(e) => setFields({ ...fields, nameBn: e.target.value })}
                  placeholder="e.g. অপূর্ব ট্রেড ইন্টারন্যাশনাল"
                />
              </label>

              <label className={styles.field} style={{ gridColumn: "1 / -1" }}>
                <span>Business Address</span>
                <input
                  value={fields.address}
                  onChange={(e) =>
                    setFields({ ...fields, address: e.target.value })
                  }
                  placeholder="Street, area, city, postal code"
                />
              </label>

              <label className={styles.field}>
                <span>Contact Phone(s)</span>
                <input
                  value={fields.phone}
                  onChange={(e) => setFields({ ...fields, phone: e.target.value })}
                  placeholder="01680-966570, ..."
                />
              </label>

              <label className={styles.field}>
                <span>Email Address</span>
                <input
                  type="email"
                  value={fields.email}
                  onChange={(e) => setFields({ ...fields, email: e.target.value })}
                  placeholder="info@example.com"
                />
              </label>

              <label className={styles.field}>
                <span>Website URL</span>
                <input
                  type="url"
                  value={fields.website}
                  onChange={(e) =>
                    setFields({ ...fields, website: e.target.value })
                  }
                  placeholder="https://www.example.com"
                />
              </label>

              <label className={styles.field}>
                <span>Currency Code</span>
                <input
                  maxLength={3}
                  value={fields.currency}
                  onChange={(e) =>
                    setFields({
                      ...fields,
                      currency: e.target.value.toUpperCase(),
                    })
                  }
                  placeholder="BDT"
                />
              </label>

              <label className={styles.field} style={{ gridColumn: "1 / -1" }}>
                <span>Logo Path or URL</span>
                <input
                  value={fields.logo}
                  onChange={(e) => setFields({ ...fields, logo: e.target.value })}
                  placeholder="/images/logo/logo 01.PNG"
                />
              </label>

              <label className={styles.field} style={{ gridColumn: "1 / -1" }}>
                <span>Print Footer Text</span>
                <input
                  value={fields.footerText}
                  onChange={(e) =>
                    setFields({ ...fields, footerText: e.target.value })
                  }
                  placeholder="Thank you for your business."
                />
              </label>

              {editing && (
                <label
                  className={styles.checkboxField}
                  style={{ gridColumn: "1 / -1" }}
                >
                  <input
                    type="checkbox"
                    checked={fields.isActive}
                    onChange={(e) =>
                      setFields({ ...fields, isActive: e.target.checked })
                    }
                  />
                  <span>Active business profile</span>
                </label>
              )}

              {error && <p className={styles.formError}>{error}</p>}

              <div className={styles.modalActions}>
                <button
                  type="button"
                  className={styles.secondaryButton}
                  onClick={closeModal}
                >
                  Cancel
                </button>
                <button className={styles.primaryButton} disabled={saving}>
                  <Check size={15} />
                  {saving ? "Saving…" : adding ? "Create business" : "Save profile"}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
