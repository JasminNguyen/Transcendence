"use client";

import { AppButton } from "@/components/reusable-components/AppButton";
import { Box } from "@/components/reusable-components/Box";
import { MultiFilterGroup } from "@/components/reusable-components/MultiFilterGroup";

export const TAGS = [
  { value: "healthy", label: "#healthy" },
  { value: "dessert", label: "#dessert" },
  { value: "starter", label: "#starter" },
  { value: "main course", label: "#main course" },
  { value: "comfort food", label: "#comfort food" },
  { value: "breakfast", label: "#breakfast" },
  { value: "snack", label: "#snack" },
  { value: "soup", label: "#soup" },
  { value: "salad", label: "#salad" },
  { value: "pasta", label: "#pasta" },
  { value: "low carb", label: "#low carb" },
  { value: "high protein", label: "#high protein" },
  { value: "budget friendly", label: "#budget friendly" },
  { value: "meal prep", label: "#meal prep" },
  { value: "spicy", label: "#spicy" },
];

const TAG_LABELS = TAGS.map((t) => t.label);

interface TagSelectorProps {
  selectedTags: string[];
  customTags: string[];
  tagInput: string;
  onToggle: (tag: string) => void;
  onTagInputChange: (value: string) => void;
  onAddCustomTag: () => void;
}

/**
 * Displays predefined and custom style tags and handles selection callbacks.
 *
 * @param selectedTags - Currently selected tag values.
 * @param customTags - User-defined tags that can also be selected.
 * @param tagInput - Current custom tag input value.
 * @param onToggle - Toggles a tag's selected state.
 * @param onTagInputChange - Updates the custom tag input value.
 * @param onAddCustomTag - Creates a custom tag from current input.
 */
export function TagSelector({
  selectedTags,
  customTags,
  tagInput,
  onToggle,
  onTagInputChange,
  onAddCustomTag,
}: TagSelectorProps) {
  return (
    <div>
      <p className="text-sm font-medium text-gray-600 mb-2">Style (optional)</p>

      <MultiFilterGroup
        options={TAG_LABELS}
        selected={selectedTags.map((t) => `#${t}`)}
        onSelect={(labels) => {
          const newValues = labels.map((l) => l.replace(/^#/, ""));
          const prevValues = selectedTags.filter((t) => TAGS.some((tag) => tag.value === t));
          prevValues.filter((t) => !newValues.includes(t)).forEach(onToggle);
          newValues.filter((t) => !prevValues.includes(t)).forEach(onToggle);
        }}
      />

      {customTags.length > 0 && (
        <div className="flex flex-wrap gap-2 mt-2">
          {customTags.map((tag) => (
            <Box
              key={tag}
              label={`#${tag}`}
              title={`#${tag}`}
              className="max-w-[10rem] truncate"
              selected={selectedTags.includes(tag)}
              onClick={() => onToggle(tag)}
            />
          ))}
        </div>
      )}

      <div className="flex gap-2 mt-3">
        <input
          type="text"
          value={tagInput}
          onChange={(e) => onTagInputChange(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && onAddCustomTag()}
          maxLength={50}
          placeholder="Add your own tag…"
          className="flex-1 px-3 py-1.5 rounded-full text-sm border border-gray-200 focus:outline-none focus:border-blue-300"
        />
        <AppButton onClick={onAddCustomTag}>+ Add</AppButton>
      </div>
    </div>
  );
}
