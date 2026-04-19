import type { InspectReport, Snapshot } from "./supabase/types";

export type ApiResponse<T> = { ok: true; data: T } | { ok: false; error: string };

async function call<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`API ${res.status}: ${text}`);
  }
  return (await res.json()) as T;
}

export const api = {
  // Projects
  listProjects: () => call<{ projects: any[] }>("/api/projects"),
  createProject: (payload: { name: string; file_name: string; file_b64: string }) =>
    call<{ project: any; snapshot: Snapshot }>("/api/projects", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  deleteProject: (id: string) =>
    call<{ ok: true }>(`/api/projects?id=${id}`, { method: "DELETE" }),

  // Snapshots
  listSnapshots: (projectId: string) =>
    call<{ snapshots: Snapshot[] }>(`/api/snapshots?project_id=${projectId}`),
  renameSnapshot: (id: string, name: string) =>
    call<{ ok: true }>(`/api/snapshots`, {
      method: "PATCH",
      body: JSON.stringify({ id, name }),
    }),
  setActiveSnapshot: (project_id: string, snapshot_id: string) =>
    call<{ ok: true }>(`/api/snapshots`, {
      method: "POST",
      body: JSON.stringify({ project_id, snapshot_id, action: "set_active" }),
    }),

  // Snapshot data preview
  getSnapshotPreview: (snapshotId: string, limit = 2000) =>
    call<{ columns: string[]; rows: Record<string, any>[]; row_count: number }>(
      `/api/proxy/preview?snapshot_id=${snapshotId}&limit=${limit}`
    ),

  // FastAPI proxied sections
  inspect: (snapshot_id: string) =>
    call<{ report: InspectReport }>(`/api/proxy/inspect`, {
      method: "POST",
      body: JSON.stringify({ snapshot_id }),
    }),
  fixMissing: (payload: {
    snapshot_id: string;
    rules: Array<{
      column: string;
      invalid_values: string[];
      treat_nan_as_invalid: boolean;
      treat_empty_as_invalid: boolean;
      action: "drop" | "impute_mean" | "impute_median" | "impute_mode" | "fill";
      fill_value?: string | number | null;
    }>;
  }) =>
    call<{ snapshot: Snapshot; affected: Record<string, number> }>(
      `/api/proxy/missing`,
      { method: "POST", body: JSON.stringify(payload) }
    ),
  detectOutliers: (payload: {
    snapshot_id: string;
    column: string;
    method: "iqr" | "zscore" | "hard";
    z?: number;
    lower?: number | null;
    upper?: number | null;
  }) =>
    call<{ indices: number[]; values: number[]; stats: Record<string, number> }>(
      `/api/proxy/outliers/detect`,
      { method: "POST", body: JSON.stringify(payload) }
    ),
  resolveOutliers: (payload: {
    snapshot_id: string;
    column: string;
    indices: number[];
    action: "drop" | "cap" | "keep";
    lower?: number | null;
    upper?: number | null;
  }) =>
    call<{ snapshot: Snapshot }>(`/api/proxy/outliers/resolve`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  engineer: (payload: {
    snapshot_id: string;
    new_column: string;
    expression: string;
  }) =>
    call<{ snapshot: Snapshot }>(`/api/proxy/engineer`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  bin: (payload: {
    snapshot_id: string;
    source_column: string;
    new_column: string;
    edges: number[];
    labels: string[];
  }) =>
    call<{ snapshot: Snapshot }>(`/api/proxy/engineer/bin`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  dateExtract: (payload: {
    snapshot_id: string;
    column: string;
    parts: string[];
  }) =>
    call<{ snapshot: Snapshot }>(`/api/proxy/engineer/date`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  encode: (payload: {
    snapshot_id: string;
    column: string;
    method: "onehot" | "label" | "target";
    order?: string[];
    target_column?: string;
  }) =>
    call<{ snapshot: Snapshot; mapping: Record<string, any> }>(
      `/api/proxy/encode`,
      { method: "POST", body: JSON.stringify(payload) }
    ),
  split: (payload: {
    snapshot_id: string;
    ratio: number;
    stratify?: string | null;
    seed: number;
    kfold?: number | null;
  }) =>
    call<{ origin: Snapshot; train: Snapshot; test: Snapshot }>(
      `/api/proxy/split`,
      { method: "POST", body: JSON.stringify(payload) }
    ),
  correlations: (payload: { snapshot_id: string; threshold: number }) =>
    call<{
      columns: string[];
      matrix: number[][];
      flagged: Array<{ a: string; b: string; value: number }>;
    }>(`/api/proxy/relationships`, { method: "POST", body: JSON.stringify(payload) }),
  scatter: (payload: { snapshot_id: string; x: string; y: string }) =>
    call<{ points: Array<{ x: number; y: number }> }>(`/api/proxy/relationships/scatter`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  scale: (payload: {
    train_snapshot_id: string;
    test_snapshot_id?: string | null;
    method: "standard" | "minmax" | "robust";
    columns: string[];
  }) =>
    call<{ train: Snapshot; test?: Snapshot | null }>(`/api/proxy/scale`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  pca: (payload: {
    train_snapshot_id: string;
    test_snapshot_id?: string | null;
    variance?: number | null;
    n_components?: number | null;
  }) =>
    call<{
      train: Snapshot;
      test?: Snapshot | null;
      explained: number[];
      cumulative: number[];
    }>(`/api/proxy/pca`, { method: "POST", body: JSON.stringify(payload) }),
  exportData: (payload: {
    snapshot_ids: string[];
    format: "csv" | "xlsx" | "zip";
  }) =>
    fetch(`/api/export`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }),

  listLogs: (projectId: string) =>
    call<{ logs: any[] }>(`/api/proxy/logs?project_id=${projectId}`),

  diffSnapshots: (a: string, b: string) =>
    call<{
      rows_added: number;
      rows_dropped: number;
      cols_added: string[];
      cols_dropped: string[];
      cells_modified: number;
      sample_changed: any[];
    }>(`/api/proxy/snapshots/diff?a=${a}&b=${b}`),
};
