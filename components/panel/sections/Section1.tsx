"use client";

import { useAppStore } from "@/store/useAppStore";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/Button";

export function Section1() {
  const {
    activeSnapshotId,
    inspectReport,
    setInspectReport,
    setSectionStatus,
    setSelectedColumn,
    selectedColumn,
    columnReview,
    setColumnReview,
  } = useAppStore();

  const refresh = async () => {
    if (!activeSnapshotId) return;
    setSectionStatus(1, "in_progress");
    const r = await api.inspect(activeSnapshotId);
    setInspectReport(r.report);
    setSectionStatus(1, "complete");
  };

  if (!inspectReport) {
    return (
      <div style={{ padding: "var(--panel-pad-inline)" }}>
        <SectionHeader onRefresh={refresh} />
        <div style={{ marginTop: "var(--sp-4)" }} className="flex items-center gap-4">
          <p style={{ color: "var(--color-text-secondary)" }}>No inspection yet.</p>
          <Button variant="primary" onClick={refresh}>
            Run inspection
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      <div
        style={{
          padding:
            "var(--panel-pad-block) var(--panel-pad-inline) var(--panel-pad-block-tight) var(--panel-pad-inline)",
        }}
      >
        <SectionHeader onRefresh={refresh} />
        <p style={{ color: "var(--color-text-secondary)", marginTop: "var(--sp-4)" }}>
          Get an idea of your dataset and its features.
        </p>
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto">
        <table className="panel-table">
          <thead>
            <tr>
              <th style={{ paddingLeft: "var(--panel-pad-inline)" }}>Feature</th>
              <th style={{ width: 80 }}>Type</th>
              <th style={{ width: 120 }}>Category</th>
              <th style={{ textAlign: "right", paddingRight: "var(--panel-pad-inline)", width: 200 }}>&nbsp;</th>
            </tr>
          </thead>
          <tbody>
            {inspectReport.columns.map((c) => {
              const review = columnReview[c.name] ?? "not_started";
              const isSelected = selectedColumn === c.name;
              return (
                <tr
                  key={c.name}
                  className={isSelected ? "highlighted" : ""}
                  onClick={() => setSelectedColumn(c.name)}
                  style={{ cursor: "pointer" }}
                >
                  <td className="mono" style={{ paddingLeft: "var(--panel-pad-inline)" }}>{c.name}</td>
                  <td className="mono" style={{ color: "var(--color-text-secondary)" }}>
                    {c.dtype}
                  </td>
                  <td>
                    <KindPill kind={c.kind} />
                  </td>
                  <td style={{ textAlign: "right", paddingRight: "var(--panel-pad-inline)" }}>
                    <div
                      className="flex items-center justify-end"
                      style={{ gap: "var(--sp-2)" }}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <SegBtn
                        tone="not_started"
                        on={review === "not_started"}
                        onClick={() => setColumnReview(c.name, "not_started")}
                      >
                        not started
                      </SegBtn>
                      <SegBtn
                        tone="in_progress"
                        on={review === "in_progress"}
                        onClick={() => setColumnReview(c.name, "in_progress")}
                      >
                        in progress
                      </SegBtn>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function SectionHeader({ onRefresh }: { onRefresh?: () => void }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <h2
        style={{
          fontFamily: "var(--font-sans)",
          fontSize: "var(--fs-sm)",
          fontWeight: 500,
          lineHeight: 1.3,
          margin: 0,
          maxWidth: 420,
        }}
      >
        Identify and detect outliers for handling in the next step.
      </h2>
      {onRefresh && (
        <Button variant="ghost" onClick={onRefresh}>
          Changes
        </Button>
      )}
    </div>
  );
}

function KindPill({ kind }: { kind: string }) {
  const tone: "accent" | "warning" | "success" =
    kind === "numerical" ? "accent" : kind === "boolean" ? "success" : "warning";
  return (
    <span className="pill" data-tone={tone}>
      {kind.toUpperCase()}
    </span>
  );
}

/* Figma segmented control: two separate 93x23 pill buttons with a 6px gap */
function SegBtn({
  children,
  tone,
  on,
  onClick,
}: {
  children: React.ReactNode;
  tone: "not_started" | "in_progress";
  on: boolean;
  onClick: () => void;
}) {
  const base: React.CSSProperties = {
    height: 27,
    width: 110,
    padding: "0 var(--sp-3)",
    fontFamily: "var(--font-sans)",
    fontSize: "var(--fs-sm)",
    fontWeight: 400,
    borderRadius: 3,
    border: "1px solid var(--color-border-strong)",
    cursor: "pointer",
    background: "transparent",
    color: "var(--color-text-muted)",
    lineHeight: 1,
  };
  const onStyle: React.CSSProperties = on
    ? tone === "not_started"
      ? { background: "var(--color-surface)", color: "var(--color-text-primary)" }
      : {
          background: "rgba(217, 151, 68, 0.14)",
          color: "var(--color-warning)",
          borderColor: "rgba(217, 151, 68, 0.45)",
        }
    : {};
  return (
    <button type="button" onClick={onClick} style={{ ...base, ...onStyle }}>
      {children}
    </button>
  );
}
