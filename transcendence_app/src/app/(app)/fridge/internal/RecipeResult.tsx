"use client";

import ReactMarkdown from "react-markdown";

interface RecipeResultProps {
  recipe: string;
}

/**
 * Renders generated recipe markdown with route-specific typography styles.
 *
 * @param recipe - Generated recipe text in markdown format.
 */
export function RecipeResult({ recipe }: RecipeResultProps) {
  return (
    <div className="bg-blue-50 rounded-xl p-6 text-gray-800 text-sm leading-relaxed">
      <ReactMarkdown
        components={{
          h1: ({ children }) => <h1 className="text-xl font-bold mt-4 mb-2">{children}</h1>,
          h2: ({ children }) => <h2 className="text-lg font-bold mt-4 mb-2">{children}</h2>,
          h3: ({ children }) => <h3 className="text-lg font-bold mt-4 mb-2">{children}</h3>,
          h4: ({ children }) => <h4 className="text-base font-bold mt-3 mb-1">{children}</h4>,
          strong: ({ children }) => <strong className="font-bold">{children}</strong>,
          ul: ({ children }) => <ul className="list-disc pl-5 my-2 space-y-0.5">{children}</ul>,
          ol: ({ children }) => <ol className="list-decimal pl-5 my-2 space-y-0.5">{children}</ol>,
          li: ({ children }) => <li className="[&>p]:inline [&>p]:m-0">{children}</li>,
          p: ({ children }) => <p className="my-1">{children}</p>,
        }}
      >
        {recipe}
      </ReactMarkdown>
    </div>
  );
}
