import type { Metadata } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import "./globals.css";
import "ag-grid-community/styles/ag-grid.css";
import { ThemeInit } from "@/components/ui/ThemeInit";

export const metadata: Metadata = {
  title: "DataForge",
  description: "ML dataset preparation workbench",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning className={`${GeistSans.variable} ${GeistMono.variable}`}>
      <body className="min-h-screen bg-bg text-text-primary">
        <ThemeInit />
        {children}
      </body>
    </html>
  );
}
