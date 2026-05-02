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
  Search,
} from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Tooltip } from "@/components/ui/Tooltip";
import { useAppStore } from "@/store/useAppStore";
import { api } from "@/lib/api";
import { SnapshotManager } from "./SnapshotManager";
import { LogViewer } from "./LogViewer";
import { PreprocessingReport } from "./PreprocessingReport";
import { ExportButton } from "./ExportButton";

export function Toolbar() {
  const {
    projectId,
    undo,
    redo,
    theme,
    toggleTheme,
    activeSnapshotId,
  } = useAppStore();
  const [snapMgrOpen, setSnapMgrOpen] = useState(false);
  const [logOpen, setLogOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [commandQuery, setCommandQuery] = useState("");

  const quickSnapshot = async () => {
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
      className="flex items-center gap-2 px-3 py-2 border-b shrink-0 sans"
      style={{
        borderColor: "var(--color-border)",
        background: "var(--color-bg-secondary)",
      }}
    >
      <Link href="/" className="btn-icon shrink-0" title="Back to projects">
        <ChevronLeft size={16} />
      </Link>

      <div className="flex-1 flex justify-center min-w-0 px-2">
        <div className="toolbar-search sans w-[25vw] min-w-[12rem] max-w-[480px] shrink-0">
          <Search
            size={14}
            className="toolbar-search-icon"
            aria-hidden="true"
          />
          <input
            type="text"
            value={commandQuery}
            onChange={(e) => setCommandQuery(e.target.value)}
            placeholder="What would you like to do?"
            aria-label="Command search"
            className="toolbar-search-input sans"
          />
        </div>
      </div>

      <div className="flex items-center gap-1 shrink-0">
        <Tooltip label="Undo">
          <Button variant="icon" onClick={doUndo} aria-label="Undo">
            <Undo2 size={16} />
          </Button>
        </Tooltip>
        <Tooltip label="Redo">
          <Button variant="icon" onClick={doRedo} aria-label="Redo">
            <Redo2 size={16} />
          </Button>
        </Tooltip>
        <Tooltip label="Quick snapshot">
          <Button variant="icon" onClick={quickSnapshot} aria-label="Quick snapshot">
            <Camera size={16} />
          </Button>
        </Tooltip>
        <Tooltip label="Snapshot manager">
          <Button
            variant="icon"
            onClick={() => setSnapMgrOpen(true)}
            aria-label="Snapshot manager"
          >
            <GitBranch size={16} />
          </Button>
        </Tooltip>
        <Tooltip label="Log viewer">
          <Button
            variant="icon"
            onClick={() => setLogOpen(true)}
            aria-label="Log viewer"
          >
            <ScrollText size={16} />
          </Button>
        </Tooltip>
        <Tooltip label="Preprocessing report">
          <Button
            variant="icon"
            onClick={() => setReportOpen(true)}
            aria-label="Preprocessing report"
          >
            <FileText size={16} />
          </Button>
        </Tooltip>
        <ExportButton />
        <Tooltip label="Toggle theme">
          <Button variant="icon" onClick={toggleTheme} aria-label="Toggle theme">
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
