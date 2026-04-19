"use client";

type Tone = "default" | "accent" | "warning" | "danger" | "success";

const bg: Record<Tone, string> = {
  default: "var(--color-surface)",
  accent: "rgba(37, 99, 235, 0.15)",
  warning: "rgba(217, 119, 6, 0.15)",
  danger: "rgba(220, 38, 38, 0.15)",
  success: "rgba(22, 163, 74, 0.15)",
};
const fg: Record<Tone, string> = {
  default: "var(--color-text-secondary)",
  accent: "var(--color-accent)",
  warning: "var(--color-warning)",
  danger: "var(--color-danger)",
  success: "var(--color-success)",
};

export function Badge({
  children,
  tone = "default",
  mono = false,
}: {
  children: React.ReactNode;
  tone?: Tone;
  mono?: boolean;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-xs font-medium ${
        mono ? "mono" : "sans"
      }`}
      style={{ background: bg[tone], color: fg[tone] }}
    >
      {children}
    </span>
  );
}
