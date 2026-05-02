"use client";

import Link from "next/link";
import {
  ChevronLeft,
  Moon,
  Redo2,
  Sun,
  Undo2,
  Camera,
  GitBranch,
  ScrollText,
  FileText,
  PanelRightOpen,
  PanelRightClose,
} from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Tooltip } from "@/components/ui/Tooltip";
import { useAppStore } from "@/store/useAppStore";
import { api } from "@/lib/api";
import { SnapshotManager } from "./SnapshotManager";
import { LogViewer } from "./LogViewer";
import { PreprocessingReport } from "./PreprocessingReport";
import { ExportButton } from "./ExportButton";

export function Toolbar() {
  const {
    projectName,
    projectId,
    activeSnapshotId,
    snapshots,
    undo,
    redo,
    theme,
    toggleTheme,
    panelOpen,
    setPanelOpen,
  } = useAppStore();
  const [renaming, setRenaming] = useState(false);
  const [nameDraft, setNameDraft] = useState(projectName ?? "");
  const [snapMgrOpen, setSnapMgrOpen] = useState(false);
  const [logOpen, setLogOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);

  const active = snapshots.find((s) => s.id === activeSnapshotId);

  const saveName = async () => {
    if (!projectId || !nameDraft.trim()) {
      setRenaming(false);
      return;
    }
    await fetch(`/api/projects`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: projectId, name: nameDraft.trim() }),
    }).catch(() => {});
    useAppStore.setState({ projectName: nameDraft.trim() });
    setRenaming(false);
  };

  const quickSnapshot = async () => {
    // Quick snapshot: call inspect (no-op) just to bump lineage. For a true
    // snapshot we would add a FastAPI endpoint to duplicate; we call no-op
    // duplicate via engineer with identity expression on first numeric col.
    if (!activeSnapshotId) return;
    alert("Quick snapshots are created automatically after every operation.");
  };

  const doUndo = async () => {
    const prev = undo();
    if (prev && projectId) {
      await api.setActiveSnapshot(projectId, prev);
    }
  };
  const doRedo = async () => {
    const next = redo();
    if (next && projectId) {
      await api.setActiveSnapshot(projectId, next);
    }
  };

  return (
    <header
      className="flex items-center gap-2 px-3 py-2 border-b shrink-0"
      style={{ borderColor: "var(--color-border)", background: "var(--color-bg-secondary)" }}
    >
      <Link href="/" className="btn-icon" title="Back to projects">
        <ChevronLeft size={16} />
      </Link>

      <div className="flex items-center gap-2">
        {renaming ? (
          <input
            autoFocus
            value={nameDraft}
            onChange={(e) => setNameDraft(e.target.value)}
            onBlur={saveName}
            onKeyDown={(e) => {
              if (e.key === "Enter") saveName();
              if (e.key === "Escape") setRenaming(false);
            }}
            className="sans text-sm font-semibold"
            style={{ background: "var(--color-bg)", width: 220 }}
          />
        ) : (
          <button
            className="sans text-sm font-semibold hover:underline"
            onClick={() => {
              setNameDraft(projectName ?? "");
              setRenaming(true);
            }}
          >
            {projectName ?? "Untitled"}
          </button>
        )}
        <span style={{ color: "var(--color-text-secondary)" }}>/</span>
        <span className="mono text-xs" style={{ color: "var(--color-text-secondary)" }}>
          {active?.name ?? "—"}
        </span>
      </div>

      <div className="flex-1 flex justify-center">
        {active && (
          <div className="flex items-center gap-2">
            <Badge tone="accent" mono>
              {active.name}
            </Badge>
            {active.label && <Badge tone="warning">{active.label}</Badge>}
            {active.split_type && (
              <Badge tone={active.split_type === "train" ? "success" : "accent"}>
                {active.split_type.toUpperCase()}
              </Badge>
            )}
            <span
              className="mono text-xs"
              style={{ color: "var(--color-text-secondary)" }}
            >
              {active.row_count ?? "—"} × {active.col_count ?? "—"}
            </span>
          </div>
        )}
      </div>

      <div className="flex items-center gap-1">
        <Tooltip label="Undo">
          <Button variant="icon" onClick={doUndo}>
            <Undo2 size={16} />
          </Button>
        </Tooltip>
        <Tooltip label="Redo">
          <Button variant="icon" onClick={doRedo}>
            <Redo2 size={16} />
          </Button>
        </Tooltip>
        <Tooltip label="Quick snapshot">
          <Button variant="icon" onClick={quickSnapshot}>
            <Camera size={16} />
          </Button>
        </Tooltip>
        <Tooltip label="Snapshot manager">
          <Button variant="icon" onClick={() => setSnapMgrOpen(true)}>
            <GitBranch size={16} />
          </Button>
        </Tooltip>
        <Tooltip label="Log viewer">
          <Button variant="icon" onClick={() => setLogOpen(true)}>
            <ScrollText size={16} />
          </Button>
        </Tooltip>
        <Tooltip label="Preprocessing report">
          <Button variant="icon" onClick={() => setReportOpen(true)}>
            <FileText size={16} />
          </Button>
        </Tooltip>
        <ExportButton />
        <Tooltip label={panelOpen ? "Hide panel" : "Show panel"}>
          <Button variant="icon" onClick={() => setPanelOpen(!panelOpen)}>
            {panelOpen ? <PanelRightClose size={16} /> : <PanelRightOpen size={16} />}
          </Button>
        </Tooltip>
        <Tooltip label="Toggle theme">
          <Button variant="icon" onClick={toggleTheme}>
            {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
          </Button>
        </Tooltip>
      </div>

      <SnapshotManager open={snapMgrOpen} onClose={() => setSnapMgrOpen(false)} />
      <LogViewer open={logOpen} onClose={() => setLogOpen(false)} />
      <PreprocessingReport open={reportOpen} onClose={() => setReportOpen(false)} />
    </header>
  );
}
