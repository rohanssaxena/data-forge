"use client";

import { useMemo, useState } from "react";
import { useAppStore } from "@/store/useAppStore";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";

export function Section5() {
  const { activeSnapshotId, inspectReport, setActiveSnapshotId, setSectionStatus } = useAppStore();
  const categorical = useMemo(
    () => (inspectReport?.columns ?? []).filter((c) => c.kind === "categorical"),
    [inspectReport]
  );
  const [column, setColumn] = useState(categorical[0]?.name ?? "");
  const [method, setMethod] = useState<"onehot" | "label" | "target">("onehot");
  const [order, setOrder] = useState<string>("");
  const [targetCol, setTargetCol] = useState<string>("");
  const [busy, setBusy] = useState(false);
  const [mapping, setMapping] = useState<any | null>(null);

  const colInfo = categorical.find((c) => c.name === column);

  const apply = async () => {
    if (!activeSnapshotId || !column) return;
    setBusy(true);
    try {
      const res = await api.encode({
        snapshot_id: activeSnapshotId,
        column,
        method,
        order: method === "label" ? order.split(",").map((s) => s.trim()).filter(Boolean) : undefined,
        target_column: method === "target" ? targetCol : undefined,
      });
      setActiveSnapshotId(res.snapshot.id);
      setMapping(res.mapping);
      setSectionStatus(5, "complete");
    } catch (e: any) {
      alert(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-3">
      <div>
        <label>Column</label>
        <select className="w-full" value={column} onChange={(e) => setColumn(e.target.value)}>
          {categorical.map((c) => (
            <option key={c.name} value={c.name}>
              {c.name} ({c.unique_count} unique)
            </option>
          ))}
        </select>
      </div>
      <div>
        <label>Method</label>
        <div className="flex gap-2 mt-1">
          {(["onehot", "label", "target"] as const).map((m) => (
            <button
              key={m}
              className="sans text-xs px-3 py-1 rounded"
              style={{
                background: method === m ? "var(--color-accent)" : "var(--color-surface)",
                color: method === m ? "white" : "var(--color-text-primary)",
              }}
              onClick={() => setMethod(m)}
            >
              {m === "onehot"
                ? "One-hot (unordered)"
                : m === "label"
                ? "Label (ordered)"
                : "Target (high cardinality)"}
            </button>
          ))}
        </div>
      </div>

      {method === "label" && (
        <div>
          <label>Category order (comma-separated)</label>
          <input
            className="w-full"
            value={order}
            onChange={(e) => setOrder(e.target.value)}
            placeholder={colInfo?.top_categories?.map((t) => t.value).join(", ") ?? ""}
          />
          {colInfo?.top_categories && (
            <div className="flex flex-wrap gap-1 mt-1">
              {colInfo.top_categories.map((t) => (
                <Badge key={t.value} mono>
                  {t.value}
                </Badge>
              ))}
            </div>
          )}
        </div>
      )}

      {method === "target" && (
        <div>
          <label>Target column (numeric)</label>
          <select className="w-full" value={targetCol} onChange={(e) => setTargetCol(e.target.value)}>
            <option value="">(select)</option>
            {(inspectReport?.columns ?? [])
              .filter((c) => c.kind === "numerical")
              .map((c) => (
                <option key={c.name} value={c.name}>
                  {c.name}
                </option>
              ))}
          </select>
        </div>
      )}

      <Button variant="primary" onClick={apply} disabled={busy || !column}>
        {busy ? "Encoding..." : "Encode & snapshot"}
      </Button>

      {mapping && (
        <div>
          <h4 className="sans text-xs uppercase mb-1" style={{ color: "var(--color-text-secondary)" }}>
            Legend
          </h4>
          <pre
            className="mono text-[10px] p-2 rounded overflow-auto"
            style={{ background: "var(--color-bg-secondary)", maxHeight: 200 }}
          >
            {JSON.stringify(mapping, null, 2)}
          </pre>
        </div>
      )}
    </div>
  );
}
