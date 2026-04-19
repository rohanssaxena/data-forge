"use client";

import { useState } from "react";
import { useAppStore } from "@/store/useAppStore";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/Button";
import { ElbowCurve } from "@/components/charts/ElbowCurve";

export function Section9() {
  const {
    trainSnapshotId,
    testSnapshotId,
    activeSnapshotId,
    setActiveSnapshotId,
    setSplit,
    splitOriginId,
    setSectionStatus,
  } = useAppStore();

  const [mode, setMode] = useState<"variance" | "components">("variance");
  const [variance, setVariance] = useState(0.95);
  const [ncomp, setNcomp] = useState(5);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ explained: number[]; cumulative: number[] } | null>(null);

  const run = async () => {
    const trainId = trainSnapshotId || activeSnapshotId;
    if (!trainId) return;
    setBusy(true);
    try {
      const res = await api.pca({
        train_snapshot_id: trainId,
        test_snapshot_id: testSnapshotId || null,
        variance: mode === "variance" ? variance : null,
        n_components: mode === "components" ? ncomp : null,
      });
      setActiveSnapshotId(res.train.id);
      if (res.test && splitOriginId) {
        setSplit(splitOriginId, res.train.id, res.test.id);
      }
      setResult({ explained: res.explained, cumulative: res.cumulative });
      setSectionStatus(9, "complete");
    } catch (e: any) {
      alert(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <button
          className="sans text-xs px-3 py-1 rounded"
          style={{
            background: mode === "variance" ? "var(--color-accent)" : "var(--color-surface)",
            color: mode === "variance" ? "white" : undefined,
          }}
          onClick={() => setMode("variance")}
        >
          Keep % variance
        </button>
        <button
          className="sans text-xs px-3 py-1 rounded"
          style={{
            background: mode === "components" ? "var(--color-accent)" : "var(--color-surface)",
            color: mode === "components" ? "white" : undefined,
          }}
          onClick={() => setMode("components")}
        >
          Set components
        </button>
      </div>
      {mode === "variance" ? (
        <div>
          <label>Variance (0-1)</label>
          <input
            type="number"
            min={0.1}
            max={1}
            step={0.01}
            value={variance}
            onChange={(e) => setVariance(Number(e.target.value))}
          />
        </div>
      ) : (
        <div>
          <label>Components</label>
          <input
            type="number"
            min={1}
            value={ncomp}
            onChange={(e) => setNcomp(Number(e.target.value))}
          />
        </div>
      )}
      <Button variant="primary" onClick={run} disabled={busy}>
        {busy ? "Running..." : "Run PCA"}
      </Button>

      {result && (
        <>
          <ElbowCurve explained={result.explained} cumulative={result.cumulative} />
          <div>
            <h4 className="sans text-xs uppercase mb-1" style={{ color: "var(--color-text-secondary)" }}>
              Components
            </h4>
            <table className="kv-table">
              <tbody>
                {result.explained.map((v, i) => (
                  <tr key={i}>
                    <td>PC{i + 1}</td>
                    <td>
                      {(v * 100).toFixed(2)}% (cum {(result.cumulative[i] * 100).toFixed(2)}%)
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
