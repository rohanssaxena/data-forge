"use client";

import { useEffect, useRef, useState } from "react";
import {
  ALargeSmall,
  AlignCenter,
  AlignEndHorizontal,
  AlignHorizontalJustifyCenter,
  AlignLeft,
  AlignRight,
  AlignStartHorizontal,
  ArrowLeftRight,
  ArrowUpDown,
  Grid3x3,
  Minus,
  Plus,
  Type,
} from "lucide-react";
import { Tooltip } from "@/components/ui/Tooltip";
import {
  useAppStore,
  type CellAlignH,
  type CellAlignV,
} from "@/store/useAppStore";

/** Dark / neutral gridline colors only (20 presets). */
export const VIEWER_GRIDLINE_PALETTE: { name: string; hex: string }[] = [
  { name: "Veil", hex: "rgba(255,255,255,0.04)" },
  { name: "Mist", hex: "rgba(255,255,255,0.06)" },
  { name: "Haze", hex: "rgba(255,255,255,0.08)" },
  { name: "Vapor", hex: "rgba(255,255,255,0.10)" },
  { name: "Film", hex: "rgba(255,255,255,0.12)" },
  { name: "Veil+", hex: "rgba(255,255,255,0.14)" },
  { name: "Cloud", hex: "rgba(255,255,255,0.16)" },
  { name: "Ash", hex: "rgba(255,255,255,0.18)" },
  { name: "Grain", hex: "rgba(255,255,255,0.22)" },
  { name: "Border", hex: "#1f1f1f" },
  { name: "Onyx", hex: "#151515" },
  { name: "Coal", hex: "#121212" },
  { name: "Soot", hex: "#101010" },
  { name: "Pitch", hex: "#0e0e0e" },
  { name: "Void", hex: "#0c0c0c" },
  { name: "Ink", hex: "#0a0a0a" },
  { name: "Noir", hex: "#080808" },
  { name: "Shadow", hex: "#262626" },
  { name: "Graphite", hex: "#2a2a2a" },
  { name: "Iron", hex: "#333333" },
];

/** Text / value colors (20 presets) — muted and readable on dark grids. */
export const VIEWER_VALUE_COLOR_PALETTE: { name: string; hex: string }[] = [
  { name: "White 95", hex: "#f5f5f5" },
  { name: "White 90", hex: "#e5e5e5" },
  { name: "White 80", hex: "#d4d4d4" },
  { name: "White 70", hex: "#c4c4c4" },
  { name: "White 60", hex: "#a3a3a3" },
  { name: "Slate 300", hex: "#cbd5e1" },
  { name: "Slate 400", hex: "#94a3b8" },
  { name: "Zinc 400", hex: "#a1a1aa" },
  { name: "Neutral 400", hex: "#a3a3a3" },
  { name: "Stone 400", hex: "#a8a29e" },
  { name: "Gray 500", hex: "#737373" },
  { name: "Zinc 500", hex: "#71717a" },
  { name: "Cool 500", hex: "#64748b" },
  { name: "Blue gray", hex: "#9ca3af" },
  { name: "Ice", hex: "#e2e8f0" },
  { name: "Silver", hex: "#d1d5db" },
  { name: "Steel", hex: "#9ca3af" },
  { name: "Fog text", hex: "#b4b4b8" },
  { name: "Muted", hex: "#8b8b90" },
  { name: "Dim", hex: "#6b6b70" },
];

const FONT_MIN = 9;
const FONT_MAX = 24;
const PAD_X_MIN = 0;
const PAD_X_MAX = 48;
const PAD_Y_MIN = 0;
const PAD_Y_MAX = 32;

function NumberStepper({
  label,
  icon,
  value,
  onChange,
  min,
  max,
}: {
  label: string;
  icon: React.ReactNode;
  value: number;
  onChange: (n: number) => void;
  min: number;
  max: number;
}) {
  const [draft, setDraft] = useState(String(value));
  useEffect(() => {
    setDraft(String(value));
  }, [value]);

  const clamp = (n: number) => Math.min(max, Math.max(min, Math.round(n)));
  const commit = (raw: string) => {
    const parsed = Number(raw);
    if (Number.isFinite(parsed)) onChange(clamp(parsed));
    else setDraft(String(value));
  };

  return (
    <Tooltip label={label}>
      <div className="viewer-ctrl-group" aria-label={label}>
        <span className="viewer-ctrl-icon">{icon}</span>
        <button
          type="button"
          className="viewer-stepper-btn"
          onClick={() => onChange(clamp(value - 1))}
          disabled={value <= min}
          aria-label={`Decrease ${label}`}
        >
          <Minus size={11} />
        </button>
        <input
          type="number"
          className="viewer-stepper-input mono"
          value={draft}
          min={min}
          max={max}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={(e) => commit(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              commit((e.target as HTMLInputElement).value);
              (e.target as HTMLInputElement).blur();
            } else if (e.key === "Escape") {
              setDraft(String(value));
              (e.target as HTMLInputElement).blur();
            }
          }}
        />
        <button
          type="button"
          className="viewer-stepper-btn"
          onClick={() => onChange(clamp(value + 1))}
          disabled={value >= max}
          aria-label={`Increase ${label}`}
        >
          <Plus size={11} />
        </button>
      </div>
    </Tooltip>
  );
}

