export type Project = {
  id: string;
  name: string;
  created_at: string;
  updated_at: string;
  active_snapshot_id: string | null;
};

export type Snapshot = {
  id: string;
  project_id: string;
  name: string;
  label: string | null;
  operation: string | null;
  storage_path: string;
  parent_snapshot_id: string | null;
  split_type: "train" | "test" | null;
  row_count: number | null;
  col_count: number | null;
  created_at: string;
};

export type LogEntry = {
  id: string;
  project_id: string;
  snapshot_before_id: string | null;
  snapshot_after_id: string | null;
  section: number | null;
  operation: string | null;
  parameters: Record<string, unknown> | null;
  columns_affected: string[] | null;
  created_at: string;
};

export type ColumnInfo = {
  name: string;
  dtype: string;
  kind: "numerical" | "categorical" | "datetime" | "boolean" | "other";
  null_count: number;
  unique_count: number;
  min?: number | string | null;
  max?: number | string | null;
  mean?: number | null;
  median?: number | null;
  std?: number | null;
  top_categories?: { value: string; count: number }[];
  date_format?: string | null;
};

export type InspectReport = {
  shape: [number, number];
  columns: ColumnInfo[];
};
