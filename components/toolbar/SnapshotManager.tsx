"use client";

import { useEffect, useMemo, useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { useAppStore } from "@/store/useAppStore";
import { api } from "@/lib/api";
import type { Snapshot } from "@/lib/supabase/types";

export function SnapshotManager({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { projectId, snapshots, setSnapshots, activeSnapshotId, setActiveSnapshotId } =
    useAppStore();
  const [a, setA] = useState<string | null>(null);
  const [b, setB] = useState<string | null>(null);
  const [diff, setDiff] = useState<any | null>(null);
  const [renaming, setRenaming] = useState<string | null>(null);
  const [nameDraft, setNameDraft] = useState("");

  useEffect(() => {
    if (open && projectId) {
      api.listSnapshots(projectId).then((r) => setSnapshots(r.snapshots));
    }
  }, [open, projectId, setSnapshots]);

  const rollback = async (id: string) => {
    if (!projectId) return;
    await api.setActiveSnapshot(projectId, id);
    setActiveSnapshotId(id);
  };

  const runDiff = async () => {
    if (!a || !b) return;
    const res = await api.diffSnapshots(a, b);
    setDiff(res);
  };

  const saveName = async () => {
    if (!renaming) return;
    await api.renameSnapshot(renaming, nameDraft);
    if (projectId) {
      const r = await api.listSnapshots(projectId);
      setSnapshots(r.snapshots);
    }
    setRenaming(null);
  };

  return (
    <Modal open={open} onClose={onClose} title="Snapshot Manager" width={880}>
      <div className="flex gap-4">
        <div className="flex-1 overflow-y-auto max-h-[70vh]">
          <table className="w-full text-xs">
            <thead
              className="sans text-[10px] uppercase tracking-wide"
              style={{ color: "var(--color-text-secondary)" }}
            >
              <tr style={{ borderBottom: "1px solid var(--color-border)" }}>
                <th className="text-left px-2 py-2">Name</th>
                <th className="text-left px-2 py-2">Label</th>
                <th className="text-left px-2 py-2">Op</th>
                <th className="text-left px-2 py-2">Shape</th>
                <th className="text-left px-2 py-2">Created</th>
                <th className="text-left px-2 py-2">Diff</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {snapshots.map((s) => (
                <SnapshotRow
                  key={s.id}
                  s={s}
                  active={s.id === activeSnapshotId}
                  renaming={renaming === s.id}
                  nameDraft={nameDraft}
                  onRename={() => {
                    setRenaming(s.id);
                    setNameDraft(s.name);
                  }}
                  onNameChange={setNameDraft}
                  onSaveName={saveName}
                  onCancelRename={() => setRenaming(null)}
                  onRollback={() => rollback(s.id)}
                  aChecked={a === s.id}
                  bChecked={b === s.id}
                  onToggleA={() => setA(a === s.id ? null : s.id)}
                  onToggleB={() => setB(b === s.id ? null : s.id)}
                />
              ))}
            </tbody>
          </table>
        </div>

        <div
          className="w-80 shrink-0 p-3 rounded"
          style={{ background: "var(--color-bg-secondary)" }}
        >
          <h4 className="sans font-semibold text-sm mb-2">Diff two snapshots</h4>
          <div className="mono text-xs space-y-1">
            <div>A: {a ? snapshots.find((s) => s.id === a)?.name : "—"}</div>
            <div>B: {b ? snapshots.find((s) => s.id === b)?.name : "—"}</div>
          </div>
          <Button className="w-full mt-3" variant="primary" onClick={runDiff} disabled={!a || !b}>
            Compute diff
          </Button>
          {diff && (
            <div className="mt-4 space-y-2">
              <div
                className="sans text-xs font-semibold p-2 rounded"
                style={{ background: "var(--color-bg)" }}
              >
                {diff.rows_added} rows added, {diff.rows_dropped} rows dropped,
                {" "}
                {diff.cols_added.length} cols added, {diff.cols_dropped.length} cols dropped,
                {" "}
                {diff.cells_modified} cells modified
              </div>
              {diff.sample_changed.length > 0 && (
                <div
                  className="mono text-[10px] max-h-48 overflow-auto p-2 rounded"
                  style={{ background: "var(--color-bg)", color: "var(--color-text-secondary)" }}
                >
                  {diff.sample_changed.slice(0, 30).map((c: any, i: number) => (
                    <div key={i}>
                      row {c.row} | {c.column}: {String(c.before)} → {String(c.after)}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
}

function SnapshotRow({
  s,
  active,
  renaming,
  nameDraft,
  onRename,
  onNameChange,
  onSaveName,
  onCancelRename,
  onRollback,
  aChecked,
  bChecked,
  onToggleA,
  onToggleB,
}: {
  s: Snapshot;
  active: boolean;
  renaming: boolean;
  nameDraft: string;
  onRename: () => void;
  onNameChange: (v: string) => void;
  onSaveName: () => void;
  onCancelRename: () => void;
  onRollback: () => void;
  aChecked: boolean;
  bChecked: boolean;
  onToggleA: () => void;
  onToggleB: () => void;
}) {
  return (
    <tr
      style={{
        borderBottom: "1px solid var(--color-border)",
        background: active ? "rgba(37, 99, 235, 0.08)" : undefined,
      }}
    >
      <td className="mono px-2 py-2">
        {renaming ? (
          <input
            autoFocus
            value={nameDraft}
            onChange={(e) => onNameChange(e.target.value)}
            onBlur={onSaveName}
            onKeyDown={(e) => {
              if (e.key === "Enter") onSaveName();
              if (e.key === "Escape") onCancelRename();
            }}
            className="mono text-xs"
          />
        ) : (
          <button className="mono hover:underline" onClick={onRename}>
            {s.name}
          </button>
        )}
      </td>
      <td className="px-2 py-2">
        {s.label && <Badge tone={s.label === "SPLIT ORIGIN" ? "warning" : "accent"}>{s.label}</Badge>}
      </td>
      <td className="mono px-2 py-2" style={{ color: "var(--color-text-secondary)" }}>
        {s.operation ?? "—"}
      </td>
      <td className="mono px-2 py-2">
        {s.row_count ?? "—"} × {s.col_count ?? "—"}
      </td>
      <td className="mono px-2 py-2" style={{ color: "var(--color-text-secondary)" }}>
        {new Date(s.created_at).toLocaleTimeString()}
      </td>
      <td className="px-2 py-2">
        <label className="sans text-[10px] flex items-center gap-1">
          <input type="checkbox" checked={aChecked} onChange={onToggleA} /> A
        </label>
        <label className="sans text-[10px] flex items-center gap-1">
          <input type="checkbox" checked={bChecked} onChange={onToggleB} /> B
        </label>
      </td>
      <td className="px-2 py-2 text-right">
        <Button variant="ghost" onClick={onRollback}>
          Rollback
        </Button>
      </td>
    </tr>
  );
}
