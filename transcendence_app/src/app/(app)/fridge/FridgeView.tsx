"use client";

import { AppButton } from "@/components/reusable-components/AppButton";
import { useFridgeForm } from "./internal/useFridgeForm";
import { ImageUpload } from "./internal/ImageUpload";
import { TagSelector, TAGS } from "./internal/TagSelector";
import { TimeSelector } from "./internal/TimeSelector";
import { RecipeResult } from "./internal/RecipeResult";

/* this Component is the main view of the fridge page*/
export default function FridgeView() {
  const {
    images,
    previews,
    timeOption,
    setTimeOption,
    selectedTags,
    customTags,
    tagInput,
    setTagInput,
    loading,
    recipe,
    error,
    inputRef,
    handleFiles,
    toggleTag,
    addCustomTag,
    handleSubmit,
  } = useFridgeForm();

  return (
    <div className="max-w-2xl mx-auto py-10 px-4 space-y-6">
      <h1 className="text-3xl font-bold text-gray-800">Fridge to Recipe</h1>
      <p className="text-gray-500 text-sm">
        Take 1–2 photos of your fridge and we'll suggest a recipe based on what's inside.
      </p>

      <ImageUpload previews={previews} inputRef={inputRef} onFiles={handleFiles} />

      <TagSelector
        selectedTags={selectedTags}
        customTags={customTags}
        tagInput={tagInput}
        onToggle={toggleTag}
        onTagInputChange={setTagInput}
        onAddCustomTag={() => addCustomTag(TAGS)}
      />

      <TimeSelector value={timeOption} onChange={setTimeOption} />

      <AppButton
        disabled={images.length === 0 || loading}
        onClick={handleSubmit}
        className="w-full py-3 justify-center disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {loading ? "Generating recipe…" : "Generate Recipe"}
      </AppButton>

      {error && <div className="bg-red-50 text-red-600 rounded-xl p-4 text-sm">{error}</div>}

      {recipe && (
        <>
          <RecipeResult recipe={recipe} />
          <AppButton
            href={`/recipe-input?text=${encodeURIComponent(recipe)}`}
            className="w-full justify-center"
          >
            Add it
          </AppButton>
        </>
      )}

      <div className="flex justify-start">
        <AppButton href="/user-dashboard">Back</AppButton>
      </div>
    </div>
  );
}
