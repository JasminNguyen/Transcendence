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
 * @param props.containerClassName - Optional CSS class override for the wrapper `<div>`.
 * @returns A styled table container with header, body rows, and fallback states.
 */
export default function FlexibleTable<T>({
  columns,
  rows,
  rowKey,
  title,
  loading = false,
  error,
  emptyState = "No rows to display.",
  tableClassName = "w-full table-auto",
  containerClassName = "w-full max-w-4xl bg-white rounded-xl shadow-md p-6",
}: FlexibleTableProps<T>) {
  const colSpan = Math.max(columns.length, 1);

  return (
    <div className={containerClassName}>
      {title ? <h2 className="text-2xl font-bold mb-4">{title}</h2> : null}

      <table className={tableClassName}>
        <thead>
          <tr>
            {columns.map((column) => (
              <th
                key={column.id}
                className={[
                  "px-4 py-2 text-left text-gray-600",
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
              <td className="px-4 py-2 border-t text-gray-500" colSpan={colSpan}>
                Loading...
              </td>
            </tr>
          )}

          {!loading && error && (
            <tr>
              <td className="px-4 py-2 border-t text-red-600" colSpan={colSpan}>
                {error}
              </td>
            </tr>
          )}

          {!loading && !error && rows.length === 0 && (
            <tr>
              <td className="px-4 py-2 border-t text-gray-500" colSpan={colSpan}>
                {emptyState}
              </td>
            </tr>
          )}

          {!loading && !error &&
            rows.map((row, index) => (
              <tr key={rowKey(row, index)}>
                {columns.map((column) => (
                  <td
                    key={column.id}
                    className={[
                      "px-4 py-2 border-t",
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
  );
}
