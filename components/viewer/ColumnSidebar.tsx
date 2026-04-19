"use client";

import { useMemo } from "react";
import { X } from "lucide-react";
import { useAppStore } from "@/store/useAppStore";
import { DistributionPlot } from "@/components/charts/DistributionPlot";
import { BarChart } from "@/components/charts/BarChart";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";

export function ColumnSidebar() {
  const { selectedColumn, setSelectedColumn, viewerRows, inspectReport } = useAppStore();

  const info = useMemo(() => {
    if (!selectedColumn || !inspectReport) return null;
    return inspectReport.columns.find((c) => c.name === selectedColumn) ?? null;
  }, [selectedColumn, inspectReport]);

  const values = useMemo(() => {
    if (!selectedColumn) return [] as any[];
    return viewerRows.map((r) => r[selectedColumn]);
  }, [selectedColumn, viewerRows]);

  const numericValues = useMemo(
    () =>
      values
        .map((v) => (typeof v === "number" ? v : Number(v)))
        .filter((v) => !Number.isNaN(v)),
    [values]
  );

  if (!selectedColumn) return null;

  return (
    <div className="p-3 space-y-3">
      <div className="flex items-start justify-between">
        <div>
          <h3 className="sans font-semibold text-sm">Column</h3>
          <p className="mono text-xs" style={{ color: "var(--color-text-secondary)" }}>
            {selectedColumn}
          </p>
        </div>
        <Button variant="icon" onClick={() => setSelectedColumn(null)}>
          <X size={14} />
        </Button>
      </div>

      {info && (
        <>
          <div className="flex items-center gap-1 flex-wrap">
            <Badge mono>{info.dtype}</Badge>
            <Badge tone="accent" mono>
              {info.kind}
            </Badge>
          </div>
          <table className="kv-table">
            <tbody>
              <tr>
                <td>null count</td>
                <td>{info.null_count}</td>
              </tr>
              <tr>
                <td>unique</td>
                <td>{info.unique_count}</td>
              </tr>
              {info.kind === "numerical" && (
                <>
                  <tr>
                    <td>min</td>
                    <td>{info.min?.toString() ?? "—"}</td>
                  </tr>
                  <tr>
                    <td>max</td>
                    <td>{info.max?.toString() ?? "—"}</td>
                  </tr>
                  <tr>
                    <td>mean</td>
                    <td>{info.mean?.toFixed(4) ?? "—"}</td>
                  </tr>
                  <tr>
                    <td>median</td>
                    <td>{info.median?.toFixed(4) ?? "—"}</td>
                  </tr>
                  <tr>
                    <td>std</td>
                    <td>{info.std?.toFixed(4) ?? "—"}</td>
                  </tr>
                </>
              )}
              {info.kind === "datetime" && info.date_format && (
                <tr>
                  <td>format</td>
                  <td>{info.date_format}</td>
                </tr>
              )}
            </tbody>
          </table>

          <div>
            <h4 className="sans text-xs uppercase tracking-wide mt-2 mb-1" style={{ color: "var(--color-text-secondary)" }}>
              Distribution
            </h4>
            {info.kind === "numerical" ? (
              <DistributionPlot values={numericValues} />
            ) : info.top_categories ? (
              <BarChart data={info.top_categories.map((t) => ({ value: t.value, count: t.count }))} />
            ) : (
              <p className="sans text-xs" style={{ color: "var(--color-text-secondary)" }}>
                No plot available.
              </p>
            )}
          </div>

          {info.top_categories && info.kind !== "numerical" && (
            <div>
              <h4 className="sans text-xs uppercase tracking-wide" style={{ color: "var(--color-text-secondary)" }}>
                Top categories
              </h4>
              <table className="kv-table mt-1">
                <tbody>
                  {info.top_categories.map((t) => (
                    <tr key={t.value}>
                      <td>{t.value}</td>
                      <td>{t.count}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  );
}
