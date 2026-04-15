"use client";

import type { Recipe } from "@prisma/client";
import { AppButton } from "@/components/reusable-components/AppButton";
import { PaginationSelector } from "@/components/reusable-components/PaginationSelector";
import { RecipeDisplay } from "../../recipe-browser/RecipeDisplay";
import type { WhereCondition } from "@/lib/recipes/client_side/useRecipes";
import type { PagedState } from "./usePagedSection";

type RecipesSectionBlockProps = {
  title: string;
  subtitle: string;
  emptyStateMessage: string;
  buttonHref: string;
  buttonLabel: string;
  buttonClassName?: string;
  pageState: PagedState;
  where?: Record<string, WhereCondition>;
  likedOnly?: boolean;
};

const DISPLAY_FIELDS: (keyof Recipe)[] = ["id", "name", "descShort", "imageCount"];

/**
 * Generic section renderer for paginated recipe lists with optional filters.
 *
 * @param title - Section heading.
 * @param subtitle - Helper text shown under the title.
 * @param emptyStateMessage - Message shown when no recipes are available.
 * @param buttonHref - Navigation target for the call-to-action button.
 * @param buttonLabel - Label for the call-to-action button.
 * @param buttonClassName - Optional extra styles for the action button.
 * @param pageState - Pagination state and handlers for the section.
 * @param where - Optional recipe filtering conditions.
 * @param likedOnly - Restricts results to liked recipes when true.
 */
export default function RecipesSectionBlock({
  title,
  subtitle,
  emptyStateMessage,
  buttonHref,
  buttonLabel,
  buttonClassName,
  pageState,
  where,
  likedOnly,
}: RecipesSectionBlockProps) {
  return (
    <section className="space-y-6 rounded-2xl bg-white/70 p-6 shadow-sm">
      <div className="space-y-2 text-center">
        <h2 className="text-3xl font-extrabold text-slate-900 sm:text-4xl">{title}</h2>
        <p className="text-sm text-slate-700 sm:text-base">{subtitle}</p>
      </div>

      <RecipeDisplay
        fields={DISPLAY_FIELDS}
        where={where}
        likedOnly={likedOnly}
        pagination={{ page: pageState.page, pageSize: pageState.pageSize }}
        orderBy={{ field: "createdAt", direction: "desc" }}
        onTotalChange={pageState.setTotal}
      />

      {pageState.total === 0 && (
        <p className="text-center text-sm text-slate-600">{emptyStateMessage}</p>
      )}

      <div className="flex justify-center">
        <PaginationSelector
          page={pageState.page}
          pageSize={pageState.pageSize}
          maxPage={pageState.maxPage}
          onPageChange={pageState.setPage}
          onPageSizeChange={pageState.setPageSize}
          pageSizeMax={12}
          className="flex flex-wrap items-center justify-center gap-4"
        />
      </div>

      <div className="flex justify-center">
        <AppButton href={buttonHref} className={buttonClassName}>
          {buttonLabel}
        </AppButton>
      </div>
    </section>
  );
}
