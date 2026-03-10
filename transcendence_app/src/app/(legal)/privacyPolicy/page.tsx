import Link from "next/link";
import { inter, poppins } from "../../../styles/fonts";

const sections = [
  {
    id: "information-we-collect",
    number: "01",
    title: "Information We Collect",
    description:
      "We collect the minimum information needed to run accounts, profiles, and core app features.",
    points: [
      "Account details such as username, email address, and a securely hashed password.",
      "Optional profile details such as an avatar or profile description.",
      "Technical and usage data like login timestamps and in-app interactions.",
    ],
  },
  {
    id: "how-we-use-information",
    number: "02",
    title: "How We Use Information",
    description:
      "Collected data is used to operate the service and keep the platform reliable.",
    points: [
      "Create and manage user accounts.",
      "Authenticate users and protect account access.",
      "Enable social interactions.",
      "Display profiles, statistics, and account-related activity.",
      "Improve performance, reliability, and security.",
    ],
  },
  {
    id: "data-storage-and-security",
    number: "03",
    title: "Data Storage and Security",
    description:
      "Reasonable technical safeguards are used to protect stored information.",
    points: [
      "Passwords are stored using secure hashing methods.",
      "Database access is limited to authorized systems and services.",
      "Secure communication protocols such as HTTPS are used when available.",
      "No online service can guarantee absolute security, but we work to reduce risk.",
    ],
  },
  {
    id: "user-rights",
    number: "04",
    title: "User Rights",
    description:
      "Users remain in control of the data connected to their account.",
    points: [
      "Update profile information through available account settings.",
      "Request account deletion where supported by the project.",
      "Request access to the information associated with an account.",
    ],
  },
  {
    id: "changes-to-this-policy",
    number: "05",
    title: "Changes to This Policy",
    description:
      "This policy may change as the service evolves and features are added.",
    points: [
      "Important updates may be communicated through the app, repository, or project documentation.",
      "The latest version on this page replaces earlier versions once published.",
    ],
  },
  {
    id: "contact-information",
    number: "06",
    title: "Contact Information",
    description:
      "Questions about privacy or personal data handling can be directed to the project maintainers.",
    points: [
      "Use the repository or project documentation to reach the maintainers.",
      "Include enough detail in your message for the request to be handled efficiently.",
    ],
  },
];

export default function PrivacyPolicyPage()
{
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
                Privacy Policy
              </h1>
              <p className="max-w-2xl text-base leading-7 text-slate-800 sm:text-lg">
                This page explains what information the service collects, why
                it is used, and how users can request changes related to their
                data.
              </p>
              <div className="flex flex-wrap gap-3 text-sm text-slate-700">
                <span className="rounded-full bg-white/75 px-4 py-2 font-medium">
                  Last updated: March 2026
                </span>
                <Link
                  href="/termsAndConditions"
                  className="rounded-full bg-slate-900 px-4 py-2 font-medium text-white transition hover:bg-slate-800"
                >
                  View Terms and Conditions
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
