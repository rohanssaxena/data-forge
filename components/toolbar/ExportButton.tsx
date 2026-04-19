"use client";

import { Download } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { Tooltip } from "@/components/ui/Tooltip";
import { useAppStore } from "@/store/useAppStore";

export function ExportButton() {
  const [open, setOpen] = useState(false);
  const { activeSnapshotId, trainSnapshotId, testSnapshotId, snapshots } = useAppStore();

  const trigger = async (ids: string[], format: "csv" | "xlsx" | "zip") => {
    if (ids.length === 0) {
      alert("No snapshot selected");
      return;
    }
    const res = await fetch("/api/export", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ snapshot_ids: ids, format }),
    });
    if (!res.ok) {
      alert(await res.text());
      return;
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    const cd = res.headers.get("content-disposition") || "";
    const match = /filename=([^;]+)/i.exec(cd);
    a.download = match ? match[1].replace(/"/g, "") : `export.${format}`;
    a.click();
    URL.revokeObjectURL(url);
    setOpen(false);
  };

  return (
    <>
      <Tooltip label="Export">
        <Button variant="icon" onClick={() => setOpen(true)}>
          <Download size={16} />
        </Button>
      </Tooltip>
      <Modal open={open} onClose={() => setOpen(false)} title="Export dataset">
        <div className="space-y-3">
          <Row
            label="Active (full cleaned) — CSV"
            onClick={() => activeSnapshotId && trigger([activeSnapshotId], "csv")}
            disabled={!activeSnapshotId}
          />
          <Row
            label="Active — XLSX"
            onClick={() => activeSnapshotId && trigger([activeSnapshotId], "xlsx")}
            disabled={!activeSnapshotId}
          />
          <Row
            label="Training set — CSV"
            onClick={() => trainSnapshotId && trigger([trainSnapshotId], "csv")}
            disabled={!trainSnapshotId}
          />
          <Row
            label="Training set — XLSX"
            onClick={() => trainSnapshotId && trigger([trainSnapshotId], "xlsx")}
            disabled={!trainSnapshotId}
          />
          <Row
            label="Test set — CSV"
            onClick={() => testSnapshotId && trigger([testSnapshotId], "csv")}
            disabled={!testSnapshotId}
          />
          <Row
            label="Test set — XLSX"
            onClick={() => testSnapshotId && trigger([testSnapshotId], "xlsx")}
            disabled={!testSnapshotId}
          />
          <Row
            label="All (active + train + test) — ZIP"
            onClick={() =>
              trigger(
                [activeSnapshotId, trainSnapshotId, testSnapshotId].filter(
                  Boolean
                ) as string[],
                "zip"
              )
            }
            disabled={!activeSnapshotId && !trainSnapshotId && !testSnapshotId}
          />
        </div>
      </Modal>
    </>
  );
}

function Row({
  label,
  onClick,
  disabled,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      className="w-full text-left p-3 rounded sans text-sm transition-colors"
      style={{
        background: "var(--color-bg-secondary)",
        opacity: disabled ? 0.4 : 1,
        cursor: disabled ? "not-allowed" : "pointer",
      }}
      onClick={onClick}
      disabled={disabled}
    >
      {label}
    </button>
  );
}
