"use client";

import { useAppStore } from "@/store/useAppStore";

export function usePanel() {
  const { panelOpen, setPanelOpen, activeSection, setActiveSection } = useAppStore();
  return { panelOpen, setPanelOpen, activeSection, setActiveSection };
}
