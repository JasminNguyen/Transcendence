"use client";

import { useEffect, useState } from "react";

export type PagedState = {
  page: number;
  setPage: (value: number) => void;
  pageSize: number;
  setPageSize: (value: number) => void;
  total: number;
  setTotal: (value: number) => void;
  maxPage: number;
};

export function usePagedSection(initialPageSize = 6): PagedState {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(initialPageSize);
  const [total, setTotal] = useState(0);

  const maxPage = Math.max(1, Math.ceil(total / pageSize));

  useEffect(() => {
    if (page > maxPage) {
      setPage(maxPage);
    }
  }, [page, maxPage]);

  return {
    page,
    setPage,
    pageSize,
    setPageSize,
    total,
    setTotal,
    maxPage,
  };
}
