import FormInput from "../../../../components/reusable-components/InputField";
import { FilterGroup } from "../../../../components/reusable-components/FilterGroup";
import { Box } from "../../../../components/reusable-components/Box";
import { NumberSelector } from "../../../../components/reusable-components/NumberSelector";
import { OrderSelector } from "../../../../components/reusable-components/OrderSelector";
import type { OrderBy } from "../RecipeDisplay";
import type { Recipe } from "@prisma/client";

interface RecipeSelectorProps {
  searchTerm: string;
  onSearchChange: (v: string) => void;

  dietaryFilter: string | null;
  onDietaryChange: (v: string | null) => void;

  showLikedOnly: boolean;
  onShowLikedOnlyChange: (v: boolean) => void;

  myPreferenceOnly: boolean;
  onMyPreferenceOnlyChange: (v: boolean) => void;

  pageSize: number;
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
  myPreferenceOnly,
  onMyPreferenceOnlyChange,
  pageSize,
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

      <div className="flex flex-wrap items-center justify-center gap-2">
        <FilterGroup
          options={["Vegan", "Vegetarian", "Gluten Free", "Dairy Free"]}
          selected={dietaryFilter}
          onSelect={onDietaryChange}
          className="justify-center"
        />
        <Box
          label="❤ My Likes"
          selected={showLikedOnly}
          onClick={() => onShowLikedOnlyChange(!showLikedOnly)}
        />
        <Box
          label="✨ My Preference"
          selected={myPreferenceOnly}
          onClick={() => onMyPreferenceOnlyChange(!myPreferenceOnly)}
        />
        <NumberSelector
          label="Page Size"
          value={pageSize}
          onChange={onPageSizeChange}
          min={1}
          max={10}
        />
      </div>

      <OrderSelector
        fields={[
          { value: "name", label: "Name" },
          { value: "createdAt", label: "Date added" },
        ]}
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
