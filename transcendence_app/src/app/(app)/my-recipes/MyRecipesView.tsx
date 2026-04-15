"use client";

import { AppButton } from "@/components/reusable-components/AppButton";
import FavoriteRecipesSection from "./internal/FavoriteRecipesSection";
import MyRecipesSection from "./internal/MyRecipesSection";
import { usePagedSection } from "./internal/usePagedSection";

type MyRecipesViewProps = {
  authorId: string;
  authorUsername: string;
};

export default function MyRecipesView({ authorId, authorUsername }: MyRecipesViewProps) {
  const myRecipesState = usePagedSection(3);
  const favoriteRecipesState = usePagedSection();

  return (
    <div className="min-h-screen space-y-10 bg-blue-100 px-4 py-10 sm:px-6 lg:px-8 flex flex-col items-center">
      <div className="flex w-full justify-start">
        <AppButton href="/user-dashboard">Back</AppButton>
      </div>
      <MyRecipesSection
        authorId={authorId}
        authorUsername={authorUsername}
        pageState={myRecipesState}
      />

      <FavoriteRecipesSection pageState={favoriteRecipesState} />

      <div className="flex w-full justify-start">
        <AppButton href="/user-dashboard">Back</AppButton>
      </div>
    </div>
  );
}
