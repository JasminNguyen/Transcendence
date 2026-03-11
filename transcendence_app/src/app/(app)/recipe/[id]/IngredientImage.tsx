"use client";

import Image from "next/image";

interface IngredientImageProps {
  name: string;
}

export function IngredientImage({ name }: IngredientImageProps) {
  return (
    <Image
      src={`/ingredients/${name}.webp`}
      alt={name}
      width={100}
      height={100}
      className="object-cover rounded-full"
      onError={(e) => {
        const target = e.currentTarget as HTMLImageElement;
        target.src = "/ingredients/default.webp";
      }}
    />
  );
}
