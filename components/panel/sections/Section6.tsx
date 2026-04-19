"use client";

import { useState } from "react";
import { useAppStore } from "@/store/useAppStore";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";

export function Section6() {
  const {
    activeSnapshotId,
    inspectReport,
    setActiveSnapshotId,
    setSectionStatus,
    setSplit,
    snapshots,
    setSnapshots,
    projectId,
    splitOriginId,
    trainSnapshotId,
    testSnapshotId,
  } = useAppStore();

  const [ratio, setRatio] = useState(0.8);
  const [stratify, setStratify] = useState<string>("");
  const [seed, setSeed] = useState(42);
  const [kfold, setKfold] = useState<number | "">("");
  const [busy, setBusy] = useState(false);

  const run = async () => {
    if (!activeSnapshotId) return;
    setBusy(true);
    try {
      const res = await api.split({
        snapshot_id: activeSnapshotId,
        ratio,
        stratify: stratify || null,
        seed,
        kfold: typeof kfold === "number" ? kfold : null,
      });
      setSplit(res.origin.id, res.train.id, res.test.id);
      setActiveSnapshotId(res.train.id);
      if (projectId) {
        const s = await api.listSnapshots(projectId);
        setSnapshots(s.snapshots);
      }
      setSectionStatus(6, "complete");
    } catch (e: any) {
      alert(e.message);
    } finally {
      setBusy(false);
    }
  };

  const swapTo = async (id: string) => {
    if (!projectId) return;
    await api.setActiveSnapshot(projectId, id);
    setActiveSnapshotId(id);
  };

  return (
    <div className="space-y-3">
      <p className="sans text-xs" style={{ color: "var(--color-text-secondary)" }}>
        Split the active snapshot. Origin will be labeled <Badge tone="warning">SPLIT ORIGIN</Badge>.
        Train and test become separate lineages for subsequent sections.
      </p>
      <div className="grid grid-cols-2 gap-2">
        <div>
          <label>Ratio (train %)</label>
          <input
            type="number"
            min={0.1}
            max={0.9}
            step={0.05}
            value={ratio}
            onChange={(e) => setRatio(Number(e.target.value))}
          />
        </div>
        <div>
          <label>Seed</label>
          <input type="number" value={seed} onChange={(e) => setSeed(Number(e.target.value))} />
        </div>
        <div className="col-span-2">
          <label>Stratify on (optional)</label>
          <select value={stratify} onChange={(e) => setStratify(e.target.value)}>
            <option value="">(none)</option>
            {(inspectReport?.columns ?? []).map((c) => (
              <option key={c.name} value={c.name}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
        <div className="col-span-2">
          <label>K-fold (optional)</label>
          <input
            type="number"
            min={0}
            value={kfold}
            onChange={(e) => setKfold(e.target.value ? Number(e.target.value) : "")}
          />
        </div>
      </div>
      <Button variant="primary" onClick={run} disabled={busy}>
        {busy ? "Splitting..." : "Split"}
      </Button>

      {(splitOriginId || trainSnapshotId || testSnapshotId) && (
        <div className="space-y-1">
          <h4 className="sans text-xs uppercase" style={{ color: "var(--color-text-secondary)" }}>
            Current split
          </h4>
          {[
            { id: splitOriginId, label: "ORIGIN" },
            { id: trainSnapshotId, label: "TRAIN" },
            { id: testSnapshotId, label: "TEST" },
          ].map((row) =>
            row.id ? (
              <button
                key={row.label}
                className="flex items-center justify-between w-full p-2 rounded"
                style={{ background: "var(--color-bg-secondary)" }}
                onClick={() => swapTo(row.id!)}
              >
                <span className="sans text-xs">{row.label}</span>
                <span className="mono text-xs">
                  {snapshots.find((s) => s.id === row.id)?.name ?? row.id.slice(0, 6)}
                </span>
              </button>
            ) : null
          )}
        </div>
      )}
    </div>
  );
}
