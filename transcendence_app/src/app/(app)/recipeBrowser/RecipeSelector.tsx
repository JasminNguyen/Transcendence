import FormInput from "../../../components/reusable-components/InputField";
import { FilterGroup } from "../../../components/reusable-components/FilterGroup";
import { Box } from "../../../components/reusable-components/Box";
import { PaginationSelector } from "../../../components/reusable-components/PaginationSelector";
import { OrderSelector } from "../../../components/reusable-components/OrderSelector";
import type { OrderBy } from "./RecipeDisplay";
import type { Recipe } from "@prisma/client";

interface RecipeSelectorProps {
  searchTerm: string;
  onSearchChange: (v: string) => void;

  dietaryFilter: string | null;
  onDietaryChange: (v: string | null) => void;

  showLikedOnly: boolean;
  onShowLikedOnlyChange: (v: boolean) => void;

  page: number;
  pageSize: number;
  maxPage: number;
  onPageChange: (v: number) => void;
  onPageSizeChange: (v: number) => void;

  order: OrderBy<keyof Recipe>;
  onOrderChange: (v: OrderBy<keyof Recipe>) => void;
}

export function RecipeSelector({
  searchTerm,
  onSearchChange,
  dietaryFilter,
  onDietaryChange,
  showLikedOnly,
  onShowLikedOnlyChange,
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

      <div className="flex flex-wrap gap-2 items-center">
        <FilterGroup
          options={["Vegan", "Vegetarian", "Gluten_Free", "Dairy_Free"]}
          selected={dietaryFilter}
          onSelect={onDietaryChange}
        />
        <Box
          label="❤ My Likes"
          selected={showLikedOnly}
          onClick={() => onShowLikedOnlyChange(!showLikedOnly)}
        />
      </div>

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
