import Link from "next/link";
import { inter, poppins } from "../../../styles/fonts";

const sections = [
  {
    id: "use-of-the-service",
    number: "01",
    title: "Use of the Service",
    description:
      "The platform is provided as a place for users to interact and use the available features responsibly.",
    points: [
      "Use the service only for lawful purposes.",
      "Respect other users and the intended operation of the platform.",
      "Educational or demonstration features may change as the project evolves.",
    ],
  },
  {
    id: "user-accounts",
    number: "02",
    title: "User Accounts",
    description:
      "Some features require an account, and account holders are responsible for activity tied to their login.",
    points: [
      "Keep login credentials confidential.",
      "Provide accurate information when creating or updating an account.",
      "You are responsible for actions taken through your account.",
      "Accounts that violate these terms may be suspended or removed.",
    ],
  },
  {
    id: "acceptable-use",
    number: "03",
    title: "Acceptable Use",
    description:
      "The service must not be used in ways that harm the platform, its users, or its maintainers.",
    points: [
      "Do not attempt to exploit vulnerabilities or bypass security controls.",
      "Do not use bots or automated tools to disrupt the platform.",
      "Do not harass, abuse, or target other users.",
      "Do not upload malicious content or code.",
    ],
  },
  {
    id: "user-content",
    number: "04",
    title: "User Content",
    description:
      "Users may generate content inside the service, but remain responsible for what they submit.",
    points: [
      "Profile information, activity, or messages may be displayed as part of the service.",
      "By submitting content, you allow the service to process and display it as needed to operate the platform.",
      "You remain responsible for the content you create.",
    ],
  },
  {
    id: "availability-and-liability",
    number: "05",
    title: "Availability and Liability",
    description:
      "The service is provided as-is and may not always be available without interruption.",
    points: [
      "Availability, uptime, and permanent data storage are not guaranteed.",
      "The maintainers are not responsible for loss of data or service interruptions.",
      "Use of the service is at your own risk to the extent permitted by law.",
    ],
  },
  {
    id: "changes-to-the-service",
    number: "06",
    title: "Changes to the Service",
    description:
      "Features, rules, or parts of the platform may be updated, modified, or discontinued over time.",
    points: [
      "The maintainers may revise these terms as the project changes.",
      "Updated terms on this page replace prior versions once published.",
      "Continued use of the service after updates means you accept the revised terms.",
    ],
  },
];

export default function TermsAndConditionsPage()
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
                Terms and Conditions
              </h1>
              <p className="max-w-2xl text-base leading-7 text-slate-800 sm:text-lg">
                These terms govern how the service can be used, what users are
                responsible for, and the limits of the maintainers&apos;
                liability.
              </p>
              <div className="flex flex-wrap gap-3 text-sm text-slate-700">
                <span className="rounded-full bg-white/75 px-4 py-2 font-medium">
                  Last updated: March 2026
                </span>
                <Link
                  href="/privacyPolicy"
                  className="rounded-full bg-slate-900 px-4 py-2 font-medium text-white transition hover:bg-slate-800"
                >
                  View Privacy Policy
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
