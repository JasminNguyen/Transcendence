import { LegalPageTemplate, type LegalSection } from "@/components/legal/LegalPageTemplate";

const sections: LegalSection[] = [
  {
    id: "use-of-the-service",
    number: "01",
    title: "Use of the Service",
    description:
      "The platform is provided as a place for users to interact, play, and use the available features responsibly.",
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

export default function TermsAndConditionsPage() {
  return (
    <LegalPageTemplate
      title="Terms and Conditions"
      subtitle="These terms govern how the service can be used..."
      lastUpdated="March 2026"
      crossLink={{
        href: "/privacyPolicy",
        label: "View Privacy Policy",
      }}
      sections={sections}
    />
  );
}
