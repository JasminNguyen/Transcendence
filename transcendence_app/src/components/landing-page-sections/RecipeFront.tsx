"use client";
import Image from "next/image";
import { useState } from "react";
import type { Recipe } from "@prisma/client";
import Link from "next/link";

type RecipeFrontProps = { recipe: Recipe };

export function RecipeFront({ recipe }: RecipeFrontProps) {
  const [imageIndex, setImageIndex] = useState(0);
  const maxImages = Math.max(1, recipe.imageCount ?? 1);

  return (
    <section className="bg-blue-50 max-w-sm sm:max-w-md md:max-w-lg lg:max-w-xl mx-auto rounded-xl shadow-md overflow-hidden text-center p-4">
      <div className="cursor-pointer">
        <Image
          src={`/recipes/${recipe.id}/${imageIndex}.webp`}
          width={150}
          height={150}
          alt={recipe.name}
          onClick={() => setImageIndex((i) => (i + 1) % maxImages)}
          onError={() => {
            if (imageIndex !== 0) setImageIndex(0);
          }}
          className="mx-auto rounded-lg mb-4 cursor-pointer"
        />
      </div>

      <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold mb-2">{recipe.name}</h2>

      <p className="text-gray-700 text-sm sm:text-base md:text-lg mb-4">{recipe.descShort}</p>
      <Link href={`/recipe/${recipe.id}`}>
        <button className="bg-pink-200 hover:bg-pink-300 text-white px-4 py-2 rounded-lg transition-transform duration-300 hover:scale-105">
          View Recipe
        </button>
      </Link>
    </section>
  );
}