function ColorDropdown({
  label,
  icon,
  value,
  palette,
  onChange,
}: {
  label: string;
  icon: React.ReactNode;
  value: string | null;
  palette: { name: string; hex: string }[];
  onChange: (next: string | null) => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener("click", onDocClick);
    return () => window.removeEventListener("click", onDocClick);
  }, []);

  const current = value && palette.find((c) => c.hex === value)?.name;

  return (
    <div ref={ref} className="relative inline-flex">
      <Tooltip label={label}>
        <button
          type="button"
          className="viewer-color-trigger"
          onClick={() => setOpen((v) => !v)}
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-label={label}
        >
          <span className="viewer-ctrl-icon" style={{ width: 14, height: 14 }}>
            {icon}
          </span>
          <span
            className={`viewer-color-swatch${value ? "" : " is-default"}`}
            style={value ? { background: value } : undefined}
          />
        </button>
      </Tooltip>
      {open && (
        <div
          className="panel-surface absolute right-0 top-full mt-1 z-40"
          role="listbox"
        >
          <div className="viewer-color-menu">
            <button
              type="button"
              className={`viewer-color-option${value === null ? " is-selected" : ""}`}
              role="option"
              aria-selected={value === null}
              onClick={() => {
                onChange(null);
                setOpen(false);
              }}
            >
              <span className="viewer-color-swatch is-default" />
              <span>Default</span>
            </button>
            {palette.map((c) => {
              const selected = value === c.hex;
              return (
                <button
                  key={c.hex}
                  type="button"
                  role="option"
                  aria-selected={selected}
                  className={`viewer-color-option${selected ? " is-selected" : ""}`}
                  onClick={() => {
                    onChange(c.hex);
                    setOpen(false);
                  }}
                  title={`${c.name} (${c.hex})`}
                >
                  <span
                    className="viewer-color-swatch"
                    style={{ background: c.hex }}
                  />
                  <span>{c.name}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

function AlignToggle<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { id: T; icon: React.ReactNode; label: string }[];
  onChange: (next: T) => void;
}) {
  return (
    <div
      className="viewer-align-group sans"
      role="group"
      aria-label={label}
    >
      {options.map((opt) => (
        <Tooltip key={opt.id} label={opt.label}>
          <button
            type="button"
            className={`viewer-align-btn${value === opt.id ? " is-active" : ""}`}
            onClick={() => onChange(opt.id)}
            aria-pressed={value === opt.id}
            aria-label={opt.label}
          >
            {opt.icon}
          </button>
        </Tooltip>
      ))}
    </div>
  );
}

const HORIZONTAL_OPTIONS: {
  id: CellAlignH;
  icon: React.ReactNode;
  label: string;
}[] = [
  { id: "left", icon: <AlignLeft size={13} />, label: "Align left" },
  { id: "center", icon: <AlignCenter size={13} />, label: "Align center" },
  { id: "right", icon: <AlignRight size={13} />, label: "Align right" },
];

const VERTICAL_OPTIONS: {
  id: CellAlignV;
  icon: React.ReactNode;
  label: string;
}[] = [
  { id: "top", icon: <AlignStartHorizontal size={13} />, label: "Align top" },
  {
    id: "middle",
    icon: <AlignHorizontalJustifyCenter size={13} />,
    label: "Align middle",
  },
  {
    id: "bottom",
    icon: <AlignEndHorizontal size={13} />,
    label: "Align bottom",
  },
];

export function ViewerAppearanceControls() {
  const { viewerAppearance, setViewerAppearance } = useAppStore();

  return (
    <div className="flex items-center gap-1.5 sans">
      <NumberStepper
        label="Font size"
        icon={<ALargeSmall size={13} />}
        value={viewerAppearance.fontSize}
        min={FONT_MIN}
        max={FONT_MAX}
        onChange={(n) => setViewerAppearance({ fontSize: n })}
      />
      <NumberStepper
        label="Horizontal cell padding"
        icon={<ArrowLeftRight size={13} />}
        value={viewerAppearance.padX}
        min={PAD_X_MIN}
        max={PAD_X_MAX}
        onChange={(n) => setViewerAppearance({ padX: n })}
      />
      <NumberStepper
        label="Vertical cell padding"
        icon={<ArrowUpDown size={13} />}
        value={viewerAppearance.padY}
        min={PAD_Y_MIN}
        max={PAD_Y_MAX}
        onChange={(n) => setViewerAppearance({ padY: n })}
      />
      <AlignToggle<CellAlignH>
        label="Horizontal alignment"
        value={viewerAppearance.alignH}
        options={HORIZONTAL_OPTIONS}
        onChange={(next) => setViewerAppearance({ alignH: next })}
      />
      <AlignToggle<CellAlignV>
        label="Vertical alignment"
        value={viewerAppearance.alignV}
        options={VERTICAL_OPTIONS}
        onChange={(next) => setViewerAppearance({ alignV: next })}
      />
      <ColorDropdown
        label="Gridline color"
        icon={<Grid3x3 size={13} />}
        palette={VIEWER_GRIDLINE_PALETTE}
        value={viewerAppearance.gridlineColor}
        onChange={(next) => setViewerAppearance({ gridlineColor: next })}
      />
      <ColorDropdown
        label="Data value color"
        icon={<Type size={13} />}
        palette={VIEWER_VALUE_COLOR_PALETTE}
        value={viewerAppearance.valueColor}
        onChange={(next) => setViewerAppearance({ valueColor: next })}
      />
    </div>
  );
}
