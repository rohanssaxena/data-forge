"use client";

import { useEffect, useMemo, useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { useAppStore } from "@/store/useAppStore";
import { api } from "@/lib/api";

type LogRow = {
  id: string;
  section: number | null;
  operation: string | null;
  parameters: Record<string, unknown> | null;
  columns_affected: string[] | null;
  snapshot_before_id: string | null;
  snapshot_after_id: string | null;
  created_at: string;
};

export function LogViewer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const projectId = useAppStore((s) => s.projectId);
  const [logs, setLogs] = useState<LogRow[]>([]);
  const [sectionFilter, setSectionFilter] = useState<string>("");
  const [colFilter, setColFilter] = useState<string>("");

  useEffect(() => {
    if (!open || !projectId) return;
    api.listLogs(projectId).then((r) => setLogs(r.logs as LogRow[]));
  }, [open, projectId]);

  const filtered = useMemo(() => {
    return logs.filter((l) => {
      if (sectionFilter && String(l.section) !== sectionFilter) return false;
      if (colFilter) {
        const cols = l.columns_affected ?? [];
        if (!cols.some((c) => c.toLowerCase().includes(colFilter.toLowerCase()))) return false;
      }
      return true;
    });
  }, [logs, sectionFilter, colFilter]);

  const exportMd = () => {
    const md = filtered
      .map(
        (l) =>
          `- **S${l.section ?? "?"}** \`${l.operation}\` (${new Date(
            l.created_at
          ).toLocaleString()}) — cols: ${(l.columns_affected ?? []).join(", ") || "—"}\n    params: \`${JSON.stringify(
            l.parameters
          )}\``
      )
      .join("\n");
    const blob = new Blob([md], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "change_log.md";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Modal open={open} onClose={onClose} title="Change Log" width={900}>
      <div className="flex items-center gap-2 mb-3">
        <div>
          <label>Section</label>
          <select value={sectionFilter} onChange={(e) => setSectionFilter(e.target.value)}>
            <option value="">all</option>
            {Array.from({ length: 10 }).map((_, i) => (
              <option key={i} value={String(i + 1)}>
                {i + 1}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label>Column</label>
          <input
            value={colFilter}
            onChange={(e) => setColFilter(e.target.value)}
            placeholder="name contains"
          />
        </div>
        <div className="flex-1" />
        <Button variant="ghost" onClick={exportMd}>
          Export markdown
        </Button>
      </div>
      <div className="max-h-[60vh] overflow-auto">
        <table className="w-full text-xs">
          <thead
            className="sans text-[10px] uppercase"
            style={{ color: "var(--color-text-secondary)" }}
          >
            <tr style={{ borderBottom: "1px solid var(--color-border)" }}>
              <th className="text-left px-2 py-1">Time</th>
              <th className="text-left px-2 py-1">§</th>
              <th className="text-left px-2 py-1">Operation</th>
              <th className="text-left px-2 py-1">Columns</th>
              <th className="text-left px-2 py-1">Parameters</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((l) => (
              <tr key={l.id} style={{ borderBottom: "1px solid var(--color-border)" }}>
                <td className="mono px-2 py-1" style={{ color: "var(--color-text-secondary)" }}>
                  {new Date(l.created_at).toLocaleTimeString()}
                </td>
                <td className="mono px-2 py-1">{l.section ?? "—"}</td>
                <td className="mono px-2 py-1">{l.operation ?? "—"}</td>
                <td className="mono px-2 py-1">{(l.columns_affected ?? []).join(", ")}</td>
                <td
                  className="mono px-2 py-1 max-w-[260px] truncate"
                  style={{ color: "var(--color-text-secondary)" }}
                >
                  {JSON.stringify(l.parameters)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Modal>
  );
}
