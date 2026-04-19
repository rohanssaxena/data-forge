"use client";

import { useAppStore } from "@/store/useAppStore";

export function usePanel() {
  const { panelPinned, setPanelPinned, activeSection, setActiveSection } = useAppStore();
  return { panelPinned, setPanelPinned, activeSection, setActiveSection };
}
