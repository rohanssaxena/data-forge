"use client";

import { useEffect } from "react";
import { api } from "@/lib/api";
import { useAppStore } from "@/store/useAppStore";

export function useProject(projectId: string) {
  const { setProject, setSnapshots } = useAppStore();
  useEffect(() => {
    (async () => {
      const [projects, snaps] = await Promise.all([
        fetch("/api/projects").then((r) => r.json()),
        api.listSnapshots(projectId),
      ]);
      const project = (projects.projects as any[]).find((p) => p.id === projectId);
      if (project) {
        setProject({
          id: project.id,
          name: project.name,
          activeSnapshotId: project.active_snapshot_id,
        });
      }
      setSnapshots(snaps.snapshots);
    })();
  }, [projectId, setProject, setSnapshots]);
}
