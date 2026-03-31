"use client";

import { FormEvent, useState } from "react";

/**
 * brief - This is a temporary page for testing the recipe image upload functionality. It provides a form where you can enter a recipe ID and choose an image file to upload. When the form is submitted, it sends a POST request to the /api/uploads/recipe endpoint with the selected file and recipe ID. The page also displays success or error messages based on the response from the server.
 * @returns - a JSX element representing the test page for recipe image upload, which includes a form for inputting the recipe ID and selecting an image file, as well as handling the submission and displaying feedback messages to the user.
 */
export default function TestRecipeImageUploadPage() {
  const [recipeId, setRecipeId] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    if (!recipeId.trim()) {
      setErrorMessage("Please enter a recipe id.");
      return;
    }

    if (!file) {
      setErrorMessage("Please choose an image file.");
      return;
    }

    const formData = new FormData();
    formData.append("file", file);
    formData.append("kind", "recipe_image");
    formData.append("recipeId", recipeId.trim());

    setIsUploading(true);

    try {
      const response = await fetch("/api/uploads/recipe", {
        method: "POST",
        body: formData,
      });

      const body = (await response.json()) as { error?: string; message?: string; url?: string };

      if (!response.ok) {
        throw new Error(body.error ?? "Recipe image upload failed.");
      }

      setSuccessMessage(`Upload worked: ${body.url ?? "no url returned"}`);
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Recipe image upload failed unexpectedly."
      );
    } finally {
      setIsUploading(false);
    }
  }

  return (
    <main className="min-h-screen bg-slate-100 px-4 py-10 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-xl rounded-2xl bg-white p-6 shadow-lg">
        <h1 className="text-3xl font-bold text-slate-900">Test Recipe Image Upload</h1>
        <p className="mt-2 text-sm text-slate-600">
          Use this temporary page to send a recipe image to <code>/api/uploads/recipe</code>.
        </p>

        <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
          <div>
            <label htmlFor="recipeId" className="mb-1 block text-sm font-medium text-slate-700">
              Recipe Id
            </label>
            <input
              id="recipeId"
              type="number"
              min="1"
              value={recipeId}
              onChange={(event) => setRecipeId(event.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900 outline-none transition focus:border-slate-500"
              placeholder="e.g. 1"
            />
          </div>

          <div>
            <label htmlFor="recipeFile" className="mb-1 block text-sm font-medium text-slate-700">
              Recipe Image
            </label>
            <input
              id="recipeFile"
              type="file"
              accept="image/webp,image/*"
              onChange={(event) => setFile(event.target.files?.[0] ?? null)}
              className="block w-full rounded-lg border border-slate-300 bg-white text-sm text-slate-700
                file:mr-4 file:rounded-md file:border-0 file:bg-slate-100 file:px-4 file:py-2
                file:text-sm file:font-medium file:text-slate-900 hover:file:bg-slate-200"
            />
            <p className="mt-1 text-xs text-slate-500">
              The current recipe UI expects files named like <code>0.webp</code>.
            </p>
          </div>

          <button
            type="submit"
            disabled={isUploading}
            className="inline-flex rounded-lg bg-slate-900 px-4 py-2 font-medium text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isUploading ? "Uploading..." : "Upload Recipe Image"}
          </button>
        </form>

        {errorMessage ? (
          <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{errorMessage}</p>
        ) : null}

        {successMessage ? (
          <p className="mt-4 rounded-lg bg-green-50 px-3 py-2 text-sm text-green-700">
            {successMessage}
          </p>
        ) : null}
      </div>
    </main>
  );
}
