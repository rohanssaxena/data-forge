"use client";

import {
  BarChart as RBarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

export function DistributionPlot({
  values,
  bins = 20,
  height = 140,
  highlighted,
}: {
  values: number[];
  bins?: number;
  height?: number;
  highlighted?: Set<number>;
}) {
  const numeric = values.filter((v) => typeof v === "number" && !Number.isNaN(v));
  if (numeric.length === 0) {
    return (
      <div
        className="sans text-xs p-4"
        style={{ color: "var(--color-text-secondary)" }}
      >
        No numeric data
      </div>
    );
  }
  const min = Math.min(...numeric);
  const max = Math.max(...numeric);
  const step = (max - min) / bins || 1;
  const counts = Array.from({ length: bins }, (_, i) => ({
    bin: `${(min + i * step).toFixed(2)}`,
    rangeLow: min + i * step,
    rangeHigh: min + (i + 1) * step,
    count: 0,
    outliers: 0,
  }));
  numeric.forEach((v, idx) => {
    let i = Math.floor((v - min) / step);
    if (i >= bins) i = bins - 1;
    counts[i].count += 1;
    if (highlighted?.has(idx)) counts[i].outliers += 1;
  });
  return (
    <ResponsiveContainer width="100%" height={height}>
      <RBarChart data={counts}>
        <CartesianGrid stroke="var(--color-border)" strokeDasharray="3 3" />
        <XAxis
          dataKey="bin"
          tick={{ fill: "var(--color-text-secondary)", fontSize: 10 }}
          interval={Math.ceil(bins / 6)}
        />
        <YAxis tick={{ fill: "var(--color-text-secondary)", fontSize: 10 }} />
        <Tooltip
          contentStyle={{
            background: "var(--color-bg)",
            border: "1px solid var(--color-border)",
            fontSize: 11,
          }}
        />
        <Bar dataKey="count" fill="var(--color-accent)" />
        <Bar dataKey="outliers" fill="var(--color-warning)" />
      </RBarChart>
    </ResponsiveContainer>
  );
}
