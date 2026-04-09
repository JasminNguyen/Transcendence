import { LegalPageTemplate, type LegalSection } from "@/components/legal/LegalPageTemplate";

const sections: LegalSection[] = [
  {
    id: "information-we-collect",
    number: "01",
    title: "Information We Collect",
    description:
      "We collect the minimum information needed to run accounts, profiles, and core app features.",
    points: [
      "Account details such as username, email address, and a securely hashed password.",
      "Optional profile details such as an avatar or profile description.",
      "Technical and usage data like login timestamps, recent activity timestamps, and in-app interactions.",
    ],
  },
  {
    id: "how-we-use-information",
    number: "02",
    title: "How We Use Information",
    description: "Collected data is used to operate the service and keep the platform reliable.",
    points: [
      "Create and manage user accounts.",
      "Authenticate users and protect account access.",
      "Enable social and gameplay-related interactions.",
      "Show recent online status to other users where that feature is available.",
      "Display profiles, statistics, and account-related activity.",
      "Improve performance, reliability, and security.",
    ],
  },
  {
    id: "data-storage-and-security",
    number: "03",
    title: "Data Storage and Security",
    description: "Reasonable technical safeguards are used to protect stored information.",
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
    description: "Users remain in control of the data connected to their account.",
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
    description: "This policy may change as the service evolves and features are added.",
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

export default function PrivacyPolicyPage() {
  return (
    <LegalPageTemplate
      title="Privacy Policy"
      subtitle="This page explains what information the service collects..."
      lastUpdated="March 2026"
      crossLink={{
        href: "/termsAndConditions",
        label: "View Terms and Conditions",
      }}
      sections={sections}
    />
  );
}
