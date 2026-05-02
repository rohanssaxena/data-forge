"use client";

import { Rnd } from "react-rnd";
import { X, GripHorizontal } from "lucide-react";
import { useAppStore } from "@/store/useAppStore";
import { Section1 } from "./sections/Section1";
import { Section2 } from "./sections/Section2";
import { Section3 } from "./sections/Section3";
import { ComingSoon } from "./sections/ComingSoon";
import { PanelSidebar } from "./PanelSidebar";

export function FloatingPanel() {
  const { activeSection, setPanelOpen } = useAppStore();

  return (
    <Rnd
      default={{ x: 60, y: 60, width: 980, height: 640 }}
      minWidth={740}
      minHeight={440}
      bounds="parent"
      dragHandleClassName="drag-handle"
      className="z-30"
    >
      <div className="panel-surface flex flex-col h-full">
        <div className="panel-header drag-handle">
          <div
            className="flex items-center"
            style={{ gap: "var(--sp-2)", color: "var(--color-text-muted)" }}
          >
            <GripHorizontal size={14} />
          </div>
          <button
            type="button"
            onClick={() => setPanelOpen(false)}
            className="btn-icon"
            aria-label="Close panel"
          >
            <X size={14} />
          </button>
        </div>

        <div className="flex flex-1 min-h-0">
          <PanelSidebar />
          <div className="flex-1 min-w-0 overflow-y-auto">
            {activeSection === 1 && <Section1 />}
            {activeSection === 2 && <Section2 />}
            {activeSection === 3 && <Section3 />}
            {activeSection >= 4 && <ComingSoon />}
          </div>
        </div>
      </div>
    </Rnd>
  );
}
