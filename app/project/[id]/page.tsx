"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { api } from "@/lib/api";
import {
  DEFAULT_VIEWER_APPEARANCE,
  useAppStore,
  type ViewerAppearance,
} from "@/store/useAppStore";
import { Toolbar } from "@/components/toolbar/Toolbar";
import { DataViewer } from "@/components/viewer/DataViewer";
import { FloatingPanel } from "@/components/panel/FloatingPanel";

const MIN_PCT = 25;
const MAX_PCT = 75;

const appearanceStorageKey = (projectId: string) =>
  `dataforge_viewer_appearance_${projectId}`;

const ALIGN_H = new Set(["left", "center", "right"]);
const ALIGN_V = new Set(["top", "middle", "bottom"]);

const clampAppearance = (raw: Partial<ViewerAppearance>): ViewerAppearance => {
  const merged = { ...DEFAULT_VIEWER_APPEARANCE, ...raw };
  return {
    fontSize: Math.min(28, Math.max(8, Math.round(merged.fontSize))),
    padX: Math.min(64, Math.max(0, Math.round(merged.padX))),
    padY: Math.min(40, Math.max(0, Math.round(merged.padY))),
    gridlineColor: merged.gridlineColor ?? null,
    valueColor: merged.valueColor ?? null,
    alignH: ALIGN_H.has(merged.alignH)
      ? merged.alignH
      : DEFAULT_VIEWER_APPEARANCE.alignH,
    alignV: ALIGN_V.has(merged.alignV)
      ? merged.alignV
      : DEFAULT_VIEWER_APPEARANCE.alignV,
    panelPct: Math.min(MAX_PCT, Math.max(MIN_PCT, merged.panelPct)),
  };
};

export default function ProjectPage() {
  const params = useParams();
  const router = useRouter();
  const projectId = String(params.id);

  const {
    setProject,
    setSnapshots,
    activeSnapshotId,
    setViewerData,
    setInspectReport,
    setSectionStatus,
    viewerAppearance,
    replaceViewerAppearance,
    setViewerAppearance,
    setSelectedCell,
  } = useAppStore();

  useEffect(() => {
    (async () => {
      try {
        const snap = await api.listSnapshots(projectId);
        setSnapshots(snap.snapshots);
        const res = await fetch(`/api/projects`).then((r) => r.json());
        const project = (res.projects as any[]).find((p) => p.id === projectId);
        if (!project) {
          router.push("/");
          return;
        }
        setProject({
          id: project.id,
          name: project.name,
          activeSnapshotId: project.active_snapshot_id,
        });
      } catch (e) {
        console.error(e);
      }
    })();
  }, [projectId, router, setProject, setSnapshots]);

  useEffect(() => {
    if (!activeSnapshotId) return;
    (async () => {
      try {
        const preview = await api.getSnapshotPreview(activeSnapshotId);
        setViewerData(preview);
      } catch (e) {
        console.error(e);
      }
    })();
  }, [activeSnapshotId, setViewerData]);

  useEffect(() => {
    if (!activeSnapshotId) return;
    (async () => {
      try {
        setSectionStatus(1, "in_progress");
        const r = await api.inspect(activeSnapshotId);
        setInspectReport(r.report);
        setSectionStatus(1, "complete");
      } catch (e) {
        console.error(e);
      }
    })();
  }, [activeSnapshotId, setInspectReport, setSectionStatus]);

  // Per-project persistence of viewer appearance.
  const hydratedProjectRef = useRef<string | null>(null);
  useEffect(() => {
    if (!projectId) return;
    try {
      const raw = localStorage.getItem(appearanceStorageKey(projectId));
      if (raw) {
        replaceViewerAppearance(clampAppearance(JSON.parse(raw)));
      } else {
        replaceViewerAppearance(DEFAULT_VIEWER_APPEARANCE);
      }
    } catch {
      replaceViewerAppearance(DEFAULT_VIEWER_APPEARANCE);
    }
    hydratedProjectRef.current = projectId;
    setSelectedCell(null);
  }, [projectId, replaceViewerAppearance, setSelectedCell]);

  useEffect(() => {
    if (!projectId || hydratedProjectRef.current !== projectId) return;
    try {
      localStorage.setItem(
        appearanceStorageKey(projectId),
        JSON.stringify(viewerAppearance),
      );
    } catch {}
  }, [projectId, viewerAppearance]);

  const splitRef = useRef<HTMLDivElement>(null);
  const [dragging, setDragging] = useState(false);

  const onDragStart = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    setDragging(true);
  }, []);

  useEffect(() => {
    if (!dragging) return;
    const onMove = (e: MouseEvent) => {
      const container = splitRef.current;
      if (!container) return;
      const rect = container.getBoundingClientRect();
      const relative = (e.clientX - rect.left) / rect.width;
      const dataPct = Math.min(
        MAX_PCT,
        Math.max(MIN_PCT, Math.round(relative * 100)),
      );
      const panelPct = 100 - dataPct;
      setViewerAppearance({ panelPct });
    };
    const onUp = () => setDragging(false);
    const prevCursor = document.body.style.cursor;
    const prevSelect = document.body.style.userSelect;
    document.body.style.cursor = "col-resize";
    document.body.style.userSelect = "none";
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
    return () => {
      document.body.style.cursor = prevCursor;
      document.body.style.userSelect = prevSelect;
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };
  }, [dragging, setViewerAppearance]);

  const panelPct = viewerAppearance.panelPct;
  const dataPct = 100 - panelPct;

  return (
    <div className="flex flex-col h-screen">
      <Toolbar />
      <div
        ref={splitRef}
        className="flex flex-1 min-h-0"
        style={{ background: "var(--color-bg)" }}
      >
        <div
          className="min-w-0 flex flex-col"
          style={{ width: `${dataPct}%` }}
        >
          <DataViewer />
        </div>
        <div
          role="separator"
          aria-orientation="vertical"
          className={`split-divider${dragging ? " is-dragging" : ""}`}
          onMouseDown={onDragStart}
          title="Drag to resize"
        />
        <div className="min-w-0" style={{ width: `${panelPct}%` }}>
          <FloatingPanel />
        </div>
      </div>
    </div>
  );
}
