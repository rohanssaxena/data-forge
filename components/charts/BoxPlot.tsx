"use client";

import {
  ComposedChart,
  Scatter,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { useMemo } from "react";

function quantile(sorted: number[], q: number): number {
  const pos = (sorted.length - 1) * q;
  const base = Math.floor(pos);
  const rest = pos - base;
  if (sorted[base + 1] !== undefined) {
    return sorted[base] + rest * (sorted[base + 1] - sorted[base]);
  }
  return sorted[base];
}

export function BoxPlot({
  values,
  outlierIndices,
  height = 220,
}: {
  values: number[];
  outlierIndices?: Set<number>;
  height?: number;
}) {
  const stats = useMemo(() => {
    const numeric = values.filter((v) => typeof v === "number" && !Number.isNaN(v));
    if (numeric.length === 0) return null;
    const sorted = [...numeric].sort((a, b) => a - b);
    const q1 = quantile(sorted, 0.25);
    const median = quantile(sorted, 0.5);
    const q3 = quantile(sorted, 0.75);
    const iqr = q3 - q1;
    const lower = q1 - 1.5 * iqr;
    const upper = q3 + 1.5 * iqr;
    const min = sorted.find((v) => v >= lower) ?? sorted[0];
    const max = [...sorted].reverse().find((v) => v <= upper) ?? sorted[sorted.length - 1];
    return { q1, q3, median, min, max, lower, upper };
  }, [values]);

  const points = useMemo(() => {
    return values.map((v, i) => ({
      x: 0.5 + (Math.random() - 0.5) * 0.3,
      y: v,
      outlier: outlierIndices?.has(i) ?? false,
      index: i,
    }));
  }, [values, outlierIndices]);

  if (!stats) return <div className="sans text-xs p-4">No numeric data</div>;

  return (
    <div style={{ width: "100%", height }}>
      <ResponsiveContainer width="100%" height={height}>
        <ComposedChart margin={{ top: 10, right: 10, bottom: 10, left: 10 }}>
          <CartesianGrid stroke="var(--color-border)" strokeDasharray="3 3" />
          <XAxis
            type="number"
            dataKey="x"
            domain={[0, 1]}
            hide
          />
          <YAxis tick={{ fill: "var(--color-text-secondary)", fontSize: 10 }} />
          <Tooltip
            contentStyle={{
              background: "var(--color-bg)",
              border: "1px solid var(--color-border)",
              fontSize: 11,
            }}
            formatter={(v: any, _name: string, ctx: any) => {
              if (ctx.dataKey === "y") return [v, `row ${ctx.payload.index}`];
              return v;
            }}
          />
          <Scatter
            data={points}
            fill="var(--color-accent)"
            shape={(props: any) => {
              const { cx, cy, payload } = props;
              return (
                <circle
                  cx={cx}
                  cy={cy}
                  r={3}
                  fill={payload.outlier ? "var(--color-warning)" : "var(--color-accent)"}
                  opacity={0.7}
                />
              );
            }}
          />
          {/* Draw the box using a SVG overlay computed via state */}
        </ComposedChart>
      </ResponsiveContainer>
      <div className="mono text-[10px] mt-1" style={{ color: "var(--color-text-secondary)" }}>
        Q1={stats.q1.toFixed(2)} · median={stats.median.toFixed(2)} · Q3={stats.q3.toFixed(2)} · IQR
        fences=[{stats.lower.toFixed(2)}, {stats.upper.toFixed(2)}]
      </div>
    </div>
  );
}
