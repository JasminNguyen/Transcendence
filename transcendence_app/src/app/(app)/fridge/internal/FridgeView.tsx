"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import ReactMarkdown from "react-markdown";

type TimeOption = "fast" | "full";

const TAGS = [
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

export default function FridgeView() {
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

  const addCustomTag = () => {
    const tag = tagInput.trim().toLowerCase();
    if (!tag || customTags.includes(tag) || TAGS.some((t) => t.value === tag)) return;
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
    if (selectedTags.length > 0) {
      formData.append("tags", selectedTags.join(","));
    }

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

  return (
    <div className="max-w-2xl mx-auto py-10 px-4 space-y-6">
      <h1 className="text-3xl font-bold text-gray-800">Fridge to Recipe</h1>
      <p className="text-gray-500 text-sm">
        Take 1–2 photos of your fridge and we'll suggest a recipe based on what's inside.
      </p>

      {/* Image upload */}
      <div
        className="border-2 border-dashed border-blue-300 rounded-xl p-6 text-center cursor-pointer hover:bg-blue-50 transition-colors"
        onClick={() => inputRef.current?.click()}
      >
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={(e) => handleFiles(e.target.files)}
        />
        {previews.length === 0 ? (
          <p className="text-gray-400">Click to upload up to 2 photos</p>
        ) : (
          <div className="flex gap-4 justify-center">
            {previews.map((src, i) => (
              <Image
                key={i}
                src={src}
                alt={`Preview ${i + 1}`}
                width={160}
                height={160}
                className="rounded-lg object-cover w-40 h-40"
              />
            ))}
          </div>
        )}
      </div>

      {/* Tags */}
      <div>
        <p className="text-sm font-medium text-gray-600 mb-2">Style (optional)</p>
        <div className="flex flex-wrap gap-2">
          {TAGS.map(({ value, label }) => (
            <button
              key={value}
              type="button"
              onClick={() => toggleTag(value)}
              className={`px-3 py-1 rounded-full text-sm font-medium transition-colors ${
                selectedTags.includes(value)
                  ? "bg-blue-500 text-white"
                  : "bg-gray-100 text-gray-600 hover:bg-gray-200"
              }`}
            >
              {label}
            </button>
          ))}
          {customTags.map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => toggleTag(tag)}
              className={`px-3 py-1 rounded-full text-sm font-medium transition-colors ${
                selectedTags.includes(tag)
                  ? "bg-blue-500 text-white"
                  : "bg-gray-100 text-gray-600 hover:bg-gray-200"
              }`}
            >
              #{tag}
            </button>
          ))}
        </div>
        <div className="flex gap-2 mt-3">
          <input
            type="text"
            value={tagInput}
            onChange={(e) => setTagInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && addCustomTag()}
            placeholder="Add your own tag…"
            className="flex-1 px-3 py-1.5 rounded-full text-sm border border-gray-200 focus:outline-none focus:border-blue-300"
          />
          <button
            type="button"
            onClick={addCustomTag}
            className="px-3 py-1.5 rounded-full text-sm bg-gray-100 text-gray-600 hover:bg-gray-200 transition-colors"
          >
            + Add
          </button>
        </div>
      </div>

      {/* Time option */}
      <div className="flex gap-3">
        {(["fast", "full"] as TimeOption[]).map((opt) => (
          <button
            key={opt}
            type="button"
            onClick={() => setTimeOption(opt)}
            className={`flex-1 py-3 rounded-xl font-semibold text-sm transition-colors ${
              timeOption === opt
                ? "bg-blue-500 text-white"
                : "bg-white border border-blue-300 text-blue-700 hover:bg-blue-50"
            }`}
          >
            {opt === "fast" ? "⚡ Fast (< 30 min)" : "🍳 I have time"}
          </button>
        ))}
      </div>

      {/* Generate button */}
      <button
        type="button"
        disabled={images.length === 0 || loading}
        onClick={handleSubmit}
        className="w-full py-3 rounded-xl bg-blue-500 text-white font-semibold hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
      >
        {loading ? "Generating recipe…" : "Generate Recipe"}
      </button>

      {/* Error */}
      {error && <div className="bg-red-50 text-red-600 rounded-xl p-4 text-sm">{error}</div>}

      {/* Result */}
      {recipe && (
        <div className="bg-blue-50 rounded-xl p-6 text-gray-800 text-sm leading-relaxed">
          <ReactMarkdown
            components={{
              h1: ({ children }) => <h1 className="text-xl font-bold mt-4 mb-2">{children}</h1>,
              h2: ({ children }) => <h2 className="text-lg font-bold mt-4 mb-2">{children}</h2>,
              h3: ({ children }) => <h3 className="text-base font-bold mt-3 mb-1">{children}</h3>,
              h4: ({ children }) => <h4 className="font-bold mt-2 mb-1">{children}</h4>,
              strong: ({ children }) => <strong className="font-bold">{children}</strong>,
              ul: ({ children }) => (
                <ul className="list-disc list-inside my-2 space-y-1">{children}</ul>
              ),
              ol: ({ children }) => (
                <ol className="list-decimal list-inside my-2 space-y-1">{children}</ol>
              ),
              li: ({ children }) => <li className="ml-2">{children}</li>,
              p: ({ children }) => <p className="my-1">{children}</p>,
            }}
          >
            {recipe}
          </ReactMarkdown>
        </div>
      )}
    </div>
  );
}
