/**
 * Filter and sorting control panel used by the recipe browser page.
 * Keeps form-like controls grouped in one place while state remains in the parent hook.
 */
import FormInput from "../../../components/reusable-components/InputField";
import { FilterGroup } from "../../../components/reusable-components/FilterGroup";
import { PaginationSelector } from "../../../components/reusable-components/PaginationSelector";
import { OrderSelector } from "../../../components/reusable-components/OrderSelector";
import type { OrderBy } from "./RecipeDisplay";
import type { Recipe } from "@prisma/client";

interface RecipeSelectorProps {
  searchTerm: string;
  onSearchChange: (v: string) => void;

  dietaryFilter: string | null;
  onDietaryChange: (v: string | null) => void;

  page: number;
  pageSize: number;
  maxPage: number;
  onPageChange: (v: number) => void;
  onPageSizeChange: (v: number) => void;

  order: OrderBy<keyof Recipe>;
  onOrderChange: (v: OrderBy<keyof Recipe>) => void;
}

/**
 * Renders search, dietary filter, pagination, and order selectors.
 * Every user action is forwarded to callback props so the parent can update query state.
 * The order selector output is normalized to `keyof Recipe` before propagating it.
 * @param props Controlled values and handlers from the recipe browser state hook.
 * @return A stacked selector panel used above the recipe grid.
 */
export function RecipeSelector({
  searchTerm,
  onSearchChange,
  dietaryFilter,
  onDietaryChange,
  page,
  pageSize,
  maxPage,
  onPageChange,
  onPageSizeChange,
  order,
  onOrderChange,
}: RecipeSelectorProps) {
  return (
    <div className="space-y-6 w-full max-w-xl">
      <FormInput
        label=""
        name="search"
        placeholder="Type recipe name..."
        value={searchTerm}
        onChange={(e) => onSearchChange(e.target.value)}
        classNameInput="w-full rounded-xl bg-white px-4 py-2.5 text-blue-500 outline-none transition focus:text-blue-800 font-bold"
      />

      <FilterGroup
        options={["Vegan", "Vegetarian", "Gluten_Free", "Dairy_Free"]}
        selected={dietaryFilter}
        onSelect={onDietaryChange}
      />

      <PaginationSelector
        page={page}
        pageSize={pageSize}
        maxPage={maxPage}
        onPageChange={onPageChange}
        onPageSizeChange={onPageSizeChange}
      />

      <OrderSelector
        fields={["id", "name", "createdAt"]}
        value={order}
        onChange={(next) =>
          onOrderChange({
            field: next.field as keyof Recipe,
            direction: next.direction,
          })
        }
      />
    </div>
  );
}
