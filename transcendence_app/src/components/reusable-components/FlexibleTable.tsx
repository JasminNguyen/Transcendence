import type { ReactNode } from "react";

export type FlexibleTableColumn<T> = {
  id: string;
  header: ReactNode;
  renderCell: (row: T) => ReactNode;
  mobileLabel?: ReactNode;
  renderMobileCell?: (row: T) => ReactNode;
  hideOnMobile?: boolean;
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
  responsiveMode?: "scroll" | "stack";
  tableClassName?: string;
  /**
   * Optional class override for the scroll wrapper around the table.
   *
   * This is useful when a page wants to tune horizontal scrolling behavior
   * without replacing the shared table markup.
   */
  tableWrapperClassName?: string;
  mobileCardClassName?: string;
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
 * - When `responsiveMode` is set to `"stack"`, the component renders row cards instead of a table.
 *   A parent component can choose the active mode based on viewport size or page-specific needs.
 * - Cell containers apply defensive wrapping (`overflow-wrap:anywhere` plus word breaks) so very
 *   long usernames/emails do not overlap neighboring content in either render mode.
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
 * @param props.responsiveMode - Controls whether this instance renders a table or stacked cards.
 * @param props.tableClassName - Optional CSS class override for the `<table>` element.
 * @param props.tableWrapperClassName - Optional CSS class override for the scroll wrapper around the table.
 * @param props.mobileCardClassName - Optional CSS class override for stacked mobile row cards.
 * @param props.containerClassName - Optional CSS class override for the wrapper `<div>`.
 * @returns A styled table container with responsive overflow handling, optional stacked mobile cards,
 * header, body rows, and fallback states.
 */
export default function FlexibleTable<T>({
  columns,
  rows,
  rowKey,
  title,
  loading = false,
  error,
  emptyState = "No rows to display.",
  responsiveMode = "scroll",
  tableClassName = "min-w-[720px] w-full table-fixed",
  tableWrapperClassName = "w-full overflow-x-auto",
  mobileCardClassName = "rounded-xl border border-slate-200 bg-white p-4 shadow-sm",
  containerClassName = "w-full rounded-xl bg-white p-4 shadow-md sm:p-6",
}: FlexibleTableProps<T>) {
  const colSpan = Math.max(columns.length, 1);
  const mobileColumns = columns.filter((column) => !column.hideOnMobile);

  const tableMarkup = (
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
                      "min-w-0 border-t px-4 py-3 align-top text-sm break-words [overflow-wrap:anywhere]",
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

  const cardMarkup = (
    <div className="space-y-4">
      {loading ? <div className={mobileCardClassName}>Loading...</div> : null}

      {!loading && error ? (
        <div className={[mobileCardClassName, "text-red-600"].join(" ")}>{error}</div>
      ) : null}

      {!loading && !error && rows.length === 0 ? (
        <div className={[mobileCardClassName, "text-gray-500"].join(" ")}>{emptyState}</div>
      ) : null}

      {!loading &&
        !error &&
        rows.map((row, index) => (
          <article key={rowKey(row, index)} className={mobileCardClassName}>
            <dl className="space-y-3">
              {mobileColumns.map((column) => (
                <div key={column.id} className="space-y-1">
                  <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    {column.mobileLabel ?? column.header}
                  </dt>
                  <dd
                    className={[
                      "min-w-0 text-sm text-slate-900 break-words [overflow-wrap:anywhere]",
                      column.cellClassName ?? "",
                    ]
                      .filter(Boolean)
                      .join(" ")}
                  >
                    {column.renderMobileCell
                      ? column.renderMobileCell(row)
                      : column.renderCell(row)}
                  </dd>
                </div>
              ))}
            </dl>
          </article>
        ))}
    </div>
  );

  return (
    <div className={containerClassName}>
      {title ? <h2 className="mb-4 text-xl font-bold sm:text-2xl">{title}</h2> : null}

      {responsiveMode === "stack" ? cardMarkup : tableMarkup}
    </div>
  );
}
