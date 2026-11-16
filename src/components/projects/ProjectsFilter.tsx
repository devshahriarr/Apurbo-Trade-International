"use client";

import { useState, useMemo } from "react";
import { Project } from "@/types";
import ProjectCard from "./ProjectCard";
import { Search, SlidersHorizontal } from "lucide-react";

interface ProjectsFilterProps {
  projects: Project[];
}

export default function ProjectsFilter({ projects }: ProjectsFilterProps) {
  const [activeCategory, setActiveCategory] = useState<string>("All");
  const [searchQuery, setSearchQuery] = useState<string>("");

  // Derive unique categories from projects
  const categories = useMemo(() => {
    const cats = Array.from(new Set(projects.map((p) => p.category)));
    return ["All", ...cats];
  }, [projects]);

  // Filter logic: category + search
  const filtered = useMemo(() => {
    return projects.filter((project) => {
      const matchesCategory =
        activeCategory === "All" || project.category === activeCategory;
      const query = searchQuery.toLowerCase();
      const matchesSearch =
        query === "" ||
        project.title.toLowerCase().includes(query) ||
        project.client.toLowerCase().includes(query) ||
        project.location.toLowerCase().includes(query) ||
        project.description.toLowerCase().includes(query);
      return matchesCategory && matchesSearch;
    });
  }, [projects, activeCategory, searchQuery]);

  return (
    <section className="ati-section bg-ati-background">
      <div className="ati-container">

        {/* Controls Bar */}
        <div className="mb-10 flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          
          {/* Search */}
          <div className="relative max-w-sm w-full">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ati-muted" />
            <input
              type="text"
              placeholder="Search by title, client, or location…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-lg border border-ati-border bg-white py-3 pl-10 pr-4 text-sm text-ati-dark placeholder:text-ati-muted focus:border-ati-navy focus:outline-none focus:ring-2 focus:ring-ati-navy/20"
            />
          </div>

          {/* Category Filters */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="flex items-center gap-1.5 text-sm font-semibold text-ati-muted">
              <SlidersHorizontal className="h-4 w-4" />
              Filter:
            </span>
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setActiveCategory(cat)}
                className={`rounded-full border px-4 py-1.5 text-sm font-semibold transition-all focus:outline-none focus:ring-2 focus:ring-ati-navy/30 ${
                  activeCategory === cat
                    ? "border-ati-navy bg-ati-navy text-white"
                    : "border-ati-border bg-white text-ati-navy hover:border-ati-navy/40 hover:bg-ati-navy/5"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Results count */}
        <p className="mb-8 text-sm text-ati-muted">
          Showing <span className="font-semibold text-ati-navy">{filtered.length}</span> of{" "}
          <span className="font-semibold text-ati-navy">{projects.length}</span> projects
        </p>

        {/* Grid */}
        {filtered.length > 0 ? (
          <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
            {filtered.map((project) => (
              <ProjectCard key={project.id} project={project} />
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-ati-navy/10">
              <Search className="h-8 w-8 text-ati-navy/50" />
            </div>
            <h3 className="mb-2 text-xl font-bold text-ati-navy">No Projects Found</h3>
            <p className="max-w-sm text-sm text-ati-muted">
              No projects match your current filters. Try a different category or search term.
            </p>
            <button
              onClick={() => { setActiveCategory("All"); setSearchQuery(""); }}
              className="mt-6 rounded-lg border border-ati-navy px-6 py-2 text-sm font-semibold text-ati-navy transition hover:bg-ati-navy hover:text-white"
            >
              Reset Filters
            </button>
          </div>
        )}

      </div>
    </section>
  );
}

