import React from "react";

interface FormCardWrapperProps {
  title: string;
  description: string;
  children: React.ReactNode;
  /** When true, removes the max-w-md constraint for wider forms (e.g. recipe input). */
  wide?: boolean;
}

/**
 * Centered card layout used by auth and input forms.
 * Fills the viewport height minus the header and centers content vertically.
 * @param wide Removes max-w-md constraint for forms that need more horizontal space.
 */
export function FormCardWrapper({
  title,
  description,
  children,
  wide = false,
}: FormCardWrapperProps) {
  const outerClass = wide
    ? "flex min-h-[calc(100vh-5rem)] w-full items-center justify-center"
    : "mx-auto flex min-h-[calc(100vh-5rem)] w-full max-w-md items-center justify-center";

  return (
    <div className={outerClass}>
      <section className="w-full rounded-2xl border border-blue-100 bg-blue-300 p-8 shadow-xl shadow-slate-200/70">
        <h1 className="text-3xl font-semibold tracking-tight text-slate-900">{title}</h1>
        <p className="mt-2 text-sm text-slate-600">{description}</p>
        {children}
      </section>
    </div>
  );
}
