import { NumberSelector } from "./NumberSelector";

interface PaginationSelectorProps {
  page: number;
  pageSize: number;
  maxPage: number;
  onPageChange: (v: number) => void;
  onPageSizeChange: (v: number) => void;
}

export function PaginationSelector({
  page,
  pageSize,
  maxPage,
  onPageChange,
  onPageSizeChange,
}: PaginationSelectorProps) {
  return (
    <div className="flex gap-4">
      <NumberSelector
        label="Page"
        value={page}
        onChange={onPageChange}
        min={1}
        max={maxPage}
      />

      <NumberSelector
        label="Page Size"
        value={pageSize}
        onChange={onPageSizeChange}
        min={1}
        max={10}
      />
    </div>
  );
}
