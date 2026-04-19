"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, LayoutGrid, List, Sun, Moon, Trash2 } from "lucide-react";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { Badge } from "@/components/ui/Badge";
import { Tooltip } from "@/components/ui/Tooltip";
import { useAppStore } from "@/store/useAppStore";

type ProjectCard = {
  id: string;
  name: string;
  created_at: string;
  updated_at: string;
  active_snapshot_id: string | null;
  latest_snapshot: {
    row_count: number | null;
    col_count: number | null;
    name: string;
  } | null;
};

export default function Home() {
  const router = useRouter();
  const [view, setView] = useState<"grid" | "list">("grid");
  const [projects, setProjects] = useState<ProjectCard[]>([]);
  const [open, setOpen] = useState(false);
  const theme = useAppStore((s) => s.theme);
  const toggleTheme = useAppStore((s) => s.toggleTheme);

  const refresh = async () => {
    const res = await api.listProjects();
    setProjects(res.projects as ProjectCard[]);
  };
  useEffect(() => {
    refresh().catch((e) => console.error(e));
  }, []);

  return (
    <div className="min-h-screen flex flex-col">
      <header
        className="flex items-center justify-between px-6 py-3 border-b"
        style={{ borderColor: "var(--color-border)" }}
      >
        <div className="flex items-center gap-3">
          <div
            className="w-7 h-7 rounded flex items-center justify-center mono font-bold"
            style={{ background: "var(--color-accent)", color: "white" }}
          >
            D
          </div>
          <h1 className="text-lg font-semibold sans">DataForge</h1>
          <span className="mono text-xs" style={{ color: "var(--color-text-secondary)" }}>
            ML dataset prep
          </span>
        </div>
        <div className="flex items-center gap-2">
          <div
            className="flex items-center rounded border overflow-hidden"
            style={{ borderColor: "var(--color-border)" }}
          >
            <button
              className="btn-icon"
              style={{ color: view === "grid" ? "var(--color-accent)" : undefined }}
              onClick={() => setView("grid")}
              aria-label="Grid view"
            >
              <LayoutGrid size={16} />
            </button>
            <button
              className="btn-icon"
              style={{ color: view === "list" ? "var(--color-accent)" : undefined }}
              onClick={() => setView("list")}
              aria-label="List view"
            >
              <List size={16} />
            </button>
          </div>
          <Tooltip label="Toggle theme">
            <Button variant="icon" onClick={toggleTheme}>
              {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
            </Button>
          </Tooltip>
          <Button variant="primary" onClick={() => setOpen(true)}>
            <Plus size={14} /> New Project
          </Button>
        </div>
      </header>

      <main className="flex-1 p-6">
        {projects.length === 0 ? (
          <div
            className="flex flex-col items-center justify-center h-96 rounded-lg border border-dashed"
            style={{ borderColor: "var(--color-border)" }}
          >
            <p className="sans text-sm" style={{ color: "var(--color-text-secondary)" }}>
              No projects yet
            </p>
            <Button variant="primary" className="mt-4" onClick={() => setOpen(true)}>
              <Plus size={14} /> Create one
            </Button>
          </div>
        ) : view === "grid" ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {projects.map((p) => (
              <ProjectCardView key={p.id} p={p} onOpen={() => router.push(`/project/${p.id}`)} onDeleted={refresh} />
            ))}
          </div>
        ) : (
          <div className="panel-surface overflow-hidden">
            <table className="w-full text-sm">
              <thead
                className="sans text-xs uppercase tracking-wide"
                style={{ color: "var(--color-text-secondary)" }}
              >
                <tr style={{ borderBottom: "1px solid var(--color-border)" }}>
                  <th className="text-left px-4 py-2">Name</th>
                  <th className="text-left px-4 py-2">Shape</th>
                  <th className="text-left px-4 py-2">Last modified</th>
                  <th className="px-4 py-2"></th>
                </tr>
              </thead>
              <tbody>
                {projects.map((p) => (
                  <tr
                    key={p.id}
                    className="cursor-pointer hover:bg-bg-secondary"
                    onClick={() => router.push(`/project/${p.id}`)}
                    style={{ borderBottom: "1px solid var(--color-border)" }}
                  >
                    <td className="sans px-4 py-2 font-medium">{p.name}</td>
                    <td className="mono px-4 py-2">
                      {p.latest_snapshot?.row_count ?? "—"} × {p.latest_snapshot?.col_count ?? "—"}
                    </td>
                    <td className="mono px-4 py-2" style={{ color: "var(--color-text-secondary)" }}>
                      {new Date(p.updated_at).toLocaleString()}
                    </td>
                    <td className="px-4 py-2 text-right">
                      <button
                        className="btn-icon"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (confirm(`Delete project "${p.name}"?`)) {
                            api.deleteProject(p.id).then(refresh);
                          }
                        }}
                      >
                        <Trash2 size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>

      <CreateProjectModal
        open={open}
        onClose={() => setOpen(false)}
        onCreated={(id) => {
          setOpen(false);
          router.push(`/project/${id}`);
        }}
      />
    </div>
  );
}

function ProjectCardView({
  p,
  onOpen,
  onDeleted,
}: {
  p: ProjectCard;
  onOpen: () => void;
  onDeleted: () => void;
}) {
  return (
    <div
      className="panel-surface p-4 cursor-pointer hover:shadow-lg transition-shadow"
      onClick={onOpen}
    >
      <div className="flex items-start justify-between">
        <div>
          <h3 className="sans font-semibold text-sm">{p.name}</h3>
          <p className="mono text-xs mt-0.5" style={{ color: "var(--color-text-secondary)" }}>
            {new Date(p.created_at).toLocaleDateString()}
          </p>
        </div>
        <button
          className="btn-icon"
          onClick={(e) => {
            e.stopPropagation();
            if (confirm(`Delete project "${p.name}"?`)) {
              api.deleteProject(p.id).then(onDeleted);
            }
          }}
        >
          <Trash2 size={14} />
        </button>
      </div>
      <div className="flex items-center gap-2 mt-3">
        <Badge tone="accent" mono>
          {p.latest_snapshot?.row_count ?? "—"} × {p.latest_snapshot?.col_count ?? "—"}
        </Badge>
        <Badge mono>{p.latest_snapshot?.name ?? "v1"}</Badge>
      </div>
      <div
        className="mt-4 h-16 rounded mono text-[10px] p-2 overflow-hidden"
        style={{
          background: "var(--color-bg-secondary)",
          color: "var(--color-text-secondary)",
          lineHeight: "12px",
        }}
      >
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i}>
            {"▯ ".repeat(8)}
          </div>
        ))}
      </div>
    </div>
  );
}

function CreateProjectModal({
  open,
  onClose,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  onCreated: (id: string) => void;
}) {
  const [name, setName] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const submit = async () => {
    if (!name.trim() || !file) {
      setErr("Name and file required");
      return;
    }
    setBusy(true);
    setErr(null);
    try {
      const buf = await file.arrayBuffer();
      const bytes = new Uint8Array(buf);
      let binary = "";
      const chunkSize = 0x8000;
      for (let i = 0; i < bytes.length; i += chunkSize) {
        binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
      }
      const b64 = btoa(binary);
      const res = await api.createProject({ name, file_name: file.name, file_b64: b64 });
      onCreated(res.project.id);
    } catch (e: any) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Create Project">
      <div className="space-y-3">
        <div>
          <label>Project name</label>
          <input
            className="w-full mt-1"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Customer churn Q3"
          />
        </div>
        <div>
          <label>Dataset (CSV or XLSX)</label>
          <input
            className="w-full mt-1"
            type="file"
            accept=".csv,.xlsx,.xls"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          />
        </div>
        {err && (
          <p className="text-xs sans" style={{ color: "var(--color-danger)" }}>
            {err}
          </p>
        )}
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" onClick={submit} disabled={busy}>
            {busy ? "Creating..." : "Create"}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
