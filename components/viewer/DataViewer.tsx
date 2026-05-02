"use client";

import { useMemo, useRef, useState, useEffect } from "react";
import { AgGridReact } from "ag-grid-react";
import type { ColDef, CellClickedEvent } from "ag-grid-community";
import { useAppStore } from "@/store/useAppStore";
import { Search, X } from "lucide-react";
import { ViewerAppearanceControls } from "./ViewerAppearanceControls";
import { setViewerGridApi } from "@/lib/viewerControls";

export function DataViewer() {
  const {
    viewerColumns,
    viewerRows,
    viewerRowCount,
    setSelectedColumn,
    selectedColumn,
    selectedCell,
    setSelectedCell,
    activeSection,
    highlights,
    viewerAppearance,
  } = useAppStore();

  const gridRef = useRef<AgGridReact>(null);
  const [quickFilter, setQuickFilter] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const searchPopoverRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const { fontSize, padX, padY, gridlineColor, valueColor, alignH, alignV } =
    viewerAppearance;
  const rowHeight = useMemo(
    () => Math.max(20, Math.round(fontSize * 1.4 + padY * 2)),
    [fontSize, padY],
  );

  const columnDefs = useMemo<ColDef[]>(() => {
    const first: ColDef = {
      headerName: "#",
      field: "__row",
      pinned: "left",
      width: 72,
      cellClass: "mono",
      valueFormatter: (p) => String(p.value),
      sortable: true,
    };
    const rest: ColDef[] = viewerColumns.map((c, i) => {
      const isColSelected = selectedColumn === c || selectedCell?.column === c;
      const isFeatureHighlighted =
        activeSection === 7 && highlights.featureColumns?.includes(c);
      return {
        field: c,
        headerName: c,
        resizable: true,
        sortable: true,
        filter: true,
        pinned: i === 0 ? "left" : undefined,
        headerClass:
          isColSelected || isFeatureHighlighted ? "ag-header-col-selected" : undefined,
        cellClass: (p) => {
          const classes: string[] = [];
          const ri = p.data?.__row;
          const rowId = String(ri);
          if (activeSection === 2) {
            if (highlights.invalidCells?.[ri]?.includes(c)) classes.push("cell-invalid");
          }
          if (activeSection === 3) {
            if (highlights.outlierCells?.[ri]?.includes(c)) classes.push("cell-outlier");
          }
          if (isFeatureHighlighted) classes.push("row-selected-feature");

          const colMatch = selectedCell?.column === c;
          const rowMatch = selectedCell?.rowId === rowId;
          if (colMatch && rowMatch) classes.push("cell-cell-selected");
          else if (colMatch) classes.push("col-cell-selected");
          else if (rowMatch) classes.push("row-cell-selected");

          return classes.join(" ");
        },
      };
    });
    return [first, ...rest];
  }, [viewerColumns, selectedColumn, selectedCell, activeSection, highlights]);

  const getRowClass = (params: any) => {
    const ri = params.data?.__row;
    const classes: string[] = [];
    if (activeSection === 2 && highlights.invalidRows?.includes(ri)) classes.push("row-invalid");
    if (activeSection === 3 && highlights.outlierRows?.includes(ri)) classes.push("row-outlier");
    return classes.join(" ");
  };

  const defaultColDef: ColDef = {
    resizable: true,
    sortable: true,
    filter: true,
    minWidth: 90,
  };

  useEffect(() => {
    gridRef.current?.api?.setGridOption("quickFilterText", quickFilter);
  }, [quickFilter]);

  useEffect(() => {
    const api = gridRef.current?.api;
    if (!api) return;
    api.setGridOption("rowHeight", rowHeight);
    api.resetRowHeights();
  }, [rowHeight]);

  // Force cells to repaint so cellClass (selection highlights) updates.
  useEffect(() => {
    gridRef.current?.api?.refreshCells({ force: true });
  }, [selectedCell, selectedColumn]);

  // Close the search popover on outside click / escape.
  useEffect(() => {
    if (!searchOpen) return;
    const onDocClick = (e: MouseEvent) => {
      if (!searchPopoverRef.current?.contains(e.target as Node)) {
        setSearchOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSearchOpen(false);
    };
    window.addEventListener("mousedown", onDocClick);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("mousedown", onDocClick);
      window.removeEventListener("keydown", onKey);
    };
  }, [searchOpen]);

  useEffect(() => {
    if (searchOpen) {
      queueMicrotask(() => searchInputRef.current?.focus());
    }
  }, [searchOpen]);

  useEffect(() => {
    return () => setViewerGridApi(null);
  }, []);

  const handleCellClicked = (ev: CellClickedEvent) => {
    const field = ev.column.getColId();
    if (field === "__row" || ev.data == null) return;
    const rowId = String(ev.data.__row);
    setSelectedCell({ rowId, column: field });
    setSelectedColumn(field);
  };

  const gridStyle = useMemo(() => {
    const style: React.CSSProperties & Record<string, string | number> = {
      minHeight: 0,
      ["--viewer-font-size"]: `${fontSize}px`,
      ["--viewer-pad-x"]: `${padX}px`,
      ["--viewer-row-height"]: `${rowHeight}px`,
    };
    if (gridlineColor) {
      style["--viewer-gridline-color"] = gridlineColor;
    }
    if (valueColor) {
      style["--viewer-value-color"] = valueColor;
    }
    return style;
  }, [fontSize, padX, rowHeight, gridlineColor, valueColor]);

  return (
    <div className="flex flex-col h-full">
      <div
        className="flex items-center gap-2 px-3 py-1.5 border-b sans"
        style={{ borderColor: "var(--color-border)" }}
      >
        <div ref={searchPopoverRef} className="relative">
          <button
            type="button"
            className={`btn-icon sans${searchOpen || quickFilter ? " is-active" : ""}`}
            onClick={() => setSearchOpen((v) => !v)}
            aria-label="Search rows"
            aria-expanded={searchOpen}
            title="Search rows"
          >
            <Search size={14} />
          </button>
          {searchOpen && (
            <div
              className="panel-surface absolute left-0 top-full mt-1 z-40 p-1 sans"
              style={{ minWidth: 260 }}
            >
              <div className="relative">
                <Search
                  size={13}
                  className="absolute left-2 top-1/2 -translate-y-1/2"
                  style={{ color: "var(--color-text-secondary)" }}
                />
                <input
                  ref={searchInputRef}
                  value={quickFilter}
                  onChange={(e) => setQuickFilter(e.target.value)}
                  placeholder="Search rows..."
                  className="w-full pl-7 pr-7 sans"
                />
                {quickFilter && (
                  <button
                    type="button"
                    className="absolute right-1 top-1/2 -translate-y-1/2 btn-icon"
                    onClick={() => setQuickFilter("")}
                    aria-label="Clear search"
                  >
                    <X size={12} />
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
        <ViewerAppearanceControls />
        <span
          className="sans text-xs ml-auto"
          style={{ color: "var(--color-text-secondary)" }}
        >
          {viewerRowCount.toLocaleString()} rows × {viewerColumns.length} cols
          {viewerRows.length < viewerRowCount
            ? ` (showing first ${viewerRows.length})`
            : ""}
        </span>
      </div>
      <div
        className="flex-1 ag-theme-dataforge viewer-fade-right"
        style={gridStyle}
        data-align-h={alignH}
        data-align-v={alignV}
      >
        <AgGridReact
          ref={gridRef}
          rowData={viewerRows}
          columnDefs={columnDefs}
          defaultColDef={defaultColDef}
          getRowClass={getRowClass}
          rowHeight={rowHeight}
          animateRows={false}
          rowSelection="multiple"
          suppressRowClickSelection
          onGridReady={(e) => setViewerGridApi(e.api)}
          onCellClicked={handleCellClicked}
          onColumnHeaderClicked={(e) => {
            const col = e.column as { getColId?: () => string } | null;
            if (!col?.getColId) return;
            const f = col.getColId();
            if (f === "__row") return;
            setSelectedColumn(f);
          }}
          suppressCellFocus={false}
          getRowId={(params) => String(params.data.__row)}
        />
      </div>
    </div>
  );
}
