"use client";

import type { GridApi } from "ag-grid-community";

/**
 * Shared reference to the DataViewer's AG Grid API so components outside
 * of the viewer (e.g. the Toolbar's "go to selected cell" button) can
 * drive imperative grid actions without prop drilling.
 */
let gridApiRef: GridApi | null = null;

export const setViewerGridApi = (api: GridApi | null) => {
  gridApiRef = api;
};

export const getViewerGridApi = (): GridApi | null => gridApiRef;

export const goToCell = (rowId: string, column: string): boolean => {
  const api = gridApiRef;
  if (!api) return false;
  const rowNode = api.getRowNode(rowId);
  if (rowNode && rowNode.rowIndex != null) {
    api.ensureIndexVisible(rowNode.rowIndex, "middle");
  }
  try {
    api.ensureColumnVisible(column, "middle");
  } catch {
    return false;
  }
  return true;
};
