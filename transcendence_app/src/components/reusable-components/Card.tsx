import React from "react";
import Link from "next/link";
import Image from "next/image";

interface CardProps {
  design: { color: string; title: string; text?: string };
  imageSrc?: string;
  imageAlt?: string;
  imageSize?: number;
  href?: string;
  onClick?: () => void;
  className?: string;
  disableHover?: boolean;
  topRight?: React.ReactNode;
}

export function Card({
  design,
  imageSrc,
  imageAlt,
  imageSize = 100,
  href,
  onClick,
  className = "",
  disableHover = false,
  topRight,
}: CardProps) {
  const content = (
    <div
      className={`relative rounded-xl p-6 text-center transition-transform duration-300 ${
        disableHover ? "" : "hover:scale-102 hover:shadow"
      } ${design.color} ${className}`}
    >
      {imageSrc && (
        <div className="relative w-full h-48 mb-4">
          <Image
            src={imageSrc}
            alt={imageAlt || design.title}
            width={imageSize}
            height={imageSize}
            className="rounded"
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
      {topRight && (
        <div className="mt-3 flex justify-center" onClick={(e) => e.preventDefault()}>
          {topRight}
        </div>
      )}
    </div>
  );

  if (href) return <Link href={href}>{content}</Link>;
  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className="w-full text-left p-0 border-none bg-transparent"
      >
        {content}
      </button>
    );
  }

  return content;
}
