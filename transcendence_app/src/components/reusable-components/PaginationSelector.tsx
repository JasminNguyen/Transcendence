import { NumberSelector } from "./NumberSelector";

interface PaginationSelectorProps {
  page: number;
  pageSize: number;
  maxPage: number;
  onPageChange: (v: number) => void;
  onPageSizeChange: (v: number) => void;
  pageSizeMax?: number;
  className?: string;
}

export function PaginationSelector({
  page,
  pageSize,
  maxPage,
  onPageChange,
  onPageSizeChange,
  pageSizeMax = 10,
  className = "flex gap-4",
}: PaginationSelectorProps) {
  return (
    <div className={className}>
      <NumberSelector label="Page" value={page} onChange={onPageChange} min={1} max={maxPage} />

      <NumberSelector
        label="Page Size"
        value={pageSize}
        onChange={onPageSizeChange}
        min={1}
        max={pageSizeMax}
      />
    </div>
  );
}
