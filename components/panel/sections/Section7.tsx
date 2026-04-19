"use client";

import { useState } from "react";
import { useAppStore } from "@/store/useAppStore";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/Button";
import { CorrelationHeatmap } from "@/components/charts/CorrelationHeatmap";
import { ScatterPlot } from "@/components/charts/ScatterPlot";
import { Modal } from "@/components/ui/Modal";
import { Badge } from "@/components/ui/Badge";

export function Section7() {
  const {
    trainSnapshotId,
    activeSnapshotId,
    setSectionStatus,
    setHighlights,
    highlights,
    setActiveSnapshotId,
  } = useAppStore();

  const srcId = trainSnapshotId || activeSnapshotId;
  const [threshold, setThreshold] = useState(0.85);
  const [result, setResult] = useState<{
    columns: string[];
    matrix: number[][];
    flagged: { a: string; b: string; value: number }[];
  } | null>(null);
  const [pair, setPair] = useState<{ a: string; b: string; value: number } | null>(null);
  const [points, setPoints] = useState<{ x: number; y: number }[] | null>(null);

  const run = async () => {
    if (!srcId) return;
    const res = await api.correlations({ snapshot_id: srcId, threshold });
    setResult(res);
    const cols = new Set<string>();
    res.flagged.forEach((f) => {
      cols.add(f.a);
      cols.add(f.b);
    });
    setHighlights({ ...highlights, featureColumns: [...cols] });
    setSectionStatus(7, "in_progress");
  };

  const openScatter = async (a: string, b: string, v: number) => {
    if (!srcId) return;
    setPair({ a, b, value: v });
    const res = await api.scatter({ snapshot_id: srcId, x: a, y: b });
    setPoints(res.points);
  };

  const dropColumn = async (col: string) => {
    if (!activeSnapshotId) return;
    // Use engineer endpoint? We need a drop endpoint. Simpler: run an expression
    // that deletes via pandas.eval isn't possible. Instead, we call a new
    // "assign-NaN + drop column" via engineer with a rename is not right either.
    // We'll call a tiny missing-fix-then-engineer trick: compute new column
    // without the original. Simplest correct path: add a proxy call to a new
    // FastAPI endpoint. Keep this client-only: prompt and reuse engineer to
    // nullify. Instead we'll call dedicated /engineer/drop below.
    const res = await fetch(`/api/proxy/engineer/drop`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ snapshot_id: activeSnapshotId, column: col }),
    });
    if (!res.ok) {
      alert(await res.text());
      return;
    }
    const json = await res.json();
    setActiveSnapshotId(json.snapshot.id);
    setSectionStatus(7, "complete");
    run();
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <div>
          <label>Threshold |r| ≥</label>
          <input
            type="number"
            min={0}
            max={1}
            step={0.05}
            value={threshold}
            onChange={(e) => setThreshold(Number(e.target.value))}
          />
        </div>
        <Button variant="ghost" onClick={run}>
          Compute
        </Button>
        {!trainSnapshotId && (
          <span className="sans text-[10px]" style={{ color: "var(--color-warning)" }}>
            No train set yet — running on active snapshot.
          </span>
        )}
      </div>

      {result && (
        <>
          <CorrelationHeatmap
            columns={result.columns}
            matrix={result.matrix}
            threshold={threshold}
            onCellClick={openScatter}
          />
          <div>
            <h4 className="sans text-xs uppercase mb-1" style={{ color: "var(--color-text-secondary)" }}>
              Flagged pairs
            </h4>
            <div className="space-y-1">
              {result.flagged.map((f, i) => (
                <div
                  key={i}
                  className="flex items-center justify-between p-2 rounded"
                  style={{ background: "var(--color-bg-secondary)" }}
                >
                  <span className="mono text-xs">
                    {f.a} ↔ {f.b}
                  </span>
                  <Badge tone="warning" mono>
                    {f.value.toFixed(3)}
                  </Badge>
                  <div className="flex gap-1">
                    <Button variant="ghost" onClick={() => openScatter(f.a, f.b, f.value)}>
                      scatter
                    </Button>
                    <Button variant="danger" onClick={() => dropColumn(f.a)}>
                      drop {f.a}
                    </Button>
                    <Button variant="danger" onClick={() => dropColumn(f.b)}>
                      drop {f.b}
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      <Modal open={!!pair && !!points} onClose={() => setPair(null)} title={pair ? `${pair.a} vs ${pair.b}` : ""} width={640}>
        {points && pair && (
          <>
            <p className="sans text-xs mb-2" style={{ color: "var(--color-text-secondary)" }}>
              Pearson r = <span className="mono">{pair.value.toFixed(4)}</span>
            </p>
            <ScatterPlot points={points} xLabel={pair.a} yLabel={pair.b} />
          </>
        )}
      </Modal>
    </div>
  );
}
