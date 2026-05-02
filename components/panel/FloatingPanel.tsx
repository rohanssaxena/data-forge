"use client";

import { useAppStore } from "@/store/useAppStore";
import { Section1 } from "./sections/Section1";
import { Section2 } from "./sections/Section2";
import { Section3 } from "./sections/Section3";
import { ComingSoon } from "./sections/ComingSoon";
import { PanelSidebar } from "./PanelSidebar";

export function FloatingPanel() {
  const { activeSection } = useAppStore();

  return (
    <div className="panel-pinned flex flex-col">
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
  );
}
