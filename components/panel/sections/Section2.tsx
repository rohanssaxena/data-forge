"use client";

import { useEffect, useMemo, useState } from "react";
import { Plus, ArrowRight, Eye, GripVertical, Trash2 } from "lucide-react";
import { useAppStore } from "@/store/useAppStore";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/Button";
import type { InvalidCase, InvalidCaseKind } from "@/types";

type SubTab = "definitions" | "fix" | "highlight" | "issues";

const DEFAULT_COLOR = "#f59e0b";

function uid() {
  return Math.random().toString(36).slice(2, 10);
}

function defaultLabel(kind: InvalidCaseKind): string {
  switch (kind) {
    case "null":
      return "null";
    case "nan":
      return "NaN";
    case "in":
      return "values in";
    case "lt":
      return "too small";
    case "lte":
      return "too small";
    case "gt":
      return "too large";
    case "gte":
      return "too large";
    case "eq":
      return "equals";
    case "range":
      return "out of range";
  }
}

export function Section2() {
  const [tab, setTab] = useState<SubTab>("definitions");
  const {
    inspectReport,
    invalidCases,
    setInvalidCases,
    activeSnapshotId,
    setActiveSnapshotId,
    setSectionStatus,
    setHighlights,
    highlights,
  } = useAppStore();

  // Seed default cases (null + NaN) per column when the inspect report first arrives
  // and there are no existing cases.
  useEffect(() => {
    if (!inspectReport || invalidCases.length > 0) return;
    const seed: InvalidCase[] = [];
    for (const col of inspectReport.columns) {
      seed.push(makeDefaultCase(col.name, "null"));
      if (col.kind === "numerical") seed.push(makeDefaultCase(col.name, "nan"));
    }
    setInvalidCases(seed);
  }, [inspectReport, invalidCases.length, setInvalidCases]);

  const runApplyFixes = async () => {
    if (!activeSnapshotId) return;
    // Group cases by column; one rule per column using the (first) checked case's action.
    const rules = buildBackendRules(invalidCases);
    if (rules.length === 0) {
      alert("Select at least one case to apply.");
      return;
    }
    setSectionStatus(2, "in_progress");
    try {
      const res = await api.fixMissing({ snapshot_id: activeSnapshotId, rules });
      setActiveSnapshotId(res.snapshot.id);
      setSectionStatus(2, "complete");
      setHighlights({ ...highlights, invalidRows: [], invalidCells: {} });
    } catch (e) {
      console.error(e);
      alert("Apply fixes failed: " + String(e));
    }
  };

  const runHighlight = async () => {
    if (!activeSnapshotId) return;
    const cases = invalidCases.filter((c) => c.highlight && isBackendSupported(c.kind));
    if (cases.length === 0) {
      setHighlights({ ...highlights, invalidRows: [], invalidCells: {} });
      return;
    }
    const rules = buildBackendRules(cases);
    const res = await fetch(`/api/proxy/missing/detect`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ snapshot_id: activeSnapshotId, rules }),
    });
    const json = await res.json();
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
  };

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
          <Button variant="ghost">Changes</Button>
        </div>
      </div>

      <div className="panel-subtabs">
        <SubTabBtn active={tab === "definitions"} onClick={() => setTab("definitions")}>
          Definitions
        </SubTabBtn>
        <SubTabBtn active={tab === "fix"} onClick={() => setTab("fix")}>
          Fix
        </SubTabBtn>
        <SubTabBtn active={tab === "highlight"} onClick={() => setTab("highlight")}>
          Highlight
        </SubTabBtn>
        <SubTabBtn disabled>Issues</SubTabBtn>
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto">
        {tab === "definitions" && <DefinitionsTab />}
        {tab === "fix" && <FixTab onApply={runApplyFixes} />}
        {tab === "highlight" && <HighlightTab onRun={runHighlight} />}
      </div>
    </div>
  );
}

function SubTabBtn({
  active,
  onClick,
  children,
  disabled,
}: {
  active?: boolean;
  onClick?: () => void;
  children: React.ReactNode;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      className={`panel-subtab ${active ? "active" : ""} ${disabled ? "disabled" : ""}`}
      onClick={disabled ? undefined : onClick}
      aria-disabled={disabled}
    >
      {children}
    </button>
  );
}

