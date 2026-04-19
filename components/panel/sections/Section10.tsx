"use client";

import { useAppStore } from "@/store/useAppStore";
import { Button } from "@/components/ui/Button";

export function Section10() {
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
  };

  const activeName = snapshots.find((s) => s.id === activeSnapshotId)?.name ?? "—";
  const trainName = snapshots.find((s) => s.id === trainSnapshotId)?.name ?? "—";
  const testName = snapshots.find((s) => s.id === testSnapshotId)?.name ?? "—";

  return (
    <div className="space-y-3">
      <Group
        title="Full cleaned dataset"
        sub={`Active snapshot: ${activeName}`}
        onCsv={() => activeSnapshotId && trigger([activeSnapshotId], "csv")}
        onXlsx={() => activeSnapshotId && trigger([activeSnapshotId], "xlsx")}
        disabled={!activeSnapshotId}
      />
      <Group
        title="Training set"
        sub={`Train snapshot: ${trainName}`}
        onCsv={() => trainSnapshotId && trigger([trainSnapshotId], "csv")}
        onXlsx={() => trainSnapshotId && trigger([trainSnapshotId], "xlsx")}
        disabled={!trainSnapshotId}
      />
      <Group
        title="Test set"
        sub={`Test snapshot: ${testName}`}
        onCsv={() => testSnapshotId && trigger([testSnapshotId], "csv")}
        onXlsx={() => testSnapshotId && trigger([testSnapshotId], "xlsx")}
        disabled={!testSnapshotId}
      />
      <div
        className="rounded p-3"
        style={{ background: "var(--color-bg-secondary)" }}
      >
        <div className="sans font-semibold text-sm mb-1">All as zip</div>
        <Button
          variant="primary"
          onClick={() =>
            trigger(
              [activeSnapshotId, trainSnapshotId, testSnapshotId].filter(Boolean) as string[],
              "zip"
            )
          }
          disabled={!activeSnapshotId && !trainSnapshotId && !testSnapshotId}
        >
          Download zip (CSV + XLSX for each)
        </Button>
      </div>
    </div>
  );
}

function Group({
  title,
  sub,
  onCsv,
  onXlsx,
  disabled,
}: {
  title: string;
  sub: string;
  onCsv: () => void;
  onXlsx: () => void;
  disabled?: boolean;
}) {
  return (
    <div className="rounded p-3" style={{ background: "var(--color-bg-secondary)" }}>
      <div className="sans font-semibold text-sm">{title}</div>
      <div className="mono text-[10px]" style={{ color: "var(--color-text-secondary)" }}>
        {sub}
      </div>
      <div className="flex gap-2 mt-2">
        <Button variant="ghost" onClick={onCsv} disabled={disabled}>
          CSV
        </Button>
        <Button variant="ghost" onClick={onXlsx} disabled={disabled}>
          XLSX
        </Button>
      </div>
    </div>
  );
}
