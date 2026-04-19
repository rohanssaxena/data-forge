"use client";

import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export function ElbowCurve({
  explained,
  cumulative,
  height = 240,
}: {
  explained: number[];
  cumulative: number[];
  height?: number;
}) {
  const data = explained.map((v, i) => ({
    component: i + 1,
    explained: Number((v * 100).toFixed(2)),
    cumulative: Number((cumulative[i] * 100).toFixed(2)),
  }));
  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={data}>
        <CartesianGrid stroke="var(--color-border)" strokeDasharray="3 3" />
        <XAxis
          dataKey="component"
          tick={{ fill: "var(--color-text-secondary)", fontSize: 10 }}
          label={{
            value: "Component",
            position: "insideBottom",
            offset: -2,
            fill: "var(--color-text-secondary)",
            fontSize: 10,
          }}
        />
        <YAxis
          tick={{ fill: "var(--color-text-secondary)", fontSize: 10 }}
          label={{
            value: "% variance",
            angle: -90,
            position: "insideLeft",
            fill: "var(--color-text-secondary)",
            fontSize: 10,
          }}
        />
        <Tooltip
          contentStyle={{
            background: "var(--color-bg)",
            border: "1px solid var(--color-border)",
            fontSize: 11,
          }}
        />
        <ReferenceLine y={95} stroke="var(--color-warning)" strokeDasharray="3 3" />
        <Line
          type="monotone"
          dataKey="explained"
          stroke="var(--color-accent)"
          dot={{ r: 3 }}
        />
        <Line
          type="monotone"
          dataKey="cumulative"
          stroke="var(--color-success)"
          dot={{ r: 3 }}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}
