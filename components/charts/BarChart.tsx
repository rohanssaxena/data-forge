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

export function BarChart({
  data,
  height = 140,
  xKey = "value",
  yKey = "count",
}: {
  data: { value: string; count: number }[];
  height?: number;
  xKey?: string;
  yKey?: string;
}) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <RBarChart data={data}>
        <CartesianGrid stroke="var(--color-border)" strokeDasharray="3 3" />
        <XAxis
          dataKey={xKey}
          tick={{ fill: "var(--color-text-secondary)", fontSize: 10 }}
          interval={0}
          angle={-30}
          textAnchor="end"
          height={50}
        />
        <YAxis tick={{ fill: "var(--color-text-secondary)", fontSize: 10 }} />
        <Tooltip
          contentStyle={{
            background: "var(--color-bg)",
            border: "1px solid var(--color-border)",
            fontSize: 11,
          }}
        />
        <Bar dataKey={yKey} fill="var(--color-accent)" />
      </RBarChart>
    </ResponsiveContainer>
  );
}
