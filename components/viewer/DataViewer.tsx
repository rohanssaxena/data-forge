"use client";

import { useMemo, useRef, useState, useEffect } from "react";
import { AgGridReact } from "ag-grid-react";
import type { ColDef, GridApi } from "ag-grid-community";
import { useAppStore } from "@/store/useAppStore";
import { Search, X } from "lucide-react";

export function DataViewer() {
  const {
    viewerColumns,
    viewerRows,
    viewerRowCount,
    setSelectedColumn,
    selectedColumn,
    activeSection,
    highlights,
  } = useAppStore();

  const gridRef = useRef<AgGridReact>(null);
  const [quickFilter, setQuickFilter] = useState("");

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
      const isSelected = selectedColumn === c;
      const isFeatureHighlighted =
        activeSection === 7 && highlights.featureColumns?.includes(c);
      return {
        field: c,
        headerName: c,
        resizable: true,
        sortable: true,
        filter: true,
        pinned: i === 0 ? "left" : undefined,
        headerClass: isSelected || isFeatureHighlighted ? "ag-header-selected" : undefined,
        cellClass: (p) => {
          const classes: string[] = [];
          const ri = p.data?.__row;
          if (activeSection === 2) {
            if (highlights.invalidCells?.[ri]?.includes(c)) classes.push("cell-invalid");
          }
          if (activeSection === 3) {
            if (highlights.outlierCells?.[ri]?.includes(c)) classes.push("cell-outlier");
          }
          if (isFeatureHighlighted) classes.push("row-selected-feature");
          return classes.join(" ");
        },
      };
    });
    return [first, ...rest];
  }, [viewerColumns, selectedColumn, activeSection, highlights]);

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

  return (
    <div className="flex flex-col h-full">
      <div
        className="flex items-center gap-2 px-3 py-1.5 border-b"
        style={{ borderColor: "var(--color-border)" }}
      >
        <div className="relative flex-1 max-w-xs">
          <Search
            size={14}
            className="absolute left-2 top-1/2 -translate-y-1/2"
            style={{ color: "var(--color-text-secondary)" }}
          />
          <input
            value={quickFilter}
            onChange={(e) => setQuickFilter(e.target.value)}
            placeholder="Search rows..."
            className="w-full pl-7 pr-7"
          />
          {quickFilter && (
            <button
              className="absolute right-1 top-1/2 -translate-y-1/2 btn-icon"
              onClick={() => setQuickFilter("")}
            >
              <X size={12} />
            </button>
          )}
        </div>
        <span className="mono text-xs" style={{ color: "var(--color-text-secondary)" }}>
          {viewerRowCount.toLocaleString()} rows × {viewerColumns.length} cols
          {viewerRows.length < viewerRowCount
            ? ` (showing first ${viewerRows.length})`
            : ""}
        </span>
      </div>
      <div className="flex-1 ag-theme-dataforge" style={{ minHeight: 0 }}>
        <AgGridReact
          ref={gridRef}
          rowData={viewerRows}
          columnDefs={columnDefs}
          defaultColDef={defaultColDef}
          getRowClass={getRowClass}
          animateRows={false}
          rowSelection="multiple"
          onColumnHeaderClicked={(e) => {
            const f = e.column.getColId();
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
