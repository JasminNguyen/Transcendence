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
  /** Interactive elements (e.g. like button) rendered below the card, outside any Link wrapper. */
  actions?: React.ReactNode;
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
  actions,
}: CardProps) {
  const inner = (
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
    </div>
  );

  const actionsEl = actions && <div className="mt-3 flex justify-center">{actions}</div>;

  if (href)
    return (
      <div>
        <Link href={href}>{inner}</Link>
        {actionsEl}
      </div>
    );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className="w-full text-left p-0 border-none bg-transparent"
      >
        {inner}
        {actionsEl}
      </button>
    );
  }

  return (
    <>
      {inner}
      {actionsEl}
    </>
  );
}
