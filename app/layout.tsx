import type { Metadata } from "next";
import "./globals.css";
import "ag-grid-community/styles/ag-grid.css";
import { ThemeInit } from "@/components/ui/ThemeInit";

export const metadata: Metadata = {
  title: "DataForge",
  description: "ML dataset preparation workbench",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <ThemeInit />
        {children}
      </body>
    </html>
  );
}
