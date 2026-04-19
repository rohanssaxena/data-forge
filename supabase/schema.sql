-- DataForge Supabase schema
-- Run this in the Supabase SQL editor for your project.

create extension if not exists "pgcrypto";

-- Projects
create table if not exists projects (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  active_snapshot_id uuid
);

-- Snapshots
create table if not exists snapshots (
  id uuid primary key default gen_random_uuid(),
  project_id uuid references projects(id) on delete cascade,
  name text not null,
  label text,
  operation text,
  storage_path text not null,
  parent_snapshot_id uuid,
  split_type text check (split_type is null or split_type in ('train','test')),
  row_count int,
  col_count int,
  created_at timestamptz default now()
);
create index if not exists snapshots_project_idx on snapshots(project_id, created_at desc);

-- Logs
create table if not exists logs (
  id uuid primary key default gen_random_uuid(),
  project_id uuid references projects(id) on delete cascade,
  snapshot_before_id uuid,
  snapshot_after_id uuid,
  section int,
  operation text,
  parameters jsonb,
  columns_affected text[],
  created_at timestamptz default now()
);
create index if not exists logs_project_idx on logs(project_id, created_at desc);

-- Storage bucket (create in dashboard or via SQL)
-- Note: in Supabase you usually create buckets via the dashboard or JS client.
insert into storage.buckets (id, name, public)
values ('dataforge', 'dataforge', false)
on conflict (id) do nothing;
