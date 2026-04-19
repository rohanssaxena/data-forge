"use client";

export function CorrelationHeatmap({
  columns,
  matrix,
  threshold,
  onCellClick,
}: {
  columns: string[];
  matrix: number[][];
  threshold: number;
  onCellClick?: (a: string, b: string, value: number) => void;
}) {
  if (columns.length === 0) {
    return (
      <div className="sans text-xs p-4" style={{ color: "var(--color-text-secondary)" }}>
        Not enough numeric columns.
      </div>
    );
  }
  return (
    <div className="overflow-auto">
      <table className="mono text-[10px]">
        <thead>
          <tr>
            <th></th>
            {columns.map((c) => (
              <th
                key={c}
                className="px-1 py-1 text-left whitespace-nowrap"
                style={{ color: "var(--color-text-secondary)" }}
              >
                <div
                  style={{
                    transform: "rotate(-35deg)",
                    transformOrigin: "left bottom",
                    width: 16,
                    marginLeft: 14,
                  }}
                >
                  {c}
                </div>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {columns.map((r, i) => (
            <tr key={r}>
              <td
                className="pr-2 text-right whitespace-nowrap"
                style={{ color: "var(--color-text-secondary)" }}
              >
                {r}
              </td>
              {columns.map((c, j) => {
                const v = matrix[i]?.[j] ?? 0;
                const abs = Math.abs(v);
                const color = v > 0 ? "34, 197, 94" : "239, 68, 68";
                const flagged = abs >= threshold && i !== j;
                return (
                  <td
                    key={c}
                    onClick={() => flagged && onCellClick?.(r, c, v)}
                    style={{
                      width: 22,
                      height: 22,
                      background: `rgba(${color}, ${abs.toFixed(2)})`,
                      border: flagged ? "2px solid var(--color-warning)" : "1px solid transparent",
                      cursor: flagged ? "pointer" : "default",
                      textAlign: "center",
                      color: abs > 0.5 ? "white" : "var(--color-text-secondary)",
                    }}
                    title={`${r} vs ${c}: ${v.toFixed(3)}`}
                  >
                    {abs >= 0.5 ? v.toFixed(2) : ""}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
