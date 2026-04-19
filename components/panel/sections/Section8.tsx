"use client";

import { useMemo, useState } from "react";
import { useAppStore } from "@/store/useAppStore";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/Button";

export function Section8() {
  const {
    trainSnapshotId,
    testSnapshotId,
    activeSnapshotId,
    inspectReport,
    setActiveSnapshotId,
    setSplit,
    splitOriginId,
    setSectionStatus,
  } = useAppStore();

  const numericCols = useMemo(
    () => (inspectReport?.columns ?? []).filter((c) => c.kind === "numerical").map((c) => c.name),
    [inspectReport]
  );
  const [method, setMethod] = useState<"standard" | "minmax" | "robust">("standard");
  const [cols, setCols] = useState<string[]>(numericCols);
  const [busy, setBusy] = useState(false);

  const apply = async () => {
    const trainId = trainSnapshotId || activeSnapshotId;
    if (!trainId) return;
    setBusy(true);
    try {
      const res = await api.scale({
        train_snapshot_id: trainId,
        test_snapshot_id: testSnapshotId || null,
        method,
        columns: cols.length ? cols : numericCols,
      });
      setActiveSnapshotId(res.train.id);
      if (res.test && splitOriginId) {
        setSplit(splitOriginId, res.train.id, res.test.id);
      }
      setSectionStatus(8, "complete");
    } catch (e: any) {
      alert(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-3">
      <p className="sans text-xs" style={{ color: "var(--color-text-secondary)" }}>
        Fit on training data only, transform both train and test.
      </p>
      <div>
        <label>Method</label>
        <div className="flex gap-2 mt-1">
          {(["standard", "minmax", "robust"] as const).map((m) => (
            <button
              key={m}
              className="sans text-xs px-3 py-1 rounded"
              style={{
                background: method === m ? "var(--color-accent)" : "var(--color-surface)",
                color: method === m ? "white" : "var(--color-text-primary)",
              }}
              onClick={() => setMethod(m)}
            >
              {m === "standard" ? "Standard (z-score)" : m === "minmax" ? "Min-Max" : "Robust"}
            </button>
          ))}
        </div>
      </div>
      <div>
        <label>Columns</label>
        <div className="flex flex-wrap gap-1 mt-1">
          {numericCols.map((c) => {
            const active = cols.includes(c);
            return (
              <button
                key={c}
                className="mono text-[11px] px-2 py-0.5 rounded"
                style={{
                  background: active ? "var(--color-accent)" : "var(--color-surface)",
                  color: active ? "white" : "var(--color-text-primary)",
                }}
                onClick={() =>
                  setCols((prev) =>
                    prev.includes(c) ? prev.filter((x) => x !== c) : [...prev, c]
                  )
                }
              >
                {c}
              </button>
            );
          })}
        </div>
        <div className="flex gap-2 mt-1">
          <button className="sans text-[10px]" onClick={() => setCols(numericCols)}>
            all
          </button>
          <button className="sans text-[10px]" onClick={() => setCols([])}>
            none
          </button>
        </div>
      </div>
      <Button variant="primary" onClick={apply} disabled={busy}>
        {busy ? "Scaling..." : "Fit on train, transform both"}
      </Button>
    </div>
  );
}
