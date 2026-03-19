"use client";
import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";

interface CardProps {
  design: { color: string; title: string; text?: string };
  imageSrc?: string;
  imageFallbackSrc?: string;
  imageAlt?: string;
  imageSize?: number;
  href?: string;
  onClick?: () => void;
  className?: string;
  disableHover?: boolean;
  /** Optional interactive elements rendered as card actions. */
  actions?: React.ReactNode;
}

export function Card({
  design,
  imageSrc,
  imageFallbackSrc,
  imageAlt,
  imageSize = 100,
  href,
  onClick,
  className = "",
  disableHover = false,
  actions,
}: CardProps) {
  const [src, setSrc] = useState(imageSrc);

  const inner = (
    <div
      className={`relative rounded-xl p-6 text-center transition-transform duration-300 ${
        disableHover ? "" : "group-hover:scale-102 group-hover:shadow"
      } ${design.color} ${className}`}
    >
      {src && (
        <div className="relative w-full h-48 mb-4">
          <Image
            src={src}
            alt={imageAlt || design.title}
            width={imageSize}
            height={imageSize}
            className="rounded"
            onError={() => setSrc(imageFallbackSrc)}
          />
        </div>
      )}
      <h2 className="text-2xl font-bold mb-2 whitespace-nowrap truncate" title={design.title}>
        {design.title}
      </h2>
      {design.text && (
        <p className="line-clamp-2" title={design.text}>
          {design.text}
        </p>
      )}
    </div>
  );

  if (href)
    return (
      <div className={`group relative ${actions ? "inline-block" : "block w-full"}`}>
        <Link href={href} className={actions ? "block" : "block w-full"}>
          {inner}
        </Link>
        {actions && (
          <div className="pointer-events-none absolute right-3 top-3 z-10">
            <div className="pointer-events-auto">{actions}</div>
          </div>
        )}
      </div>
    );

  const actionsEl = actions && <div className="mt-3 flex justify-center">{actions}</div>;

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className="group w-full border-none bg-transparent p-0 text-left"
      >
        {inner}
        {actionsEl}
      </button>
    );
  }

  return (
    <div className="group">
      {inner}
      {actionsEl}
    </div>
  );
}
