"use client";

import { useState } from "react";
import { ProfileSection } from "@/components/user/ProfileSection";
import { MultiFilterGroup } from "@/components/reusable-components/MultiFilterGroup";
import { preferencesFields } from "./profile-fields";

const DIETARY_OPTIONS = ["Vegan", "Vegetarian", "Gluten Free", "Dairy Free", "Nut Free"];

type Props = {
  initialDietaries: string[];
};

export default function PreferencesSection({ initialDietaries }: Props) {
  const [dietarySelections, setDietarySelections] = useState<string[]>(initialDietaries);
  const [dietarySaving, setDietarySaving] = useState(false);
  const [dietaryError, setDietaryError] = useState<string | null>(null);
  const [dietarySuccess, setDietarySuccess] = useState<string | null>(null);

  const handleDietarySave = async () => {
    setDietarySaving(true);
    setDietaryError(null);
    setDietarySuccess(null);
    try {
      const response = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ field: "dietaries", value: dietarySelections }),
      });

      if (!response.ok) {
        const body = (await response.json()) as { error?: string };
        setDietaryError(body.error ?? "Could not save dietary preferences");
      } else {
        setDietarySuccess("Dietary preferences updated successfully!");
        setTimeout(() => setDietarySuccess(null), 1000);
      }
    } catch {
      setDietaryError("Network error");
    } finally {
      setDietarySaving(false);
    }
  };

  return (
    <ProfileSection title="Your Preferences" fields={preferencesFields}>
      <div className="space-y-3 pt-2">
        <p className="font-semibold text-slate-700">Dietary restrictions</p>
        <p className="text-sm text-slate-500">Select all that apply to you.</p>
        <MultiFilterGroup
          options={DIETARY_OPTIONS}
          selected={dietarySelections}
          onSelect={setDietarySelections}
        />
        {dietaryError && <p className="text-sm text-red-500">{dietaryError}</p>}
        <button
          onClick={() => void handleDietarySave()}
          disabled={dietarySaving}
          className="mx-auto mt-10 flex w-full max-w-xs justify-center rounded-xl bg-pink-100 px-4 py-2.5 text-xl font-semibold text-pink-600 transition hover:bg-pink-300 disabled:opacity-50"
        >
          {dietarySuccess ? "Saved!" : "Save dietary preferences"}
        </button>
      </div>
    </ProfileSection>
  );
}
