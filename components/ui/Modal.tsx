"use client";

import { ReactNode, useEffect } from "react";

export function Modal({
  open,
  onClose,
  title,
  children,
  width = 520,
}: {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: ReactNode;
  width?: number;
}) {
  useEffect(() => {
    const onEsc = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    if (open) window.addEventListener("keydown", onEsc);
    return () => window.removeEventListener("keydown", onEsc);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center"
      style={{ background: "rgba(0,0,0,0.55)" }}
      onClick={onClose}
    >
      <div
        className="panel-surface flex flex-col"
        style={{ width, maxHeight: "90vh" }}
        onClick={(e) => e.stopPropagation()}
      >
        {title && (
          <div
            className="flex items-center justify-between px-4 py-3 border-b sans"
            style={{ borderColor: "var(--color-border)" }}
          >
            <h3 className="text-sm font-semibold">{title}</h3>
            <button className="btn-icon" onClick={onClose} aria-label="Close">
              ×
            </button>
          </div>
        )}
        <div className="p-4 overflow-auto">{children}</div>
      </div>
    </div>
  );
}
