"use client";

import { useEffect, useMemo, useState } from "react";
import { Plus } from "lucide-react";
import { useAppStore } from "@/store/useAppStore";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/Button";
import type { OutlierRule } from "@/types";

function uid() {
  return Math.random().toString(36).slice(2, 10);
}

export function Section3() {
  const { inspectReport } = useAppStore();

  const numericCols = useMemo(
    () => (inspectReport?.columns ?? []).filter((c) => c.kind === "numerical"),
    [inspectReport]
  );

  if (!inspectReport) {
    return (
      <div style={{ padding: "var(--panel-pad-inline)" }}>
        <p style={{ color: "var(--color-text-secondary)" }}>
          Run data inspection first.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      <div
        style={{
          padding:
            "var(--panel-pad-block-tight) var(--panel-pad-inline) var(--panel-pad-block-tight) var(--panel-pad-inline)",
        }}
      >
        <div className="flex items-start justify-between gap-4">
          <h2
            style={{
              fontFamily: "var(--font-sans)",
              fontSize: "var(--fs-sm)",
              fontWeight: 500,
              lineHeight: 1.3,
              margin: 0,
              maxWidth: 420,
            }}
          >
            Identify and detect outliers for handling in the next step.
          </h2>
          <div className="flex items-center gap-2">
            <Button variant="ghost">Rules</Button>
            <Button variant="ghost">Changes</Button>
          </div>
        </div>
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto">
        <IQRSection numericCols={numericCols.map((c) => c.name)} />
        <div style={{ height: 1, background: "var(--color-border)", margin: "20px 0" }} />
        <StdDevSection numericCols={numericCols.map((c) => c.name)} />
        <div style={{ height: 1, background: "var(--color-border)", margin: "20px 0" }} />
        <CustomRulesSection numericCols={numericCols.map((c) => c.name)} />
      </div>
    </div>
  );
}

/* ---------------- IQR section ---------------- */

function IQRSection({ numericCols }: { numericCols: string[] }) {
  const { viewerRows } = useAppStore();
  const [selected, setSelected] = useState<Record<string, number | null>>({});

  return (
    <div>
      <p
        style={{
          color: "var(--color-text-secondary)",
          padding: "0 var(--panel-pad-inline) var(--panel-pad-block-tight) var(--panel-pad-inline)",
          maxWidth: 520,
        }}
      >
        Select outlier values outside the interquartile range (IQR, highlighted in red) for
        record removal or value adjustment.
      </p>
      <table className="panel-table">
        <thead>
          <tr>
            <th style={{ paddingLeft: 24, width: 180 }}>Feature</th>
            <th>Distribution</th>
            <th style={{ textAlign: "right", paddingRight: 24, width: 100 }}>Selected</th>
          </tr>
        </thead>
        <tbody>
          {numericCols.length === 0 && (
            <tr>
              <td colSpan={3} className="sans text-sm" style={{ padding: "var(--sp-4)", color: "var(--color-text-secondary)" }}>
                No numeric columns to analyze.
              </td>
            </tr>
          )}
          {numericCols.map((col) => (
            <tr key={col}>
              <td className="mono" style={{ paddingLeft: 24 }}>{col}</td>
              <td>
                <MiniDistribution
                  rows={viewerRows}
                  column={col}
                  onHoveredCountChange={(count) =>
                    setSelected((s) => ({
                      ...s,
                      [col]: count,
                    }))
                  }
                />
              </td>
              <td
                className="mono text-md"
                style={{ textAlign: "right", paddingRight: 24 }}
              >
                {selected[col] != null ? selected[col] : "N/A"}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function MiniDistribution({
  rows,
  column,
  onHoveredCountChange,
}: {
  rows: Record<string, any>[];
  column: string;
  onHoveredCountChange?: (count: number | null) => void;
}) {
  const stats = useMemo(() => computeWhiskerDistribution(rows, column), [rows, column]);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  useEffect(() => {
    if (!onHoveredCountChange) return;
    if (hoveredIdx == null) {
      onHoveredCountChange(null);
      return;
    }
    onHoveredCountChange(stats.counts[hoveredIdx] ?? null);
  }, [hoveredIdx, onHoveredCountChange, stats.counts]);

  if (stats.total === 0) {
    return (
      <div className="dist-bar" style={{ position: "relative" }}>
        <span style={{ flex: 1, background: "var(--color-surface)", borderRadius: 100 }} />
      </div>
    );
  }

  return (
    <div style={{ position: "relative", width: 260, overflow: "visible" }}>
      <div className="dist-bar" style={{ width: 260, height: 12, gap: 4 }}>
        {stats.widths.map((seg, i) => (
          <span
            key={i}
            onMouseEnter={() => setHoveredIdx(i)}
            onMouseLeave={() => setHoveredIdx(null)}
            style={{
              flex: seg,
              background: stats.colors[i],
              borderRadius: 100,
              opacity: hoveredIdx === i ? 1 : 0.25,
              transition: "opacity 100ms ease",
              cursor: "pointer",
            }}
          />
        ))}
      </div>
      {hoveredIdx != null && (
        <div
          style={{
            position: "absolute",
            left: "50%",
            top: -52,
            transform: "translateX(-50%)",
            background: "var(--color-surface)",
            border: "1px solid var(--color-border-strong)",
            borderRadius: 10,
            padding: "6px 8px",
            fontFamily: "var(--font-sans)",
            fontSize: "var(--fs-sm)",
            color: "var(--color-text-primary)",
            minWidth: 150,
            textAlign: "center",
            boxShadow: "0 8px 20px rgba(0,0,0,0.35)",
            zIndex: 2,
            pointerEvents: "none",
          }}
        >
          <div style={{ color: "var(--color-text-secondary)" }}>{stats.labels[hoveredIdx]}</div>
          <div className="mono" style={{ color: "var(--color-text-primary)" }}>
            {stats.counts[hoveredIdx]} • {((stats.counts[hoveredIdx] / stats.total) * 100).toFixed(1)}%
          </div>
          <div className="mono" style={{ color: "var(--color-text-muted)" }}>
            {stats.metrics[hoveredIdx]}
          </div>
        </div>
      )}
      <span
        aria-hidden
        style={{
          position: "absolute",
          left: "50%",
          top: 6,
          transform: "translate(-50%, -50%)",
          width: 7,
          height: 7,
          borderRadius: "50%",
          background: "#75FF61",
          boxShadow: "0 0 8px rgba(117,255,97,0.55)",
          pointerEvents: "none",
        }}
      />
    </div>
  );
}

function computeWhiskerDistribution(rows: Record<string, any>[], column: string) {
  const nums = rows
    .map((r) => Number(r[column]))
    .filter((n) => Number.isFinite(n))
    .sort((a, b) => a - b);
  if (nums.length === 0) {
    return {
      total: 0,
      widths: [1],
      counts: [0],
      colors: ["var(--color-surface)"],
      labels: ["No data"],
      metrics: ["—"],
    };
  }

  const q = (p: number) => {
    const idx = (nums.length - 1) * p;
    const lo = Math.floor(idx);
    const hi = Math.ceil(idx);
    if (lo === hi) return nums[lo];
    const t = idx - lo;
    return nums[lo] + (nums[hi] - nums[lo]) * t;
  };

  const q1 = q(0.25);
  const med = q(0.5);
  const q3 = q(0.75);
  const iqr = q3 - q1;
  const lowerWhisker = q1 - 1.5 * iqr;
  const upperWhisker = q3 + 1.5 * iqr;

  let c0 = 0;
  let c1 = 0;
  let c2 = 0;
  let c3 = 0;
  for (const v of nums) {
    if (v < lowerWhisker) c0 += 1;
    else if (v < med) c1 += 1;
    else if (v <= upperWhisker) c2 += 1;
    else c3 += 1;
  }
  const total = nums.length;
  const counts = [c0, c1, c2, c3];
  const widths = counts.map((c) => Math.max(0.08, c / total));
  return {
    total,
    widths,
    counts,
    colors: ["#ef4444", "#a855f7", "#06b6d4", "#ef4444"],
    labels: ["< Lower whisker", "Lower whisker → median", "Median → upper whisker", "> Upper whisker"],
    metrics: [
      `< ${lowerWhisker.toFixed(2)}`,
      `${lowerWhisker.toFixed(2)} to ${med.toFixed(2)}`,
      `${med.toFixed(2)} to ${upperWhisker.toFixed(2)}`,
      `> ${upperWhisker.toFixed(2)}`,
    ],
  };
}

/* ---------------- StdDev section ---------------- */

function StdDevSection({ numericCols }: { numericCols: string[] }) {
  const { viewerRows, activeSnapshotId, highlights, setHighlights } = useAppStore();
  const [column, setColumn] = useState<string>("");

  useEffect(() => {
    if (!column && numericCols.length > 0) setColumn(numericCols[0]);
  }, [column, numericCols]);

  const stats = useMemo(() => computeStdBuckets(viewerRows, column), [viewerRows, column]);

  const detect = async () => {
    if (!activeSnapshotId || !column) return;
    const res = await api.detectOutliers({
      snapshot_id: activeSnapshotId,
      column,
      method: "zscore",
      z: 3,
    });
    const outlierRows = new Set<number>(highlights.outlierRows ?? []);
    res.indices.forEach((i) => outlierRows.add(i));
    setHighlights({ ...highlights, outlierRows: [...outlierRows] });
  };

  return (
    <div>
      <div
        className="flex items-start justify-between gap-4"
        style={{
          padding: "0 var(--panel-pad-inline) var(--panel-pad-block-tight) var(--panel-pad-inline)",
        }}
      >
        <p style={{ color: "var(--color-text-secondary)", maxWidth: 420 }}>
          Select outlier values outside the standard deviation limit from the mean.
        </p>
        <div className="flex items-center gap-2 shrink-0">
          <select
            value={column}
            onChange={(e) => setColumn(e.target.value)}
            style={{ padding: "4px 8px", fontSize: "var(--fs-sm)" }}
          >
            {numericCols.map((c) => (
              <option key={c} value={c}>
                {c.toUpperCase()}
              </option>
            ))}
          </select>
          <Button variant="ghost" onClick={detect}>
            Detect (z=3)
          </Button>
        </div>
      </div>

      <div style={{ padding: "0 var(--panel-pad-inline)" }}>
        <BellCurve buckets={stats.buckets} mean={stats.mean} std={stats.std} median={stats.median} />
      </div>
    </div>
  );
}

function computeStdBuckets(rows: Record<string, any>[], column: string) {
  if (!column) return { buckets: [0, 0, 0, 0, 0, 0], mean: 0, std: 0, median: 0 };
  const nums = rows.map((r) => Number(r[column])).filter((n) => Number.isFinite(n));
  if (nums.length === 0) return { buckets: [0, 0, 0, 0, 0, 0], mean: 0, std: 0, median: 0 };
  const n = nums.length;
  const mean = nums.reduce((a, b) => a + b, 0) / n;
  const variance = nums.reduce((s, x) => s + (x - mean) ** 2, 0) / n;
  const std = Math.sqrt(variance) || 1;
  const sorted = [...nums].sort((a, b) => a - b);
  const median = sorted[Math.floor(n / 2)];
  const buckets = [0, 0, 0, 0, 0, 0];
  for (const v of nums) {
    const z = (v - mean) / std;
    if (z < -2) buckets[0]++;
    else if (z < -1) buckets[1]++;
    else if (z < 0) buckets[2]++;
    else if (z < 1) buckets[3]++;
    else if (z < 2) buckets[4]++;
    else buckets[5]++;
  }
  return { buckets, mean, std, median };
}

function BellCurve({
  buckets,
  mean,
  std,
  median,
}: {
  buckets: number[];
  mean: number;
  std: number;
  median: number;
}) {
  const total = buckets.reduce((a, b) => a + b, 0) || 1;
  const w = 560;
  const h = 160;
  const labels = ["-3σ", "-2σ", "-σ", "MEDIAN", "σ", "2σ", "3σ"];
  const vals = [
    mean - 3 * std,
    mean - 2 * std,
    mean - std,
    median,
    mean + std,
    mean + 2 * std,
    mean + 3 * std,
  ];
  const colors = ["#ef4444", "#a855f7", "#5b2a8a", "#1f4044", "#06b6d4", "#a855f7", "#ef4444"];

  // Generate a simple bell curve path
  const pts: string[] = [];
  for (let i = 0; i <= 100; i++) {
    const x = (i / 100) * w;
    const z = (i / 100) * 6 - 3; // -3σ to +3σ
    const y = h - Math.exp(-0.5 * z * z) * (h - 8) - 4;
    pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
  }
  const path = `M0,${h} L${pts.join(" L")} L${w},${h} Z`;

  return (
    <div>
      <div style={{ position: "relative", width: w, maxWidth: "100%" }}>
        <svg viewBox={`0 0 ${w} ${h}`} width="100%" height={h} style={{ display: "block" }}>
          <defs>
            <linearGradient id="bellGrad" x1="0" x2="1" y1="0" y2="0">
              <stop offset="0%" stopColor="#ef4444" />
              <stop offset="17%" stopColor="#a855f7" />
              <stop offset="33%" stopColor="#5b2a8a" />
              <stop offset="50%" stopColor="#1f4044" />
              <stop offset="67%" stopColor="#06b6d4" />
              <stop offset="83%" stopColor="#a855f7" />
              <stop offset="100%" stopColor="#ef4444" />
            </linearGradient>
          </defs>
          <path d={path} fill="url(#bellGrad)" opacity={0.75} />
          {[1, 2, 3, 4, 5].map((i) => (
            <line
              key={i}
              x1={(i / 6) * w}
              x2={(i / 6) * w}
              y1={0}
              y2={h}
              stroke="rgba(255,255,255,0.08)"
              strokeWidth={1}
            />
          ))}
        </svg>
        <div
          style={{
            position: "absolute",
            top: 8,
            left: 0,
            width: "100%",
            display: "grid",
            gridTemplateColumns: `repeat(6, 1fr)`,
            color: "#fff",
          }}
        >
          {buckets.map((c, i) => (
            <div key={i} style={{ textAlign: "center", fontFamily: "var(--font-geist-mono)" }}>
              <div className="text-xs" style={{ color: colors[i] }}>
                {c}rec
              </div>
              <div className="text-sm font-semibold" style={{ color: colors[i] }}>
                {((c / total) * 100).toFixed(1)}%
              </div>
            </div>
          ))}
        </div>
      </div>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(7, 1fr)",
          fontFamily: "var(--font-geist-mono)",
          fontSize: "var(--fs-xs)",
          color: "var(--color-text-secondary)",
          paddingTop: 6,
          width: w,
          maxWidth: "100%",
        }}
      >
        {labels.map((l, i) => (
          <div key={l} style={{ textAlign: "center" }}>
            <div style={{ color: i === 3 ? "var(--color-success)" : "var(--color-text-secondary)" }}>
              {l}
            </div>
            <div>{Number.isFinite(vals[i]) ? vals[i].toFixed(2) : "—"}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ---------------- Custom rules section ---------------- */

function CustomRulesSection({ numericCols }: { numericCols: string[] }) {
  const {
    activeSnapshotId,
    setActiveSnapshotId,
    outlierRules,
    upsertOutlierRule,
    removeOutlierRule,
    setSectionStatus,
  } = useAppStore();

  const addRule = () => {
    upsertOutlierRule({
      id: uid(),
      column: numericCols[0] ?? "",
      min: "",
      max: "",
      action: "drop",
      checked: true,
    });
  };

  const applyRule = async (r: OutlierRule) => {
    if (!activeSnapshotId || !r.column) return;
    const res = await api.detectOutliers({
      snapshot_id: activeSnapshotId,
      column: r.column,
      method: "hard",
      lower: r.min === "" ? null : Number(r.min),
      upper: r.max === "" ? null : Number(r.max),
    });
    if (res.indices.length === 0) {
      alert("No outliers matched.");
      return;
    }
    const resolved = await api.resolveOutliers({
      snapshot_id: activeSnapshotId,
      column: r.column,
      indices: res.indices,
      action: r.action,
      lower: r.min === "" ? null : Number(r.min),
      upper: r.max === "" ? null : Number(r.max),
    });
    setActiveSnapshotId(resolved.snapshot.id);
    setSectionStatus(3, "complete");
  };

  return (
    <div>
      <div
        className="flex items-start justify-between gap-4"
        style={{
          padding: "0 var(--panel-pad-inline) var(--panel-pad-block-tight) var(--panel-pad-inline)",
        }}
      >
        <p style={{ color: "var(--color-text-secondary)", maxWidth: 420 }}>
          Select outlier values outside the limit from the mean for record removal or value
          adjustment.
        </p>
        <Button variant="ghost" onClick={addRule}>
          <Plus size={12} /> New rule
        </Button>
      </div>

      <table className="panel-table">
        <thead>
          <tr>
            <th style={{ paddingLeft: 24, width: 40 }}></th>
            <th style={{ width: 160 }}>Feature</th>
            <th>Range</th>
            <th style={{ textAlign: "right", paddingRight: 24, width: 160 }}>Action</th>
          </tr>
        </thead>
        <tbody>
          {outlierRules.length === 0 && (
            <tr>
              <td colSpan={4} style={{ padding: "var(--sp-4)", color: "var(--color-text-secondary)" }} className="sans text-sm">
                No custom rules yet.
              </td>
            </tr>
          )}
          {outlierRules.map((r) => (
            <tr key={r.id}>
              <td style={{ paddingLeft: 24 }}>
                <input
                  type="checkbox"
                  checked={r.checked}
                  onChange={(e) => upsertOutlierRule({ ...r, checked: e.target.checked })}
                />
              </td>
              <td>
                <select
                  value={r.column}
                  onChange={(e) => upsertOutlierRule({ ...r, column: e.target.value })}
                  style={{ padding: "2px 6px", fontSize: "var(--fs-sm)" }}
                >
                  {numericCols.map((c) => (
                    <option key={c} value={c}>
                      {c.toUpperCase()}
                    </option>
                  ))}
                </select>
              </td>
              <td>
                <div className="flex items-center gap-2">
                  <span className="sans text-sm" style={{ color: "var(--color-text-secondary)" }}>
                    min =
                  </span>
                  <input
                    value={r.min}
                    onChange={(e) =>
                      upsertOutlierRule({ ...r, min: e.target.value === "" ? "" : Number(e.target.value) })
                    }
                    placeholder="—"
                    style={{ width: 70, padding: "2px 6px", fontSize: "var(--fs-sm)" }}
                  />
                  <span className="sans text-sm" style={{ color: "var(--color-text-secondary)" }}>
                    max =
                  </span>
                  <input
                    value={r.max}
                    onChange={(e) =>
                      upsertOutlierRule({ ...r, max: e.target.value === "" ? "" : Number(e.target.value) })
                    }
                    placeholder="—"
                    style={{ width: 70, padding: "2px 6px", fontSize: "var(--fs-sm)" }}
                  />
                </div>
              </td>
              <td style={{ textAlign: "right", paddingRight: 24 }}>
                <div className="flex items-center justify-end gap-2">
                  <select
                    value={r.action}
                    onChange={(e) =>
                      upsertOutlierRule({ ...r, action: e.target.value as OutlierRule["action"] })
                    }
                    style={{ padding: "2px 6px", fontSize: "var(--fs-sm)" }}
                  >
                    <option value="drop">drop</option>
                    <option value="cap">cap</option>
                    <option value="keep">keep</option>
                  </select>
                  <Button variant="ghost" onClick={() => applyRule(r)}>
                    Apply
                  </Button>
                  <button
                    type="button"
                    onClick={() => removeOutlierRule(r.id)}
                    className="mono text-sm hover:underline"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    remove
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
