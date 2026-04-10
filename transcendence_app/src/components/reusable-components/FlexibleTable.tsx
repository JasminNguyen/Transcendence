import type { ReactNode } from "react";

export type FlexibleTableColumn<T> = {
  id: string;
  header: ReactNode;
  renderCell: (row: T) => ReactNode;
  headerClassName?: string;
  cellClassName?: string;
};

export interface FlexibleTableProps<T> {
  columns: FlexibleTableColumn<T>[];
  rows: T[];
  rowKey: (row: T, index: number) => string | number;
  title?: ReactNode;
  loading?: boolean;
  error?: ReactNode;
  emptyState?: ReactNode;
  tableClassName?: string;
  /**
   * Optional class override for the scroll wrapper around the table.
   *
   * This is useful when a page wants to tune horizontal scrolling behavior
   * without replacing the shared table markup.
   */
  tableWrapperClassName?: string;
  containerClassName?: string;
}

/**
 * Renders a reusable, data-driven table with dynamic columns and per-cell render logic.
 *
 * How it works:
 * - Column definitions (`columns`) control header labels and how each row value is rendered.
 * - Row entries (`rows`) are iterated once per table row.
 * - For each row, `renderCell` is called for every column, enabling text, badges, buttons, or links.
 * - `loading`, `error`, and empty states are handled in a shared, consistent table body layout.
 * - On narrow screens, the table sits inside a horizontal scroll wrapper so dense multi-column
 *   layouts remain usable without collapsing the page layout.
 *
 * This component is useful when different pages or user roles need different table structures
 * (for example user-browser vs friends-page) without duplicating markup.
 *
 * @typeParam T - Shape of a single row object.
 * @param props - Table configuration and data.
 * @param props.columns - Ordered column definitions (header + cell renderer).
 * @param props.rows - Row data to display.
 * @param props.rowKey - Stable key resolver for each row.
 * @param props.title - Optional heading rendered above the table.
 * @param props.loading - When true, shows a loading row and hides data rows.
 * @param props.error - Optional error content shown when not loading.
 * @param props.emptyState - Content shown when no rows are available and there is no error.
 * @param props.tableClassName - Optional CSS class override for the `<table>` element.
 * @param props.tableWrapperClassName - Optional CSS class override for the scroll wrapper around the table.
 * @param props.containerClassName - Optional CSS class override for the wrapper `<div>`.
 * @returns A styled table container with responsive overflow handling, header, body rows, and fallback states.
 */
export default function FlexibleTable<T>({
  columns,
  rows,
  rowKey,
  title,
  loading = false,
  error,
  emptyState = "No rows to display.",
  tableClassName = "min-w-[720px] w-full table-fixed",
  tableWrapperClassName = "w-full overflow-x-auto",
  containerClassName = "w-full rounded-xl bg-white p-4 shadow-md sm:p-6",
}: FlexibleTableProps<T>) {
  const colSpan = Math.max(columns.length, 1);

  return (
    <div className={containerClassName}>
      {title ? <h2 className="mb-4 text-xl font-bold sm:text-2xl">{title}</h2> : null}

      <div className={tableWrapperClassName}>
        <table className={tableClassName}>
          <thead className="border-b border-slate-200">
            <tr>
              {columns.map((column) => (
                <th
                  key={column.id}
                  className={[
                    "px-4 py-3 text-left text-sm font-semibold text-gray-600",
                    column.headerClassName ?? "",
                  ]
                    .filter(Boolean)
                    .join(" ")}
                >
                  {column.header}
                </th>
              ))}
            </tr>
          </thead>

          <tbody>
            {loading && (
              <tr>
                <td className="border-t px-4 py-3 text-sm text-gray-500" colSpan={colSpan}>
                  Loading...
                </td>
              </tr>
            )}

            {!loading && error && (
              <tr>
                <td className="border-t px-4 py-3 text-sm text-red-600" colSpan={colSpan}>
                  {error}
                </td>
              </tr>
            )}

            {!loading && !error && rows.length === 0 && (
              <tr>
                <td className="border-t px-4 py-3 text-sm text-gray-500" colSpan={colSpan}>
                  {emptyState}
                </td>
              </tr>
            )}

            {!loading &&
              !error &&
              rows.map((row, index) => (
                <tr key={rowKey(row, index)}>
                  {columns.map((column) => (
                    <td
                      key={column.id}
                      className={[
                        "border-t px-4 py-3 align-top text-sm",
                        column.cellClassName ?? "",
                      ]
                        .filter(Boolean)
                        .join(" ")}
                    >
                      {column.renderCell(row)}
                    </td>
                  ))}
                </tr>
              ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
