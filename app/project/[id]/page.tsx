"use client";

import { useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { useAppStore } from "@/store/useAppStore";
import { Toolbar } from "@/components/toolbar/Toolbar";
import { DataViewer } from "@/components/viewer/DataViewer";
import { FloatingPanel } from "@/components/panel/FloatingPanel";
import { ColumnSidebar } from "@/components/viewer/ColumnSidebar";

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
    selectedColumn,
    panelOpen,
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

  return (
    <div className="flex flex-col h-screen">
      <Toolbar />
      <div className="flex flex-1 min-h-0">
        <main
          className="flex-1 flex min-h-0 relative"
          style={{ background: "var(--color-bg)" }}
        >
          <div className="flex-1 min-w-0 flex flex-col">
            <DataViewer />
          </div>
          {selectedColumn && (
            <aside
              className="w-80 shrink-0 border-l overflow-y-auto"
              style={{ borderColor: "var(--color-border)", background: "var(--color-bg-secondary)" }}
            >
              <ColumnSidebar />
            </aside>
          )}
          {panelOpen && <FloatingPanel />}
        </main>
      </div>
    </div>
  );
}
