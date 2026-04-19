"use client";

import { Rnd } from "react-rnd";
import { Pin, PinOff, X } from "lucide-react";
import { useState } from "react";
import { useAppStore } from "@/store/useAppStore";
import { SECTIONS } from "@/types";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Section1 } from "./sections/Section1";
import { Section2 } from "./sections/Section2";
import { Section3 } from "./sections/Section3";
import { Section4 } from "./sections/Section4";
import { Section5 } from "./sections/Section5";
import { Section6 } from "./sections/Section6";
import { Section7 } from "./sections/Section7";
import { Section8 } from "./sections/Section8";
import { Section9 } from "./sections/Section9";
import { Section10 } from "./sections/Section10";

export function FloatingPanel({ pinned }: { pinned: boolean }) {
  const { activeSection, sectionStatus, setPanelPinned } = useAppStore();
  const meta = SECTIONS.find((s) => s.id === activeSection)!;
  const [collapsed, setCollapsed] = useState(false);

  const body = (
    <>
      <div
        className="flex items-center justify-between px-3 py-2 border-b cursor-move drag-handle"
        style={{ borderColor: "var(--color-border)", background: "var(--color-bg-secondary)" }}
      >
        <div className="flex items-center gap-2">
          <Badge mono>§{meta.id}</Badge>
          <h3 className="sans font-semibold text-sm">{meta.name}</h3>
          <Badge
            tone={
              sectionStatus[meta.id] === "complete"
                ? "success"
                : sectionStatus[meta.id] === "in_progress"
                ? "warning"
                : "default"
            }
          >
            {sectionStatus[meta.id]}
          </Badge>
        </div>
        <div className="flex items-center gap-1">
          <Button variant="icon" onClick={() => setPanelPinned(!pinned)} aria-label="Pin">
            {pinned ? <PinOff size={14} /> : <Pin size={14} />}
          </Button>
          <Button variant="icon" onClick={() => setCollapsed((v) => !v)}>
            <X size={14} />
          </Button>
        </div>
      </div>
      {!collapsed && (
        <div className="p-3 overflow-y-auto" style={{ maxHeight: pinned ? "calc(100vh - 110px)" : 560 }}>
          {activeSection === 1 && <Section1 />}
          {activeSection === 2 && <Section2 />}
          {activeSection === 3 && <Section3 />}
          {activeSection === 4 && <Section4 />}
          {activeSection === 5 && <Section5 />}
          {activeSection === 6 && <Section6 />}
          {activeSection === 7 && <Section7 />}
          {activeSection === 8 && <Section8 />}
          {activeSection === 9 && <Section9 />}
          {activeSection === 10 && <Section10 />}
        </div>
      )}
    </>
  );

  if (pinned) {
    return <div className="flex flex-col h-full">{body}</div>;
  }

  return (
    <Rnd
      default={{ x: 40, y: 40, width: 440, height: 520 }}
      minWidth={360}
      minHeight={220}
      bounds="parent"
      dragHandleClassName="drag-handle"
      className="z-30"
    >
      <div className="panel-surface flex flex-col overflow-hidden h-full">{body}</div>
    </Rnd>
  );
}
