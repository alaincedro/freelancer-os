import { useMemo, useState, type ReactNode } from "react";

export type DataTableColumn<T> = {
  key: string;
  label: string;
  getValue: (row: T) => string | number | null | undefined;
  render?: (row: T) => ReactNode;
  searchable?: boolean;
  sortable?: boolean;
};

type DataTableProps<T> = {
  rows: T[];
  columns: DataTableColumn<T>[];
  getRowKey: (row: T) => string | number;
  searchPlaceholder?: string;
  emptyMessage?: string;
  ariaLabel: string;
};

export function DataTable<T>({
  rows,
  columns,
  getRowKey,
  searchPlaceholder = "Search records…",
  emptyMessage = "No records match this view.",
  ariaLabel,
}: DataTableProps<T>) {
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<{ key: string; direction: "asc" | "desc" }>({
    key: columns[0]?.key || "",
    direction: "asc",
  });
  const [hidden, setHidden] = useState<string[]>([]);
  const [density, setDensity] = useState<"compact" | "comfortable">("comfortable");

  const visibleColumns = columns.filter((column) => !hidden.includes(column.key));
  const filteredRows = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase();
    const filtered = rows.filter((row) =>
      !needle || columns.some((column) => {
        if (column.searchable === false) return false;
        return String(column.getValue(row) ?? "").toLocaleLowerCase().includes(needle);
      }),
    );
    const activeColumn = columns.find((column) => column.key === sort.key);
    if (!activeColumn || activeColumn.sortable === false) return filtered;
    return [...filtered].sort((a, b) => {
      const left = activeColumn.getValue(a);
      const right = activeColumn.getValue(b);
      const comparison = typeof left === "number" && typeof right === "number"
        ? left - right
        : String(left ?? "").localeCompare(String(right ?? ""), undefined, { numeric: true, sensitivity: "base" });
      return sort.direction === "asc" ? comparison : -comparison;
    });
  }, [columns, query, rows, sort]);

  return (
    <section className="min-w-0" aria-label={ariaLabel}>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <label className="min-w-[12rem] flex-1">
          <span className="sr-only">Search {ariaLabel.toLocaleLowerCase()}</span>
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={searchPlaceholder}
            className="fos-field"
            type="search"
          />
        </label>
        <details className="relative">
          <summary className="cursor-pointer list-none rounded-lg border border-[#E2E1DC] px-3 py-2 text-xs font-semibold text-[#475569] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2">
            Columns
          </summary>
          <div className="absolute right-0 z-20 mt-2 max-h-64 w-52 overflow-y-auto rounded-xl border border-[#E2E1DC] bg-white p-3 shadow-xl">
            {columns.map((column) => (
              <label key={column.key} className="flex items-center gap-2 py-1.5 text-xs text-[#475569]">
                <input
                  type="checkbox"
                  checked={!hidden.includes(column.key)}
                  onChange={(event) => setHidden((current) =>
                    event.target.checked
                      ? current.filter((key) => key !== column.key)
                      : [...current, column.key],
                  )}
                />
                {column.label}
              </label>
            ))}
          </div>
        </details>
        <button
          type="button"
          onClick={() => setDensity((current) => current === "compact" ? "comfortable" : "compact")}
          className="rounded-lg border border-[#E2E1DC] px-3 py-2 text-xs font-semibold text-[#475569] hover:bg-[#F8F8F6]"
          aria-label={density === "compact" ? "Use comfortable row spacing" : "Use compact row spacing"}
        >
          {density === "compact" ? "Comfortable rows" : "Compact rows"}
        </button>
        <span className="ml-auto text-xs text-[#62635F]" aria-live="polite">
          {filteredRows.length} of {rows.length} records
        </span>
      </div>
      <div className="max-w-full overflow-x-auto rounded-xl border border-[#E2E1DC]">
        <table className="w-full min-w-[42rem] border-collapse text-left text-xs" aria-label={ariaLabel}>
          <thead className="sticky top-0 bg-[#F8F8F6] text-[#62635F]">
            <tr>
              {visibleColumns.map((column) => (
                <th key={column.key} scope="col" className="whitespace-nowrap border-b border-[#E2E1DC] px-3 py-3 font-semibold">
                  <button
                    type="button"
                    onClick={() => column.sortable === false ? undefined : setSort((current) => ({
                      key: column.key,
                      direction: current.key === column.key && current.direction === "asc" ? "desc" : "asc",
                    }))}
                    className="inline-flex items-center gap-1 text-left hover:text-[#047857] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
                    aria-label={column.sortable === false ? column.label : `Sort by ${column.label}`}
                  >
                    {column.label}
                    {sort.key === column.key ? <span aria-hidden="true">{sort.direction === "asc" ? "↑" : "↓"}</span> : null}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filteredRows.map((row) => (
              <tr key={getRowKey(row)} className="border-b border-[#EEEDE9] last:border-0 hover:bg-[#FAFAF8]">
                {visibleColumns.map((column) => (
                  <td key={column.key} className={`align-middle px-3 ${density === "compact" ? "py-2" : "py-3"} text-[#30332F]`}>
                    {column.render ? column.render(row) : String(column.getValue(row) ?? "—")}
                  </td>
                ))}
              </tr>
            ))}
            {!filteredRows.length && (
              <tr>
                <td colSpan={Math.max(1, visibleColumns.length)} className="px-4 py-10 text-center text-[#62635F]">
                  {emptyMessage}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
