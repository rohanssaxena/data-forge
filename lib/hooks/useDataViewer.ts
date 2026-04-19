"use client";

import { useAppStore } from "@/store/useAppStore";

export function useDataViewer() {
  return useAppStore((s) => ({
    columns: s.viewerColumns,
    rows: s.viewerRows,
    rowCount: s.viewerRowCount,
    selectedColumn: s.selectedColumn,
    setSelectedColumn: s.setSelectedColumn,
  }));
}
