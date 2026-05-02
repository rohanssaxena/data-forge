"use client";

import { useAppStore } from "@/store/useAppStore";
import { SECTIONS } from "@/types";

export function ComingSoon() {
  const { activeSection } = useAppStore();
  const meta = SECTIONS.find((s) => s.id === activeSection)!;

  return (
    <div
      className="flex flex-col items-center justify-center h-full text-center"
      style={{ padding: "var(--sp-7) var(--panel-pad-inline)" }}
    >
      <div
        className="mono"
        style={{
          fontSize: "var(--fs-xs)",
          letterSpacing: "0.14em",
          textTransform: "uppercase",
          color: "var(--color-text-muted)",
          marginBottom: 10,
        }}
      >
        Section {String(meta.id).padStart(2, "0")}
      </div>
      <h2
        style={{
          fontFamily: "var(--font-sans)",
          fontSize: "var(--fs-sm)",
          fontWeight: 500,
          margin: 0,
          marginBottom: 6,
          color: "var(--color-text-primary)",
        }}
      >
        {meta.name}
      </h2>
      <p style={{ color: "var(--color-text-secondary)", marginBottom: 20 }}>{meta.subtitle}</p>
      <div
        style={{
          padding: "6px 14px",
          fontFamily: "var(--font-sans)",
          fontSize: "var(--fs-xs)",
          letterSpacing: "0.12em",
          textTransform: "uppercase",
          color: "var(--color-text-muted)",
          background: "transparent",
          border: "1px solid var(--color-border-strong)",
          borderRadius: "var(--r-sm)",
        }}
      >
        Coming soon
      </div>
    </div>
  );
}
