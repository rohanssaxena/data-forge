"use client";

import {
  CartesianGrid,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export function ScatterPlot({
  points,
  xLabel,
  yLabel,
  height = 280,
}: {
  points: { x: number; y: number }[];
  xLabel: string;
  yLabel: string;
  height?: number;
}) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <ScatterChart>
        <CartesianGrid stroke="var(--color-border)" strokeDasharray="3 3" />
        <XAxis
          type="number"
          dataKey="x"
          name={xLabel}
          tick={{ fill: "var(--color-text-secondary)", fontSize: 12 }}
          label={{
            value: xLabel,
            position: "insideBottom",
            offset: -5,
            fill: "var(--color-text-secondary)",
            fontSize: 13,
          }}
        />
        <YAxis
          type="number"
          dataKey="y"
          name={yLabel}
          tick={{ fill: "var(--color-text-secondary)", fontSize: 12 }}
          label={{
            value: yLabel,
            angle: -90,
            position: "insideLeft",
            fill: "var(--color-text-secondary)",
            fontSize: 13,
          }}
        />
        <Tooltip
          contentStyle={{
            background: "var(--color-bg)",
            border: "1px solid var(--color-border)",
            fontSize: 13,
          }}
          cursor={{ strokeDasharray: "3 3" }}
        />
        <Scatter data={points} fill="var(--color-accent)" />
      </ScatterChart>
    </ResponsiveContainer>
  );
}
