"use client";

import { useEffect } from "react";
import { useAppStore } from "@/store/useAppStore";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";

export function Section1() {
  const {
    activeSnapshotId,
    inspectReport,
    setInspectReport,
    setSectionStatus,
    setSelectedColumn,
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
      <div className="space-y-3">
        <p className="sans text-sm" style={{ color: "var(--color-text-secondary)" }}>
          No inspection yet.
        </p>
        <Button variant="primary" onClick={refresh}>
          Run inspection
        </Button>
      </div>
    );
  }

  const [rows, cols] = inspectReport.shape;
  const numerical = inspectReport.columns.filter((c) => c.kind === "numerical").length;
  const categorical = inspectReport.columns.filter((c) => c.kind === "categorical").length;
  const datetime = inspectReport.columns.filter((c) => c.kind === "datetime").length;

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-3 gap-2">
        <Card title="Shape" value={`${rows} × ${cols}`} sub="rows × cols" />
        <Card title="Numeric" value={String(numerical)} sub="columns" />
        <Card title="Categorical" value={String(categorical)} sub={`${datetime} datetime`} />
      </div>
      <div>
        <h4 className="sans text-xs uppercase tracking-wide mb-1" style={{ color: "var(--color-text-secondary)" }}>
          Columns
        </h4>
        <div className="border rounded overflow-hidden" style={{ borderColor: "var(--color-border)" }}>
          <table className="w-full text-xs">
            <thead style={{ background: "var(--color-bg-secondary)" }}>
              <tr>
                <th className="sans text-left px-2 py-1 text-[10px] uppercase" style={{ color: "var(--color-text-secondary)" }}>
                  Name
                </th>
                <th className="sans text-left px-2 py-1 text-[10px] uppercase" style={{ color: "var(--color-text-secondary)" }}>
                  Type
                </th>
                <th className="sans text-left px-2 py-1 text-[10px] uppercase" style={{ color: "var(--color-text-secondary)" }}>
                  Kind
                </th>
                <th className="sans text-left px-2 py-1 text-[10px] uppercase" style={{ color: "var(--color-text-secondary)" }}>
                  Nulls
                </th>
              </tr>
            </thead>
            <tbody>
              {inspectReport.columns.map((c) => (
                <tr
                  key={c.name}
                  style={{ borderTop: "1px solid var(--color-border)", cursor: "pointer" }}
                  onClick={() => setSelectedColumn(c.name)}
                >
                  <td className="mono px-2 py-1">{c.name}</td>
                  <td className="mono px-2 py-1" style={{ color: "var(--color-text-secondary)" }}>
                    {c.dtype}
                  </td>
                  <td className="px-2 py-1">
                    <Badge tone={c.kind === "numerical" ? "accent" : c.kind === "datetime" ? "warning" : "default"}>
                      {c.kind}
                    </Badge>
                    {c.date_format && (
                      <span className="mono text-[10px] ml-1" style={{ color: "var(--color-text-secondary)" }}>
                        {c.date_format}
                      </span>
                    )}
                  </td>
                  <td className="mono px-2 py-1">{c.null_count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <Button variant="ghost" onClick={refresh}>
        Re-run inspection
      </Button>
    </div>
  );
}

function Card({ title, value, sub }: { title: string; value: string; sub: string }) {
  return (
    <div
      className="p-3 rounded"
      style={{ background: "var(--color-bg-secondary)" }}
    >
      <div className="sans text-[10px] uppercase tracking-wide" style={{ color: "var(--color-text-secondary)" }}>
        {title}
      </div>
      <div className="mono text-lg font-semibold">{value}</div>
      <div className="sans text-[10px]" style={{ color: "var(--color-text-secondary)" }}>
        {sub}
      </div>
    </div>
  );
}
