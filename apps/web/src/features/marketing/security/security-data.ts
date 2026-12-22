import { GITHUB_URL } from "@/components/marketing/site-links";
import type { GroupItemCopy } from "@/features/marketing/page/group-item";

interface SecurityGroup {
  description: string;
  id: string;
  items: readonly GroupItemCopy[];
  title: string;
}

export const SECURITY_CONTACT = "security@reflet.app";

export const SECURITY_GROUPS: readonly SecurityGroup[] = [
  {
    description:
      "Every company that touches your data is listed in the privacy policy.",
    id: "hosting",
    items: [
      {
        id: "convex-cloud",
        text: "Requests, conversations and files live on Convex, whose infrastructure is SOC 2 Type II compliant.",
        title: "Database and backend",
      },
      {
        id: "vercel-edge",
        text: "The web app runs on Vercel. Browsers are told to use HTTPS only, for two years at a time.",
        title: "Web app",
      },
      {
        id: "encryption",
        text: "Traffic is encrypted on the way, and Convex encrypts what it stores.",
        title: "Encryption",
      },
      {
        id: "payments",
        text: "Stripe takes the payment. Your card number never reaches Reflet.",
        title: "Payments",
      },
    ],
    title: "Where it runs",
  },
  {
    description: "Each person sees what their role allows.",
    id: "access",
    items: [
      {
        id: "rbac",
        text: "Owner, admin and member. Only owners and admins change settings, publish releases and manage keys.",
        title: "Three roles",
      },
      {
        id: "secure-auth",
        text: "Passwords are stored as scrypt hashes. The session lives in a cookie that scripts can’t read, for 30 days.",
        title: "Passwords and sessions",
      },
      {
        id: "oauth",
        text: "Sign in with Google or GitHub, and there is no password to store.",
        title: "Google and GitHub",
      },
      {
        id: "signed-users",
        link: {
          href: "/docs/sdk/installation#user-signing",
          label: "How signing works",
        },
        text: "Your server signs the people who vote and comment in your app, so nobody can do it under another name.",
        title: "Signed users",
      },
    ],
    title: "Who gets in",
  },
  {
    description: "What people send you stays yours.",
    id: "data",
    items: [
      {
        id: "gdpr",
        link: { href: "/privacy", label: "Read the privacy policy" },
        text: "We process data in line with GDPR. Anyone can ask for an export of their data, or for its deletion.",
        title: "GDPR",
      },
      {
        id: "data-portability",
        text: "Read your requests and releases as JSON through the REST API, and download survey answers as CSV.",
        title: "Take it with you",
      },
      {
        id: "private-requests",
        text: "Keep a request internal and it never shows on your public board. Team notes stay with the team.",
        title: "Private when you say so",
      },
      {
        id: "source",
        link: { href: GITHUB_URL, label: "View on GitHub" },
        text: "The whole codebase is on GitHub under a source-available licence. Audit it, or run it on your own servers.",
        title: "Readable source",
      },
    ],
    title: "Your data",
  },
  {
    description: "Keys, webhooks and everything that comes in from outside.",
    id: "api-security",
    items: [
      {
        id: "api-key-auth",
        text: "A public key for browsers, a secret one for servers. Secret keys are stored as a hash and shown once.",
        title: "API keys",
      },
      {
        id: "rate-limiting",
        text: "Writes are limited per key and per person, so one script can’t flood your board.",
        title: "Rate limits",
      },
      {
        id: "input-validation",
        text: "Every call is checked against a schema before it runs, on the public API and inside the app.",
        title: "Checked input",
      },
      {
        id: "webhooks",
        link: { href: "/docs/api#webhooks", label: "Verify a webhook" },
        text: "Each payload is signed, and Reflet never sends one to an address inside a private network.",
        title: "Webhooks",
      },
    ],
    title: "The API",
  },
];
