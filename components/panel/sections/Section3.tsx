"use client";

import { useEffect, useMemo, useState } from "react";
import { useAppStore } from "@/store/useAppStore";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/Button";
import { BoxPlot } from "@/components/charts/BoxPlot";
import { DistributionPlot } from "@/components/charts/DistributionPlot";

export function Section3() {
  const {
    activeSnapshotId,
    inspectReport,
    setActiveSnapshotId,
    setSectionStatus,
    setHighlights,
    highlights,
    viewerRows,
  } = useAppStore();

  const numericCols = useMemo(
    () => (inspectReport?.columns ?? []).filter((c) => c.kind === "numerical"),
    [inspectReport]
  );
  const [column, setColumn] = useState<string>("");
  const [method, setMethod] = useState<"iqr" | "zscore" | "hard">("iqr");
  const [z, setZ] = useState(3);
  const [lower, setLower] = useState<string>("");
  const [upper, setUpper] = useState<string>("");
  const [plotKind, setPlotKind] = useState<"box" | "dist">("box");
  const [outliers, setOutliers] = useState<{ indices: number[]; values: number[]; stats: any } | null>(null);
  const [action, setAction] = useState<"drop" | "cap" | "keep">("drop");

  useEffect(() => {
    if (!column && numericCols.length) setColumn(numericCols[0].name);
  }, [numericCols, column]);

  const columnValues = useMemo(() => {
    if (!column) return [] as number[];
    return viewerRows.map((r) => Number(r[column])).map((v) => (Number.isNaN(v) ? NaN : v));
  }, [column, viewerRows]);

  const detect = async () => {
    if (!activeSnapshotId || !column) return;
    const res = await api.detectOutliers({
      snapshot_id: activeSnapshotId,
      column,
      method,
      z,
      lower: lower === "" ? null : Number(lower),
      upper: upper === "" ? null : Number(upper),
    });
    setOutliers(res);
    const outlierRows = res.indices;
    const outlierCells: Record<number, string[]> = {};
    outlierRows.forEach((i) => (outlierCells[i] = [column]));
    setHighlights({ ...highlights, outlierRows, outlierCells });
    setSectionStatus(3, "in_progress");
  };

  const resolve = async () => {
    if (!activeSnapshotId || !column || !outliers) return;
    const res = await api.resolveOutliers({
      snapshot_id: activeSnapshotId,
      column,
      indices: outliers.indices,
      action,
      lower: lower === "" ? null : Number(lower),
      upper: upper === "" ? null : Number(upper),
    });
    setActiveSnapshotId(res.snapshot.id);
    setHighlights({ ...highlights, outlierRows: [], outlierCells: {} });
    setOutliers(null);
    setSectionStatus(3, "complete");
  };

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2">
        <div>
          <label>Column</label>
          <select className="w-full mt-1" value={column} onChange={(e) => setColumn(e.target.value)}>
            {numericCols.map((c) => (
              <option key={c.name} value={c.name}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label>Method</label>
          <select className="w-full mt-1" value={method} onChange={(e) => setMethod(e.target.value as any)}>
            <option value="iqr">IQR (1.5 × IQR)</option>
            <option value="zscore">Z-score</option>
            <option value="hard">Hard limits</option>
          </select>
        </div>
        {method === "zscore" && (
          <div>
            <label>Std dev threshold (N)</label>
            <input type="number" min={0} step={0.1} value={z} onChange={(e) => setZ(Number(e.target.value))} />
          </div>
        )}
        {method === "hard" && (
          <>
            <div>
              <label>Lower bound</label>
              <input type="number" value={lower} onChange={(e) => setLower(e.target.value)} />
            </div>
            <div>
              <label>Upper bound</label>
              <input type="number" value={upper} onChange={(e) => setUpper(e.target.value)} />
            </div>
          </>
        )}
      </div>

      <div className="flex items-center gap-2">
        <Button variant="ghost" onClick={detect}>
          Detect
        </Button>
        <div
          className="flex rounded overflow-hidden border"
          style={{ borderColor: "var(--color-border)" }}
        >
          <button
            className="px-2 py-1 text-xs sans"
            style={{
              background: plotKind === "box" ? "var(--color-surface)" : undefined,
            }}
            onClick={() => setPlotKind("box")}
          >
            Box
          </button>
          <button
            className="px-2 py-1 text-xs sans"
            style={{
              background: plotKind === "dist" ? "var(--color-surface)" : undefined,
            }}
            onClick={() => setPlotKind("dist")}
          >
            Distribution
          </button>
        </div>
      </div>

      {column && columnValues.length > 0 && (
        <div
          className="rounded p-2"
          style={{ background: "var(--color-bg-secondary)" }}
        >
          {plotKind === "box" ? (
            <BoxPlot
              values={columnValues}
              outlierIndices={new Set(outliers?.indices ?? [])}
            />
          ) : (
            <DistributionPlot
              values={columnValues}
              highlighted={new Set(outliers?.indices ?? [])}
            />
          )}
        </div>
      )}

      {outliers && (
        <div className="space-y-2">
          <div className="sans text-xs">
            Found <span className="mono">{outliers.indices.length}</span> outliers.
            {outliers.stats && (
              <span
                className="mono text-[10px] ml-2"
                style={{ color: "var(--color-text-secondary)" }}
              >
                {JSON.stringify(outliers.stats)}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <label>Resolution</label>
            <select value={action} onChange={(e) => setAction(e.target.value as any)}>
              <option value="drop">drop records</option>
              <option value="cap">cap (Winsorize)</option>
              <option value="keep">keep as-is</option>
            </select>
            {action === "cap" && (
              <>
                <input
                  placeholder="floor"
                  style={{ width: 80 }}
                  value={lower}
                  onChange={(e) => setLower(e.target.value)}
                />
                <input
                  placeholder="ceil"
                  style={{ width: 80 }}
                  value={upper}
                  onChange={(e) => setUpper(e.target.value)}
                />
              </>
            )}
            <Button variant="primary" onClick={resolve}>
              Apply & snapshot
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
