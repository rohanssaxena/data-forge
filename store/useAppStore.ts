"use client";

import { create } from "zustand";
import type { Snapshot, InspectReport } from "@/lib/supabase/types";
import type { SectionId, SectionStatus, Theme, InvalidCase, OutlierRule } from "@/types";

type HighlightMap = {
  invalidCells?: Record<number, string[]>;
  outlierCells?: Record<number, string[]>;
  outlierRows?: number[];
  invalidRows?: number[];
  featureColumns?: string[];
};

type ColumnReviewStatus = "not_started" | "in_progress";

export type CellAlignH = "left" | "center" | "right";
export type CellAlignV = "top" | "middle" | "bottom";

export type ViewerAppearance = {
  fontSize: number;
  padX: number;
  padY: number;
  gridlineColor: string | null;
  valueColor: string | null;
  alignH: CellAlignH;
  alignV: CellAlignV;
  panelPct: number;
};

export const DEFAULT_VIEWER_APPEARANCE: ViewerAppearance = {
  fontSize: 13,
  padX: 16,
  padY: 13,
  gridlineColor: null,
  valueColor: null,
  alignH: "left",
  alignV: "middle",
  panelPct: 50,
};

export type SelectedCell = { rowId: string; column: string };

type AppState = {
  // theme
  theme: Theme;
  setTheme: (t: Theme) => void;
  toggleTheme: () => void;

  // project
  projectId: string | null;
  projectName: string | null;
  activeSnapshotId: string | null;
  snapshots: Snapshot[];
  setProject: (payload: { id: string; name: string; activeSnapshotId: string | null }) => void;
  setSnapshots: (s: Snapshot[]) => void;
  setActiveSnapshotId: (id: string) => void;

  // data preview in viewer
  viewerColumns: string[];
  viewerRows: Record<string, any>[];
  viewerRowCount: number;
  setViewerData: (d: { columns: string[]; rows: Record<string, any>[]; row_count: number }) => void;

  // undo/redo (snapshot-id history)
  historyPast: string[];
  historyFuture: string[];
  pushHistory: (id: string) => void;
  undo: () => string | null;
  redo: () => string | null;

  // sections
  activeSection: SectionId;
  setActiveSection: (s: SectionId) => void;
  sectionStatus: Record<SectionId, SectionStatus>;
  setSectionStatus: (s: SectionId, v: SectionStatus) => void;

  // Section 1 — inspect report & per-column review status
  inspectReport: InspectReport | null;
  setInspectReport: (r: InspectReport | null) => void;
  columnReview: Record<string, ColumnReviewStatus>;
  setColumnReview: (column: string, status: ColumnReviewStatus) => void;

  // Section 2 — invalid-data cases keyed by id
  invalidCases: InvalidCase[];
  setInvalidCases: (c: InvalidCase[]) => void;
  upsertInvalidCase: (c: InvalidCase) => void;
  removeInvalidCase: (id: string) => void;

  // Section 3 — outlier rules
  outlierRules: OutlierRule[];
  setOutlierRules: (r: OutlierRule[]) => void;
  upsertOutlierRule: (r: OutlierRule) => void;
  removeOutlierRule: (id: string) => void;

  // Panel visibility (legacy — panel is now always visible; kept for compatibility)
  panelOpen: boolean;
  setPanelOpen: (v: boolean) => void;

  // Viewer appearance (persisted per project)
  viewerAppearance: ViewerAppearance;
  setViewerAppearance: (patch: Partial<ViewerAppearance>) => void;
  replaceViewerAppearance: (next: ViewerAppearance) => void;

  // Last-clicked cell in the data viewer (for row/col/cell highlighting
  // and the toolbar's "go to selected cell" button).
  selectedCell: SelectedCell | null;
  setSelectedCell: (c: SelectedCell | null) => void;

  // Column sidebar
  selectedColumn: string | null;
  setSelectedColumn: (c: string | null) => void;

  // cell/row highlights driven by sections
  highlights: HighlightMap;
  setHighlights: (h: HighlightMap) => void;

  // split lineage
  splitOriginId: string | null;
  trainSnapshotId: string | null;
  testSnapshotId: string | null;
  setSplit: (origin: string, train: string, test: string) => void;
};

const initialSectionStatus: Record<SectionId, SectionStatus> = {
  1: "not_started",
  2: "not_started",
  3: "not_started",
  4: "not_started",
  5: "not_started",
  6: "not_started",
  7: "not_started",
  8: "not_started",
  9: "not_started",
};

