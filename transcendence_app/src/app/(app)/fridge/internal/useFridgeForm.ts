"use client";

import { useRef, useState } from "react";

export type TimeOption = "fast" | "full";

/**
 * Manages fridge form state, tag selection, file uploads, and recipe generation.
 *
 * @returns State values and handlers used by the fridge page UI.
 */
export function useFridgeForm() {
  const [images, setImages] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [timeOption, setTimeOption] = useState<TimeOption>("fast");
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [customTags, setCustomTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [recipe, setRecipe] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFiles = (files: FileList | null) => {
    if (!files) return;
    const selected = Array.from(files).slice(0, 2);
    setImages(selected);
    setPreviews(selected.map((f) => URL.createObjectURL(f)));
    setRecipe(null);
    setError(null);
  };

  const toggleTag = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const addCustomTag = (existingTags: { value: string }[]) => {
    const tag = tagInput.trim().toLowerCase();
    if (!tag || customTags.includes(tag) || existingTags.some((t) => t.value === tag)) return;
    setCustomTags((prev) => [...prev, tag]);
    setSelectedTags((prev) => [...prev, tag]);
    setTagInput("");
  };

  const handleSubmit = async () => {
    if (images.length === 0) return;
    setLoading(true);
    setRecipe(null);
    setError(null);

    const formData = new FormData();
    images.forEach((img) => formData.append("images", img));
    formData.append("timeOption", timeOption);
    if (selectedTags.length > 0) formData.append("tags", selectedTags.join(","));

    try {
      const res = await fetch("/api/fridge", { method: "POST", body: formData });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Unknown error");
      setRecipe(data.recipe);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  return {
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
  };
}
