"use client";

import { useEffect } from "react";
import { useAppStore } from "@/store/useAppStore";

export function ThemeInit() {
  const setTheme = useAppStore((s) => s.setTheme);
  useEffect(() => {
    try {
      const saved = (localStorage.getItem("dataforge_theme") as "dark" | "light" | null) || "dark";
      setTheme(saved);
    } catch {
      setTheme("dark");
    }
  }, [setTheme]);
  return null;
}
