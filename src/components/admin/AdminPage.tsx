"use client";

import BusinessesPanel from "./BusinessesPanel";
import DashboardPanel from "./DashboardPanel";
import DocumentsPanel from "./DocumentsPanel";
import MasterDataPanel from "./MasterDataPanel";
import SettingsPanel from "./SettingsPanel";
import TemplatesPanel from "./TemplatesPanel";

export default function AdminPage({ section }: { section: string }) {
  switch (section) {
    case "businesses":
      return (
        <>
          <div style={{ marginBottom: 16 }}>
            <h1 style={{ fontSize: 25, margin: "0 0 4px", color: "#1a2838" }}>
              Businesses
            </h1>
            <p style={{ margin: 0, color: "#778394", fontSize: 13 }}>
              Business profiles and their document settings.
            </p>
          </div>
          <BusinessesPanel />
        </>
      );
    case "parties":
      return (
        <MasterDataPanel
          section="parties"
          title="Parties"
          description="Customers, suppliers, contractors, and other contacts."
          createLabel="Add party"
        />
      );
    case "projects":
      return (
        <MasterDataPanel
          section="projects"
          title="Projects"
          description="Track government tender work and local projects."
          createLabel="Add project"
        />
      );
    case "products":
      return (
        <MasterDataPanel
          section="products"
          title="Products"
          description="Reusable items with business-specific rates and units."
          createLabel="Add product"
        />
      );
    case "documents":
      return <DocumentsPanel mode="documents" />;
    case "reports":
      return <DocumentsPanel mode="reports" />;
    case "templates":
      return <TemplatesPanel />;
    case "settings":
      return <SettingsPanel />;
    case "dashboard":
    default:
      return <DashboardPanel />;
  }
}