/* ---------------- Definitions ---------------- */

function DefinitionsTab() {
  const { inspectReport, invalidCases, upsertInvalidCase, removeInvalidCase, setInvalidCases, viewerRows } = useAppStore();

  const grouped = useMemo(() => groupByColumn(invalidCases), [invalidCases]);
  const [draggingId, setDraggingId] = useState<string | null>(null);

  return (
    <div style={{ paddingBottom: "var(--panel-pad-inline)" }}>
      <div
        className="flex items-center justify-between"
        style={{
          padding:
            "var(--panel-pad-block) var(--panel-pad-inline) var(--panel-pad-block-tight) var(--panel-pad-inline)",
        }}
      >
        <p style={{ color: "var(--color-text-secondary)", maxWidth: 420 }}>
          Define invalid data types or other values that you would like to manipulate.
        </p>
      </div>

      <table className="panel-table">
        <thead>
          <tr>
            <th style={{ paddingLeft: "var(--panel-pad-inline)", width: 160 }}>Feature</th>
            <th style={{ width: 28 }}></th>
            <th style={{ width: 28 }}></th>
            <th style={{ width: 120 }}>Case</th>
            <th>Condition</th>
            <th style={{ width: 36 }}></th>
            <th style={{ textAlign: "right", paddingRight: "var(--panel-pad-inline)", width: 80 }}>Values</th>
          </tr>
        </thead>
        <tbody>
          {inspectReport!.columns.map((col) => {
            const cases = grouped[col.name] ?? [];
            return (
              <FeatureGroup
                key={col.name}
                rows={cases.map((c, i) => (
                  <tr
                    key={c.id}
                    className={`${i === 0 ? "divider" : ""} rule-row`}
                    draggable={i !== 0}
                    onDragStart={() => {
                      if (i === 0) return;
                      setDraggingId(c.id);
                    }}
                    onDragOver={(e) => {
                      if (i === 0) return;
                      e.preventDefault();
                    }}
                    onDrop={() => {
                      if (i === 0) return;
                      if (!draggingId || draggingId === c.id) return;
                      setInvalidCases(reorderCasesWithinColumn(invalidCases, col.name, draggingId, c.id));
                      setDraggingId(null);
                    }}
                    onDragEnd={() => setDraggingId(null)}
                  >
                    {i === 0 ? (
                      <td className="sans" style={{ paddingLeft: "var(--panel-pad-inline)", verticalAlign: "top" }} rowSpan={cases.length}>
                        <div className="mono" style={{ color: "var(--color-text-primary)", fontWeight: 500 }}>
                          {col.name}
                        </div>
                        <div className="sans text-xs" style={{ color: "var(--color-text-secondary)" }}>
                          {col.dtype}
                        </div>
                      </td>
                    ) : null}
                    <td>
                      {i !== 0 ? (
                        <span className="rule-grip" title="Drag to reorder">
                          <GripVertical size={13} />
                        </span>
                      ) : null}
                    </td>
                    <td>
                      <input
                        type="checkbox"
                        className="panel-check"
                        checked={c.checked}
                        onChange={(e) => upsertInvalidCase({ ...c, checked: e.target.checked })}
                      />
                    </td>
                    <td>
                      <input
                        className="panel-value-chip"
                        value={c.label}
                        onChange={(e) => upsertInvalidCase({ ...c, label: e.target.value })}
                        style={{ width: 132 }}
                      />
                    </td>
                    <td>
                      <ConditionEditor
                        value={c}
                        onChange={(patch) => upsertInvalidCase({ ...c, ...patch })}
                      />
                    </td>
                    <td>
                      <button
                        type="button"
                        onClick={() => removeInvalidCase(c.id)}
                        className="rule-trash-btn"
                        style={{ color: "var(--color-text-secondary)" }}
                        aria-label="Remove rule"
                      >
                        <Trash2 size={13} />
                      </button>
                    </td>
                    <td className="mono" style={{ textAlign: "right", paddingRight: "var(--panel-pad-inline)" }}>
                      {formatCount(getMatchCount(c, viewerRows))}
                    </td>
                  </tr>
                ))}
                footer={
                  <tr>
                    <td colSpan={3}></td>
                    <td colSpan={2} style={{ paddingRight: "var(--panel-pad-inline)" }}>
                      <button
                        type="button"
                        className="panel-add-case-btn"
                        onClick={() => useAppStore.getState().upsertInvalidCase(makeDefaultCase(col.name, "in"))}
                      >
                        <Plus size={14} />
                        Add case
                      </button>
                    </td>
                    <td></td>
                    <td></td>
                  </tr>
                }
              />
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function FeatureGroup({
  rows,
  footer,
}: {
  rows: React.ReactNode;
  footer?: React.ReactNode;
}) {
  return (
    <>
      {rows}
      {footer}
    </>
  );
}

function ConditionEditor({
  value,
  onChange,
}: {
  value: InvalidCase;
  onChange: (patch: Partial<InvalidCase>) => void;
}) {
  const { kind, values } = value;

  const v1 = values[0] ?? "";
  const v2 = values[1] ?? "";

  return (
    <div className="flex items-center flex-wrap gap-2" style={{ rowGap: 2 }}>
      <span className="sans text-sm" style={{ color: "var(--color-text-secondary)" }}>
        When
      </span>
      <span className="panel-select-wrap">
        <select
          className="panel-select-plain panel-select-accent"
          value="VALUE"
          onChange={() => {}}
        >
          <option>VALUE</option>
        </select>
      </span>
      <span className="sans text-sm" style={{ color: "var(--color-text-secondary)" }}>
        is
      </span>
      <span className="panel-select-wrap">
        <select
          className="panel-select-plain"
          value={kind}
          onChange={(e) => onChange({ kind: e.target.value as InvalidCaseKind, values: [] })}
        >
          <option value="null">empty / null</option>
          <option value="nan">NaN</option>
          <option value="eq">equal to</option>
          <option value="in">one of</option>
          <option value="lt">less than</option>
          <option value="lte">less than or equal to</option>
          <option value="gt">greater than</option>
          <option value="gte">greater than or equal to</option>
          <option value="range">outside range</option>
        </select>
      </span>
      {kind === "null" || kind === "nan" ? null : kind === "range" ? (
        <>
          <input
            className="panel-value-chip"
            value={v1}
            onChange={(e) => onChange({ values: [e.target.value, v2] })}
            placeholder="min"
            style={{ width: 74 }}
          />
          <span className="sans text-sm" style={{ color: "var(--color-text-secondary)" }}>
            …
          </span>
          <input
            className="panel-value-chip"
            value={v2}
            onChange={(e) => onChange({ values: [v1, e.target.value] })}
            placeholder="max"
            style={{ width: 74 }}
          />
        </>
      ) : (
        <input
          className="panel-value-chip"
          value={values.join(", ")}
          onChange={(e) =>
            onChange({
              values: e.target.value
                .split(",")
                .map((x) => x.trim())
                .filter(Boolean),
            })
          }
          placeholder={kind === "in" ? "a, b, c" : "value"}
          style={{ width: kind === "in" ? 132 : 92 }}
        />
      )}
    </div>
  );
}

/* ---------------- Fix ---------------- */

function FixTab({ onApply }: { onApply: () => void }) {
  const { inspectReport, invalidCases, upsertInvalidCase } = useAppStore();
  const grouped = useMemo(() => groupByColumn(invalidCases), [invalidCases]);

  return (
    <div style={{ paddingBottom: "var(--panel-pad-inline)" }}>
      <div
        className="flex items-start justify-between gap-4"
        style={{
          padding:
            "var(--panel-pad-block) var(--panel-pad-inline) var(--panel-pad-block-tight) var(--panel-pad-inline)",
        }}
      >
        <p style={{ color: "var(--color-text-secondary)", maxWidth: 420 }}>
          Fix invalid data values by setting rules to handle each case. A rule can be
          specific to a feature, or common across multiple features.
        </p>
        <div className="flex items-center gap-2 shrink-0">
          <Button variant="primary" onClick={onApply}>
            Apply fixes
          </Button>
          <Button variant="ghost">
            <Plus size={12} /> New fix
          </Button>
        </div>
      </div>

      <table className="panel-table">
        <thead>
          <tr>
            <th style={{ paddingLeft: "var(--panel-pad-inline)", width: 160 }}>Feature</th>
            <th style={{ width: 28 }}></th>
            <th style={{ width: 120 }}>Case</th>
            <th>Fix rule</th>
            <th style={{ textAlign: "right", paddingRight: "var(--panel-pad-inline)", width: 60 }}>Values</th>
          </tr>
        </thead>
        <tbody>
          {inspectReport!.columns.map((col) => {
            const cases = grouped[col.name] ?? [];
            if (cases.length === 0) return null;
            return cases.map((c, i) => (
              <tr key={c.id} className={i === 0 ? "divider" : ""}>
                {i === 0 ? (
                  <td
                    className="mono"
                    style={{ paddingLeft: "var(--panel-pad-inline)", verticalAlign: "top" }}
                    rowSpan={cases.length}
                  >
                    <div>{col.name}</div>
                    <div className="sans text-xs" style={{ color: "var(--color-text-secondary)" }}>
                      {col.dtype}
                    </div>
                  </td>
                ) : null}
                <td>
                  <input
                    type="checkbox"
                    className="panel-check"
                    checked={c.checked}
                    onChange={(e) => upsertInvalidCase({ ...c, checked: e.target.checked })}
                  />
                </td>
                <td>
                  <span className="sans text-md">{c.label}</span>
                </td>
                <td>
                  <FixRuleEditor value={c} onChange={(p) => upsertInvalidCase({ ...c, ...p })} />
                </td>
                <td
                  className="mono text-sm"
                  style={{ textAlign: "right", paddingRight: "var(--panel-pad-inline)", color: "var(--color-text-secondary)" }}
                >
                  {c.values.length > 0 ? c.values.join(",") : "N/A"}
                </td>
              </tr>
            ));
          })}
        </tbody>
      </table>
    </div>
  );
}

function FixRuleEditor({
  value,
  onChange,
}: {
  value: InvalidCase;
  onChange: (patch: Partial<InvalidCase>) => void;
}) {
  const action = value.fix.action;
  const isDrop = action === "drop";
  return (
    <div className="flex items-center gap-2">
      <ArrowRight size={12} style={{ color: "var(--color-text-secondary)" }} />
      <select
        value={action}
        onChange={(e) =>
          onChange({
            fix: { ...value.fix, action: e.target.value as InvalidCase["fix"]["action"] },
          })
        }
        style={{
          padding: "2px 6px",
          fontSize: "var(--fs-sm)",
          color: isDrop ? "var(--color-danger)" : undefined,
        }}
      >
        <option value="drop">delete</option>
        <option value="impute_mean">impute</option>
        <option value="impute_median">impute</option>
        <option value="impute_mode">impute</option>
        <option value="fill">set to</option>
        <option value="keep">replace with</option>
      </select>
      {action === "drop" && (
        <span className="sans text-sm" style={{ color: "var(--color-danger)" }}>
          record
        </span>
      )}
      {(action === "impute_mean" || action === "impute_median" || action === "impute_mode") && (
        <>
          <span className="sans text-sm" style={{ color: "var(--color-text-secondary)" }}>
            with
          </span>
          <select
            value={action}
            onChange={(e) =>
              onChange({
                fix: { ...value.fix, action: e.target.value as InvalidCase["fix"]["action"] },
              })
            }
            style={{ padding: "2px 6px", fontSize: "var(--fs-sm)" }}
          >
            <option value="impute_mean">mean</option>
            <option value="impute_median">median</option>
            <option value="impute_mode">mode</option>
          </select>
        </>
      )}
      {action === "fill" && (
        <input
          value={value.fix.fillValue}
          onChange={(e) => onChange({ fix: { ...value.fix, fillValue: e.target.value } })}
          placeholder="100"
          style={{ width: 60, padding: "2px 6px", fontSize: "var(--fs-sm)" }}
        />
      )}
      {action === "keep" && (
        <span className="pill" data-tone="warning">NULL</span>
      )}
    </div>
  );
}

/* ---------------- Highlight ---------------- */

function HighlightTab({ onRun }: { onRun: () => void }) {
  const { inspectReport, invalidCases, upsertInvalidCase } = useAppStore();
  const grouped = useMemo(() => groupByColumn(invalidCases), [invalidCases]);

  return (
    <div style={{ paddingBottom: "var(--panel-pad-inline)" }}>
      <div
        className="flex items-start justify-between gap-4"
        style={{
          padding:
            "var(--panel-pad-block) var(--panel-pad-inline) var(--panel-pad-block-tight) var(--panel-pad-inline)",
        }}
      >
        <p style={{ color: "var(--color-text-secondary)", maxWidth: 420 }}>
          Show which cases you want highlighted in the data viewer.
        </p>
        <div className="flex items-center gap-2 shrink-0">
          <Button variant="primary" onClick={onRun}>
            Show selected
          </Button>
          <Button variant="ghost">
            <Eye size={12} /> Show cases
          </Button>
        </div>
      </div>

      <table className="panel-table">
        <thead>
          <tr>
            <th style={{ paddingLeft: "var(--panel-pad-inline)", width: 160 }}>Feature</th>
            <th style={{ width: 28 }}></th>
            <th style={{ width: 120 }}>Case</th>
            <th>Fix rule</th>
            <th style={{ width: 80 }}>Colors</th>
            <th style={{ textAlign: "right", paddingRight: "var(--panel-pad-inline)", width: 60 }}>Show</th>
          </tr>
        </thead>
        <tbody>
          {inspectReport!.columns.map((col) => {
            const cases = grouped[col.name] ?? [];
            if (cases.length === 0) return null;
            return cases.map((c, i) => (
              <tr key={c.id} className={i === 0 ? "divider" : ""}>
                {i === 0 ? (
                  <td
                    className="mono"
                    style={{ paddingLeft: "var(--panel-pad-inline)", verticalAlign: "top" }}
                    rowSpan={cases.length}
                  >
                    <div>{col.name}</div>
                    <div className="sans text-xs" style={{ color: "var(--color-text-secondary)" }}>
                      {col.dtype}
                    </div>
                  </td>
                ) : null}
                <td>
                  <input
                    type="checkbox"
                    className="panel-check"
                    checked={c.checked}
                    onChange={(e) => upsertInvalidCase({ ...c, checked: e.target.checked })}
                  />
                </td>
                <td>
                  <span className="sans text-md">{c.label}</span>
                </td>
                <td>
                  <span className="pill">VALUE</span>
                </td>
                <td>
                  <div className="flex items-center gap-1">
                    <ColorChip
                      color={c.color}
                      onChange={(color) => upsertInvalidCase({ ...c, color })}
                    />
                    <ColorChip
                      color={c.color}
                      onChange={(color) => upsertInvalidCase({ ...c, color })}
                      faded
                    />
                  </div>
                </td>
                <td style={{ textAlign: "right", paddingRight: "var(--panel-pad-inline)" }}>
                  <button
                    type="button"
                    aria-label="Toggle highlight"
                    className={`toggle ${c.highlight ? "on" : ""}`}
                    onClick={() => upsertInvalidCase({ ...c, highlight: !c.highlight })}
                  />
                </td>
              </tr>
            ));
          })}
        </tbody>
      </table>
    </div>
  );
}

function ColorChip({
  color,
  onChange,
  faded,
}: {
  color: string;
  onChange: (color: string) => void;
  faded?: boolean;
}) {
  return (
    <label
      className="inline-flex items-center justify-center rounded cursor-pointer"
      style={{
        width: 22,
        height: 22,
        background: faded ? `${color}33` : color,
        border: `1px solid ${color}`,
        color: faded ? color : "#000",
        fontFamily: "var(--font-sans)",
        fontSize: "var(--fs-sm)",
        fontWeight: 600,
      }}
    >
      A
      <input
        type="color"
        value={color}
        onChange={(e) => onChange(e.target.value)}
        className="sr-only"
        style={{ display: "none" }}
      />
    </label>
  );
}

/* ---------------- helpers ---------------- */

function makeDefaultCase(column: string, kind: InvalidCaseKind): InvalidCase {
  return {
    id: uid(),
    column,
    kind,
    label: defaultLabel(kind),
    values: [],
    fix: {
      action: kind === "null" || kind === "nan" ? "impute_median" : "drop",
      fillValue: "",
    },
    checked: kind === "nan",
    highlight: false,
    color: DEFAULT_COLOR,
  };
}

function groupByColumn(cases: InvalidCase[]): Record<string, InvalidCase[]> {
  const out: Record<string, InvalidCase[]> = {};
  for (const c of cases) {
    if (!out[c.column]) out[c.column] = [];
    out[c.column].push(c);
  }
  return out;
}

function isBackendSupported(kind: InvalidCaseKind) {
  return kind === "null" || kind === "nan" || kind === "in" || kind === "eq";
}

function reorderCasesWithinColumn(
  cases: InvalidCase[],
  column: string,
  fromId: string,
  toId: string
) {
  const colCases = cases.filter((c) => c.column === column);
  const fromIdx = colCases.findIndex((c) => c.id === fromId);
  const toIdx = colCases.findIndex((c) => c.id === toId);
  if (fromIdx === -1 || toIdx === -1 || fromIdx === toIdx) return cases;

  const moved = [...colCases];
  const [item] = moved.splice(fromIdx, 1);
  moved.splice(toIdx, 0, item);

  let colPtr = 0;
  return cases.map((c) => {
    if (c.column !== column) return c;
    const next = moved[colPtr];
    colPtr += 1;
    return next;
  });
}

function getMatchCount(rule: InvalidCase, rows: Record<string, unknown>[]) {
  let count = 0;
  const values = rule.values.map((v) => v.trim()).filter(Boolean);
  const numericValues = values.map((v) => Number(v));

  for (const row of rows) {
    const raw = row[rule.column];
    const asStr = raw == null ? "" : String(raw).trim();
    const asNum = Number(raw);
    const isNum = Number.isFinite(asNum);
    const isNullish = raw == null || asStr === "";
    const isNaNValue =
      typeof raw === "number"
        ? Number.isNaN(raw)
        : asStr.toLowerCase() === "nan";

    let hit = false;
    switch (rule.kind) {
      case "null":
        hit = isNullish;
        break;
      case "nan":
        hit = isNaNValue;
        break;
      case "eq":
        hit = values.length > 0 && values.some((v) => asStr === v);
        break;
      case "in":
        hit = values.length > 0 && values.some((v) => asStr === v);
        break;
      case "lt":
        hit = numericValues.length > 0 && isNum && asNum < numericValues[0];
        break;
      case "lte":
        hit = numericValues.length > 0 && isNum && asNum <= numericValues[0];
        break;
      case "gt":
        hit = numericValues.length > 0 && isNum && asNum > numericValues[0];
        break;
      case "gte":
        hit = numericValues.length > 0 && isNum && asNum >= numericValues[0];
        break;
      case "range":
        hit =
          numericValues.length > 1 &&
          isNum &&
          (asNum < numericValues[0] || asNum > numericValues[1]);
        break;
    }
    if (hit) count += 1;
  }
  return count;
}

function formatCount(value: number) {
  return value.toLocaleString();
}

function buildBackendRules(cases: InvalidCase[]) {
  const byCol: Record<
    string,
    { literals: string[]; nan: boolean; empty: boolean; action: InvalidCase["fix"]["action"]; fill: string }
  > = {};
  for (const c of cases) {
    if (!c.checked) continue;
    if (!isBackendSupported(c.kind)) continue;
    const slot = (byCol[c.column] ??= {
      literals: [],
      nan: false,
      empty: false,
      action: c.fix.action,
      fill: c.fix.fillValue,
    });
    if (c.kind === "null") slot.empty = true;
    if (c.kind === "nan") slot.nan = true;
    if (c.kind === "in" || c.kind === "eq") slot.literals.push(...c.values);
    slot.action = c.fix.action;
    slot.fill = c.fix.fillValue;
  }
  return Object.entries(byCol).map(([column, v]) => ({
    column,
    invalid_values: v.literals,
    treat_nan_as_invalid: v.nan,
    treat_empty_as_invalid: v.empty,
    action: (v.action === "keep" ? "drop" : v.action) as
      | "drop"
      | "impute_mean"
      | "impute_median"
      | "impute_mode"
      | "fill",
    fill_value:
      v.action === "fill"
        ? isNaN(Number(v.fill))
          ? v.fill
          : Number(v.fill)
        : null,
  }));
}
