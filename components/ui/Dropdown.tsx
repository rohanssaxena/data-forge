"use client";

import { ReactNode, useEffect, useRef, useState } from "react";

export function Dropdown({
  trigger,
  children,
  align = "left",
}: {
  trigger: ReactNode;
  children: (close: () => void) => ReactNode;
  align?: "left" | "right";
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener("click", onClick);
    return () => window.removeEventListener("click", onClick);
  }, []);
  return (
    <div ref={ref} className="relative inline-block">
      <span onClick={() => setOpen((v) => !v)}>{trigger}</span>
      {open && (
        <div
          className="panel-surface absolute mt-1 min-w-[200px] p-1 z-40"
          style={{ [align]: 0 } as any}
        >
          {children(() => setOpen(false))}
        </div>
      )}
    </div>
  );
}
