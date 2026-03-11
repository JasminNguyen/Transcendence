import Link from "next/link";
import { inter, poppins } from "@/styles/fonts";
// This component is designed to be a flexible template for legal pages like Terms of Service, Privacy Policy, etc.
// It accepts props to customize the content and layout, making it reusable across different legal documents.
type LegalSection = { 
  id: string;
  number: string;
  title: string;
  description: string;
  points: string[];
};

export type { LegalSection };

type LegalPageTemplateProps = { //what does this do? it defines the props that the LegalPageTemplate component will accept, ensuring that the correct data structure is used when rendering the page.
  title: string;
  subtitle: string;
  lastUpdated: string;
  crossLink: {
    href: string;
    label: string;
  };
  sections: LegalSection[];
};

export function LegalPageTemplate({
  title,
  subtitle,
  lastUpdated,
  crossLink,
  sections,
}: LegalPageTemplateProps) {
  return (
    <main
      className={`${inter.className} min-h-screen bg-gradient-to-b from-orange-100 via-pink-50 to-white px-4 py-10 sm:px-6 lg:px-8`}
    >
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-8">
        <section className="overflow-hidden rounded-[2rem] bg-orange-300 shadow-xl shadow-orange-200/70">
          <div className="grid gap-6 px-6 py-8 sm:px-10 lg:grid-cols-[1.5fr_0.9fr] lg:px-12 lg:py-12">
            <div className="space-y-4">
              <h1
                className={`${poppins.className} max-w-2xl text-4xl font-bold leading-tight text-slate-900 sm:text-5xl`}
              >
                {title}
              </h1>
              <p className="max-w-2xl text-base leading-7 text-slate-800 sm:text-lg">
                {subtitle}
              </p>
              <div className="flex flex-wrap gap-3 text-sm text-slate-700">
                <span className="rounded-full bg-white/75 px-4 py-2 font-medium">
                  Last updated: {lastUpdated}
                </span>
                <Link
                  href={crossLink.href}
                  className="rounded-full bg-slate-900 px-4 py-2 font-medium text-white transition hover:bg-slate-800"
                >
                  {crossLink.label}
                </Link>
              </div>
            </div>

            <div className="rounded-[1.5rem] bg-white/70 p-5 backdrop-blur-sm">
              <p className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-600">
                Quick overview
              </p>
              <ul className="mt-4 space-y-3">
                {sections.map((section) => (
                  <li key={section.id}>
                    <a
                      href={`#${section.id}`}
                      className="flex items-center justify-between rounded-2xl bg-pink-100 px-4 py-3 text-sm font-medium text-slate-800 transition hover:-translate-y-0.5 hover:bg-pink-200"
                    >
                      <span>{section.title}</span>
                      <span className="text-xs tracking-[0.2em] text-slate-500">
                        {section.number}
                      </span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section className="rounded-[2rem] bg-blue-200 px-6 py-8 shadow-lg shadow-slate-200/70 sm:px-8 lg:px-10">
          <div className="grid gap-5 lg:grid-cols-2 xl:grid-cols-3">
            {sections.map((section) => (
              <article
                id={section.id}
                key={section.id}
                className="rounded-[1.5rem] bg-white/85 p-6 shadow-md shadow-blue-100"
              >
                <p className="text-sm font-semibold uppercase tracking-[0.25em] text-pink-300">
                  {section.number}
                </p>
                <h2
                  className={`${poppins.className} mt-3 text-2xl font-bold text-slate-900`}
                >
                  {section.title}
                </h2>
                <p className="mt-3 text-sm leading-6 text-slate-700">
                  {section.description}
                </p>
                <ul className="mt-4 space-y-3">
                  {section.points.map((point) => (
                    <li
                      key={point}
                      className="rounded-2xl bg-orange-50 px-4 py-3 text-sm leading-6 text-slate-800"
                    >
                      {point}
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
