"use client";

import { useEffect } from "react";
import { api } from "@/lib/api";
import { useAppStore } from "@/store/useAppStore";

export function useSnapshotPreview() {
  const { activeSnapshotId, setViewerData } = useAppStore();
  useEffect(() => {
    if (!activeSnapshotId) return;
    api
      .getSnapshotPreview(activeSnapshotId)
      .then(setViewerData)
      .catch((e) => console.error(e));
  }, [activeSnapshotId, setViewerData]);
}