export const useAppStore = create<AppState>((set, get) => ({
  theme: "dark",
  setTheme: (t) => {
    set({ theme: t });
    if (typeof document !== "undefined") {
      document.documentElement.setAttribute("data-theme", t);
      try { localStorage.setItem("dataforge_theme", t); } catch {}
    }
  },
  toggleTheme: () => {
    const next = get().theme === "dark" ? "light" : "dark";
    get().setTheme(next);
  },

  projectId: null,
  projectName: null,
  activeSnapshotId: null,
  snapshots: [],
  setProject: ({ id, name, activeSnapshotId }) =>
    set({ projectId: id, projectName: name, activeSnapshotId }),
  setSnapshots: (s) => set({ snapshots: s }),
  setActiveSnapshotId: (id) => {
    const prev = get().activeSnapshotId;
    if (prev && prev !== id) {
      const past = [...get().historyPast, prev];
      set({ historyPast: past, historyFuture: [] });
    }
    set({ activeSnapshotId: id });
  },

  viewerColumns: [],
  viewerRows: [],
  viewerRowCount: 0,
  setViewerData: ({ columns, rows, row_count }) =>
    set({ viewerColumns: columns, viewerRows: rows, viewerRowCount: row_count }),

  historyPast: [],
  historyFuture: [],
  pushHistory: (id) => set({ historyPast: [...get().historyPast, id], historyFuture: [] }),
  undo: () => {
    const past = [...get().historyPast];
    if (past.length === 0) return null;
    const prev = past.pop()!;
    const current = get().activeSnapshotId;
    set({
      historyPast: past,
      historyFuture: current ? [current, ...get().historyFuture] : get().historyFuture,
      activeSnapshotId: prev,
    });
    return prev;
  },
  redo: () => {
    const fut = [...get().historyFuture];
    if (fut.length === 0) return null;
    const next = fut.shift()!;
    const current = get().activeSnapshotId;
    set({
      historyFuture: fut,
      historyPast: current ? [...get().historyPast, current] : get().historyPast,
      activeSnapshotId: next,
    });
    return next;
  },

  activeSection: 1,
  setActiveSection: (s) => set({ activeSection: s }),
  sectionStatus: initialSectionStatus,
  setSectionStatus: (s, v) =>
    set({ sectionStatus: { ...get().sectionStatus, [s]: v } }),

  inspectReport: null,
  setInspectReport: (r) => set({ inspectReport: r }),
  columnReview: {},
  setColumnReview: (column, status) =>
    set({ columnReview: { ...get().columnReview, [column]: status } }),

  invalidCases: [],
  setInvalidCases: (c) => set({ invalidCases: c }),
  upsertInvalidCase: (c) => {
    const existing = get().invalidCases;
    const idx = existing.findIndex((x) => x.id === c.id);
    if (idx === -1) set({ invalidCases: [...existing, c] });
    else {
      const next = [...existing];
      next[idx] = c;
      set({ invalidCases: next });
    }
  },
  removeInvalidCase: (id) =>
    set({ invalidCases: get().invalidCases.filter((c) => c.id !== id) }),

  outlierRules: [],
  setOutlierRules: (r) => set({ outlierRules: r }),
  upsertOutlierRule: (r) => {
    const existing = get().outlierRules;
    const idx = existing.findIndex((x) => x.id === r.id);
    if (idx === -1) set({ outlierRules: [...existing, r] });
    else {
      const next = [...existing];
      next[idx] = r;
      set({ outlierRules: next });
    }
  },
  removeOutlierRule: (id) =>
    set({ outlierRules: get().outlierRules.filter((r) => r.id !== id) }),

  panelOpen: true,
  setPanelOpen: (v) => set({ panelOpen: v }),

  viewerAppearance: DEFAULT_VIEWER_APPEARANCE,
  setViewerAppearance: (patch) =>
    set({ viewerAppearance: { ...get().viewerAppearance, ...patch } }),
  replaceViewerAppearance: (next) => set({ viewerAppearance: next }),

  selectedCell: null,
  setSelectedCell: (c) => set({ selectedCell: c }),

  selectedColumn: null,
  setSelectedColumn: (c) => set({ selectedColumn: c }),

  highlights: {},
  setHighlights: (h) => set({ highlights: h }),

  splitOriginId: null,
  trainSnapshotId: null,
  testSnapshotId: null,
  setSplit: (origin, train, test) =>
    set({ splitOriginId: origin, trainSnapshotId: train, testSnapshotId: test }),
}));
