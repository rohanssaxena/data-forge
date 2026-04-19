"use client";

import { useMemo, useState } from "react";
import { useAppStore } from "@/store/useAppStore";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";

const CALC_BUTTONS: { label: string; insert: string }[] = [
  { label: "+", insert: " + " },
  { label: "−", insert: " - " },
  { label: "×", insert: " * " },
  { label: "÷", insert: " / " },
  { label: "mod", insert: " % " },
  { label: "x²", insert: "**2" },
  { label: "√", insert: "sqrt(" },
  { label: "xⁿ", insert: "**" },
  { label: "log", insert: "log(" },
  { label: "log2", insert: "log2(" },
  { label: "ln", insert: "ln(" },
  { label: "sin", insert: "sin(" },
  { label: "cos", insert: "cos(" },
  { label: "tan", insert: "tan(" },
  { label: "arcsin", insert: "arcsin(" },
  { label: "arccos", insert: "arccos(" },
  { label: "arctan", insert: "arctan(" },
  { label: "floor", insert: "floor(" },
  { label: "ceil", insert: "ceil(" },
  { label: "round", insert: "round(" },
  { label: "|x|", insert: "abs(" },
  { label: "(", insert: "(" },
  { label: ")", insert: ")" },
];

export function Section4() {
  const { activeSnapshotId, inspectReport, setActiveSnapshotId, setSectionStatus } = useAppStore();
  const [tab, setTab] = useState<"calc" | "date" | "bin">("calc");
  const [name, setName] = useState("new_feature");
  const [expr, setExpr] = useState("");
  const [busy, setBusy] = useState(false);

  const columns = inspectReport?.columns ?? [];
  const numericCols = columns.filter((c) => c.kind === "numerical");
  const dateCols = columns.filter((c) => c.kind === "datetime");

  // Date extract state
  const [dateCol, setDateCol] = useState("");
  const [dateParts, setDateParts] = useState<string[]>([]);

  // Binning state
  const [binSource, setBinSource] = useState("");
  const [binNew, setBinNew] = useState("bin");
  const [binEdges, setBinEdges] = useState("0, 10, 20, 30");
  const [binLabels, setBinLabels] = useState("low, mid, high");

  const append = (s: string) => setExpr((e) => e + s);

  const runExpr = async () => {
    if (!activeSnapshotId || !name || !expr) return;
    setBusy(true);
    try {
      const res = await api.engineer({ snapshot_id: activeSnapshotId, new_column: name, expression: expr });
      setActiveSnapshotId(res.snapshot.id);
      setSectionStatus(4, "complete");
      setExpr("");
    } catch (e: any) {
      alert(e.message);
    } finally {
      setBusy(false);
    }
  };

  const runDate = async () => {
    if (!activeSnapshotId || !dateCol || dateParts.length === 0) return;
    setBusy(true);
    try {
      const res = await api.dateExtract({ snapshot_id: activeSnapshotId, column: dateCol, parts: dateParts });
      setActiveSnapshotId(res.snapshot.id);
      setSectionStatus(4, "complete");
    } finally {
      setBusy(false);
    }
  };

  const runBin = async () => {
    if (!activeSnapshotId || !binSource || !binNew) return;
    const edges = binEdges
      .split(",")
      .map((s) => Number(s.trim()))
      .filter((n) => !Number.isNaN(n));
    const labels = binLabels.split(",").map((s) => s.trim()).filter(Boolean);
    setBusy(true);
    try {
      const res = await api.bin({
        snapshot_id: activeSnapshotId,
        source_column: binSource,
        new_column: binNew,
        edges,
        labels,
      });
      setActiveSnapshotId(res.snapshot.id);
      setSectionStatus(4, "complete");
    } catch (e: any) {
      alert(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <TabBtn active={tab === "calc"} onClick={() => setTab("calc")}>
          Calculator
        </TabBtn>
        <TabBtn active={tab === "date"} onClick={() => setTab("date")}>
          Date extract
        </TabBtn>
        <TabBtn active={tab === "bin"} onClick={() => setTab("bin")}>
          Binning
        </TabBtn>
      </div>

      {tab === "calc" && (
        <div className="space-y-2">
          <div>
            <label>New column</label>
            <input className="w-full" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div>
            <label>Expression (use column names)</label>
            <textarea
              className="w-full"
              rows={3}
              value={expr}
              onChange={(e) => setExpr(e.target.value)}
              placeholder="(col_A * col_B) / log(col_C)"
            />
          </div>
          <div>
            <label>Columns</label>
            <div className="flex flex-wrap gap-1 mt-1">
              {columns.map((c) => (
                <button
                  key={c.name}
                  className="mono text-[11px] px-2 py-0.5 rounded"
                  style={{ background: "var(--color-surface)" }}
                  onClick={() => append(c.name)}
                >
                  {c.name}
                </button>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-6 gap-1">
            {CALC_BUTTONS.map((b) => (
              <button
                key={b.label}
                className="sans text-xs py-1 rounded"
                style={{ background: "var(--color-bg-secondary)" }}
                onClick={() => append(b.insert)}
              >
                {b.label}
              </button>
            ))}
          </div>
          <Button variant="primary" onClick={runExpr} disabled={busy}>
            {busy ? "Running..." : "Add feature"}
          </Button>
        </div>
      )}

      {tab === "date" && (
        <div className="space-y-2">
          <div>
            <label>Date column</label>
            <select className="w-full" value={dateCol} onChange={(e) => setDateCol(e.target.value)}>
              <option value="">(select)</option>
              {dateCols.map((c) => (
                <option key={c.name} value={c.name}>
                  {c.name}
                </option>
              ))}
              {columns
                .filter((c) => c.kind !== "datetime")
                .map((c) => (
                  <option key={c.name} value={c.name}>
                    {c.name} (force parse)
                  </option>
                ))}
            </select>
          </div>
          <div>
            <label>Parts to extract</label>
            <div className="flex flex-wrap gap-2 mt-1">
              {["year", "month", "day", "dow", "quarter", "week"].map((p) => (
                <label key={p} className="sans text-xs flex items-center gap-1">
                  <input
                    type="checkbox"
                    checked={dateParts.includes(p)}
                    onChange={(e) =>
                      setDateParts((prev) =>
                        e.target.checked ? [...prev, p] : prev.filter((x) => x !== p)
                      )
                    }
                  />
                  {p}
                </label>
              ))}
            </div>
          </div>
          <Button variant="primary" onClick={runDate} disabled={busy}>
            Extract
          </Button>
        </div>
      )}

      {tab === "bin" && (
        <div className="space-y-2">
          <div>
            <label>Source column</label>
            <select className="w-full" value={binSource} onChange={(e) => setBinSource(e.target.value)}>
              <option value="">(select)</option>
              {numericCols.map((c) => (
                <option key={c.name} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label>New column</label>
            <input className="w-full" value={binNew} onChange={(e) => setBinNew(e.target.value)} />
          </div>
          <div>
            <label>Edges (comma)</label>
            <input className="w-full" value={binEdges} onChange={(e) => setBinEdges(e.target.value)} />
          </div>
          <div>
            <label>Labels (comma, must equal edges-1)</label>
            <input className="w-full" value={binLabels} onChange={(e) => setBinLabels(e.target.value)} />
          </div>
          <Button variant="primary" onClick={runBin} disabled={busy}>
            Bin
          </Button>
        </div>
      )}
    </div>
  );
}

function TabBtn({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className="px-3 py-1 rounded sans text-xs"
      style={{
        background: active ? "var(--color-accent)" : "var(--color-surface)",
        color: active ? "white" : "var(--color-text-primary)",
      }}
    >
      {children}
    </button>
  );
}
