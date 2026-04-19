"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { useAppStore } from "@/store/useAppStore";
import { Toolbar } from "@/components/toolbar/Toolbar";
import { DataViewer } from "@/components/viewer/DataViewer";
import { FloatingPanel } from "@/components/panel/FloatingPanel";
import { ColumnSidebar } from "@/components/viewer/ColumnSidebar";
import { SECTIONS } from "@/types";

export default function ProjectPage() {
  const params = useParams();
  const router = useRouter();
  const projectId = String(params.id);

  const {
    setProject,
    setSnapshots,
    activeSnapshotId,
    setViewerData,
    activeSection,
    setActiveSection,
    sectionStatus,
    panelPinned,
    setInspectReport,
    setSectionStatus,
    selectedColumn,
  } = useAppStore();

  const [menuOpen, setMenuOpen] = useState(true);

  // Load project + snapshots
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

  // Whenever active snapshot changes: fetch preview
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

  // Auto-run Section 1 on project open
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
      <Toolbar menuOpen={menuOpen} setMenuOpen={setMenuOpen} />
      <div className="flex flex-1 min-h-0">
        {menuOpen && (
          <aside
            className="w-56 shrink-0 border-r overflow-y-auto"
            style={{ borderColor: "var(--color-border)", background: "var(--color-bg-secondary)" }}
          >
            <div
              className="px-3 py-2 text-[11px] uppercase tracking-wider sans"
              style={{ color: "var(--color-text-secondary)" }}
            >
              Sections
            </div>
            {SECTIONS.map((s) => (
              <button
                key={s.id}
                onClick={() => setActiveSection(s.id)}
                className={`section-row ${activeSection === s.id ? "active" : ""}`}
              >
                <StatusDot status={sectionStatus[s.id]} />
                <span className="sans text-xs">
                  <span
                    className="mono mr-1"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    {String(s.id).padStart(2, "0")}
                  </span>
                  {s.name}
                </span>
              </button>
            ))}
          </aside>
        )}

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
          {panelPinned ? (
            <aside
              className="w-[420px] shrink-0 border-l overflow-y-auto"
              style={{ borderColor: "var(--color-border)", background: "var(--color-bg)" }}
            >
              <FloatingPanel pinned />
            </aside>
          ) : (
            <FloatingPanel pinned={false} />
          )}
        </main>
      </div>
    </div>
  );
}

function StatusDot({ status }: { status: "not_started" | "in_progress" | "complete" }) {
  if (status === "complete")
    return <span className="inline-block w-2 h-2 rounded-full" style={{ background: "var(--color-success)" }} />;
  if (status === "in_progress")
    return <span className="inline-block w-2 h-2 rounded-full" style={{ background: "var(--color-warning)" }} />;
  return (
    <span
      className="inline-block w-2 h-2 rounded-full border"
      style={{ borderColor: "var(--color-border)" }}
    />
  );
}
