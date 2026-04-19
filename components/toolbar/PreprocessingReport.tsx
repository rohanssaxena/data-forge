"use client";

import { useEffect, useMemo, useState } from "react";
import jsPDF from "jspdf";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { useAppStore } from "@/store/useAppStore";
import { api } from "@/lib/api";

type LogRow = {
  id: string;
  section: number | null;
  operation: string | null;
  parameters: Record<string, any> | null;
  columns_affected: string[] | null;
  snapshot_before_id: string | null;
  snapshot_after_id: string | null;
  created_at: string;
};

export function PreprocessingReport({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const projectId = useAppStore((s) => s.projectId);
  const projectName = useAppStore((s) => s.projectName);
  const snapshots = useAppStore((s) => s.snapshots);
  const [logs, setLogs] = useState<LogRow[]>([]);

  useEffect(() => {
    if (!open || !projectId) return;
    api.listLogs(projectId).then((r) => setLogs(r.logs as LogRow[]));
  }, [open, projectId]);

  const ordered = useMemo(() => [...logs].reverse(), [logs]);

  const snapNameById = (id: string | null) => {
    if (!id) return "—";
    return snapshots.find((s) => s.id === id)?.name ?? id.slice(0, 6);
  };

  const describe = (l: LogRow): string => {
    const a = snapNameById(l.snapshot_before_id);
    const b = snapNameById(l.snapshot_after_id);
    const p = l.parameters ?? {};
    const cols = (l.columns_affected ?? []).join(", ");
    switch (l.operation) {
      case "fix_missing":
        return `${a} → ${b}: Fixed missing/invalid values across ${cols}`;
      case "outliers_drop":
        return `${a} → ${b}: Dropped outliers in ${cols} (${p.indices_count ?? 0} records)`;
      case "outliers_cap":
        return `${a} → ${b}: Capped outliers in ${cols}`;
      case "engineer_expression":
        return `${a} → ${b}: Created ${p.new_column} = ${p.expression}`;
      case "bin":
        return `${a} → ${b}: Binned ${p.source_column} into ${p.new_column} with edges ${JSON.stringify(
          p.edges
        )}`;
      case "date_extract":
        return `${a} → ${b}: Extracted ${(p.parts ?? []).join(", ")} from ${p.column}`;
      case "encode_onehot":
        return `${a} → ${b}: One-hot encoded ${p.column}`;
      case "encode_label":
        return `${a} → ${b}: Label-encoded ${p.column}`;
      case "encode_target":
        return `${a} → ${b}: Target-encoded ${p.column} on ${p.target_column}`;
      case "train_test_split":
        return `${a} → ${b}: Split ${p.ratio} stratified on ${p.stratify ?? "none"} seed ${p.seed}`;
      case "scale_standard":
      case "scale_minmax":
      case "scale_robust":
        return `${a} → ${b}: Scaled (${l.operation}) on columns ${cols}`;
      case "pca":
        return `${a} → ${b}: PCA kept ${p.variance ? `${(p.variance * 100).toFixed(0)}% variance` : `${p.n_components} components`}`;
      case "inspect":
        return `${a}: Inspected dataset`;
      default:
        return `${a} → ${b}: ${l.operation}`;
    }
  };

  const exportMarkdown = () => {
    const lines = [
      `# ${projectName ?? "Project"} — Preprocessing Report`,
      "",
      ...ordered.map((l) => `- ${describe(l)}`),
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "preprocessing_report.md";
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportPdf = () => {
    const doc = new jsPDF();
    doc.setFontSize(14);
    doc.text(`${projectName ?? "Project"} — Preprocessing Report`, 14, 16);
    doc.setFontSize(10);
    let y = 28;
    ordered.forEach((l) => {
      const lines = doc.splitTextToSize(`• ${describe(l)}`, 180);
      if (y + lines.length * 5 > 285) {
        doc.addPage();
        y = 16;
      }
      doc.text(lines, 14, y);
      y += lines.length * 5 + 2;
    });
    doc.save("preprocessing_report.pdf");
  };

  return (
    <Modal open={open} onClose={onClose} title="Preprocessing Report" width={760}>
      <div className="flex items-center gap-2 mb-3">
        <Button variant="ghost" onClick={exportMarkdown}>
          Export Markdown
        </Button>
        <Button variant="ghost" onClick={exportPdf}>
          Export PDF
        </Button>
      </div>
      <div className="space-y-1 max-h-[60vh] overflow-auto mono text-xs">
        {ordered.length === 0 && (
          <p className="sans" style={{ color: "var(--color-text-secondary)" }}>
            No operations yet.
          </p>
        )}
        {ordered.map((l) => (
          <div key={l.id}>{describe(l)}</div>
        ))}
      </div>
    </Modal>
  );
}
