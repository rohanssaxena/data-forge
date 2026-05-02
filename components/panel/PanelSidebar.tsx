"use client";

import { useAppStore } from "@/store/useAppStore";
import { SECTIONS } from "@/types";

export function PanelSidebar() {
  const { activeSection, setActiveSection } = useAppStore();

  return (
    <nav className="panel-nav shrink-0 overflow-y-auto">
      {SECTIONS.map((s) => {
        const active = activeSection === s.id;
        return (
          <button
            key={s.id}
            type="button"
            onClick={() => setActiveSection(s.id)}
            className={`panel-nav-item ${active ? "active" : ""} ${s.implemented ? "" : "coming-soon"}`}
          >
            <span className="title">{s.name}</span>
            <span className="subtitle">{s.subtitle}</span>
          </button>
        );
      })}
    </nav>
  );
}
