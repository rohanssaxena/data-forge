"use client";

import { useMemo, useState, useEffect } from "react";
import { useAppStore } from "@/store/useAppStore";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/Button";

type ActionKind = "drop" | "impute_mean" | "impute_median" | "impute_mode" | "fill";

type RuleRow = {
  column: string;
  invalid_values: string;
  treat_nan_as_invalid: boolean;
  treat_empty_as_invalid: boolean;
  action: ActionKind;
  fill_value: string;
};

export function Section2() {
  const {
    activeSnapshotId,
    inspectReport,
    setActiveSnapshotId,
    setSectionStatus,
    setHighlights,
    highlights,
  } = useAppStore();

  const [rules, setRules] = useState<RuleRow[]>([]);
  const [detectResult, setDetectResult] = useState<Record<string, { count: number; indices: number[] }>>({});
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!inspectReport) return;
    setRules(
      inspectReport.columns.map((c) => ({
        column: c.name,
        invalid_values: "",
        treat_nan_as_invalid: true,
        treat_empty_as_invalid: true,
        action: c.kind === "numerical" ? "impute_median" : "impute_mode",
        fill_value: "",
      }))
    );
  }, [inspectReport]);

  const runDetect = async () => {
    if (!activeSnapshotId) return;
    const payload = rules.map(toWirePayload);
    const res = await fetch(`/api/proxy/missing/detect`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ snapshot_id: activeSnapshotId, rules: payload }),
    });
    const json = await res.json();
    setDetectResult(json.by_column ?? {});
    const invalidRows = new Set<number>();
    const invalidCells: Record<number, string[]> = {};
    for (const [col, v] of Object.entries(json.by_column ?? {})) {
      const { indices } = v as { indices: number[] };
      indices.forEach((i) => {
        invalidRows.add(i);
        invalidCells[i] = [...(invalidCells[i] ?? []), col];
      });
    }
    setHighlights({ ...highlights, invalidRows: [...invalidRows], invalidCells });
    setSectionStatus(2, "in_progress");
  };

  const applyRules = async () => {
    if (!activeSnapshotId) return;
    const payload = rules
      .filter((r) => (detectResult[r.column]?.count ?? 0) > 0)
      .map(toWirePayload);
    if (payload.length === 0) {
      alert("No rules with detected invalid values.");
      return;
    }
    setBusy(true);
    try {
      const res = await api.fixMissing({ snapshot_id: activeSnapshotId, rules: payload });
      setActiveSnapshotId(res.snapshot.id);
      setSectionStatus(2, "complete");
      setHighlights({ ...highlights, invalidRows: [], invalidCells: {} });
    } finally {
      setBusy(false);
    }
  };

  const update = (i: number, patch: Partial<RuleRow>) => {
    setRules((prev) => prev.map((r, idx) => (idx === i ? { ...r, ...patch } : r)));
  };

  return (
    <div className="space-y-3">
      <p className="sans text-xs" style={{ color: "var(--color-text-secondary)" }}>
        Configure what counts as invalid per column, then detect and resolve. Invalid cells
        highlight red in the viewer.
      </p>
      <div className="border rounded overflow-hidden" style={{ borderColor: "var(--color-border)" }}>
        <table className="w-full text-xs">
          <thead style={{ background: "var(--color-bg-secondary)" }}>
            <tr>
              <Th>Column</Th>
              <Th>NaN</Th>
              <Th>Empty</Th>
              <Th>Custom invalid (comma)</Th>
              <Th>Action</Th>
              <Th>Fill</Th>
              <Th>Detected</Th>
            </tr>
          </thead>
          <tbody>
            {rules.map((r, i) => (
              <tr key={r.column} style={{ borderTop: "1px solid var(--color-border)" }}>
                <td className="mono px-2 py-1">{r.column}</td>
                <td className="px-2 py-1 text-center">
                  <input
                    type="checkbox"
                    checked={r.treat_nan_as_invalid}
                    onChange={(e) => update(i, { treat_nan_as_invalid: e.target.checked })}
                  />
                </td>
                <td className="px-2 py-1 text-center">
                  <input
                    type="checkbox"
                    checked={r.treat_empty_as_invalid}
                    onChange={(e) => update(i, { treat_empty_as_invalid: e.target.checked })}
                  />
                </td>
                <td className="px-2 py-1">
                  <input
                    value={r.invalid_values}
                    onChange={(e) => update(i, { invalid_values: e.target.value })}
                    style={{ width: 120 }}
                    placeholder="-1, N/A"
                  />
                </td>
                <td className="px-2 py-1">
                  <select value={r.action} onChange={(e) => update(i, { action: e.target.value as ActionKind })}>
                    <option value="drop">drop record</option>
                    <option value="impute_mean">impute mean</option>
                    <option value="impute_median">impute median</option>
                    <option value="impute_mode">impute mode</option>
                    <option value="fill">fill custom</option>
                  </select>
                </td>
                <td className="px-2 py-1">
                  <input
                    value={r.fill_value}
                    onChange={(e) => update(i, { fill_value: e.target.value })}
                    disabled={r.action !== "fill"}
                    style={{ width: 80 }}
                  />
                </td>
                <td className="mono px-2 py-1" style={{ color: "var(--color-danger)" }}>
                  {detectResult[r.column]?.count ?? "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex items-center gap-2">
        <Button variant="ghost" onClick={runDetect}>
          Detect
        </Button>
        <Button variant="primary" onClick={applyRules} disabled={busy}>
          {busy ? "Applying..." : "Apply & snapshot"}
        </Button>
      </div>
    </div>
  );
}

function toWirePayload(r: RuleRow) {
  return {
    column: r.column,
    invalid_values: r.invalid_values
      .split(",")
      .map((x) => x.trim())
      .filter(Boolean),
    treat_nan_as_invalid: r.treat_nan_as_invalid,
    treat_empty_as_invalid: r.treat_empty_as_invalid,
    action: r.action,
    fill_value: r.action === "fill" ? (isNaN(Number(r.fill_value)) ? r.fill_value : Number(r.fill_value)) : null,
  };
}

function Th({ children }: { children: React.ReactNode }) {
  return (
    <th
      className="sans text-left px-2 py-1 text-[10px] uppercase"
      style={{ color: "var(--color-text-secondary)" }}
    >
      {children}
    </th>
  );
}
