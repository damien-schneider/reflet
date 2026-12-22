import { Heading } from "@ctrl-ui/react/ui/typography";
import { LegalContact } from "@/features/marketing/legal/legal-contact";
import type { LegalChanges } from "@/features/marketing/legal/legal-document";
import { LegalDocument } from "@/features/marketing/legal/legal-document";
import type { LegalSection } from "@/features/marketing/legal/legal-section";
import { LegalTable } from "@/features/marketing/legal/legal-table";

const THIRD_PARTY_SERVICES = [
  ["Stripe", "Payment processing", "Customer ID, subscription details"],
  ["Resend", "Email delivery", "Email addresses, notification content"],
  ["Convex", "Database and backend", "All account and workspace data"],
  [
    "Vercel",
    "Hosting the web app",
    "IP address, browser and page address of each visit",
  ],
  [
    "PostHog",
    "Product analytics and session replay, only after you allow analytics",
    "Pages visited, clicks and browser, with form inputs masked",
  ],
  [
    "Umami",
    "Page view counts, without cookies",
    "Page address, referrer, browser and country, not linked to a person",
  ],
  ["GitHub", "OAuth and issue sync", "Account info, repository data"],
  ["Google", "OAuth", "Account info"],
  [
    "OpenRouter",
    "Routing AI requests to model providers",
    "Request content, session audio and transcripts for AI processing. Session audio and transcripts only go to providers that keep nothing (zero data retention).",
  ],
  [
    "TypeSafe AI",
    "Suggesting tags and spotting spam, through OpenRouter",
    "Request titles and descriptions",
  ],
  [
    "ElevenLabs",
    "Transcribing sessions, through OpenRouter",
    "Session voice audio, under zero data retention",
  ],
  [
    "Mistral AI",
    "Telling voices apart, only when “Several people are talking” is ticked",
    "Session voice audio, streamed live. Kept for up to 30 days, never used for training.",
  ],
] as const;

const INTRO =
  "This Privacy Policy describes how Reflet (“we,” “us,” or “our”) collects, uses, and shares information about you when you use our product feedback and roadmap management platform (the “Service”).";

/** Shown under the introduction until the next version replaces it. */
const CHANGES: LegalChanges = {
  items: [
    "What a report carries is written out: screenshots, page elements, console errors, language and time zone (section 1).",
    "API logs hold the user agent, not the IP address, and are kept for 30 days, not 90 (sections 1 and 4).",
    "Every service that receives data is listed: Vercel, PostHog and Umami are added (section 3).",
    "To stop abuse, requests and email sign-ups are counted per network, under a code made from the IP address (section 1).",
    "The AI providers are listed as they are used today: TypeSafe AI is added, Anthropic is removed, and Google is used for sign-in only (section 3).",
  ],
  since: "October 23, 2026",
};

const SECTIONS: readonly LegalSection[] = [
  {
    body: (
      <>
        <Heading level={3} size="heading-4">
          Account information
        </Heading>
        <p>
          When you create an account, we collect your email address, name
          (optional), and password (stored in hashed form). If you sign in via
          GitHub OAuth, we also receive your GitHub username, avatar, and
          account type. If you sign in via Google OAuth, we receive your Google
          email address, name, and profile picture.
        </p>

        <Heading level={3} size="heading-4">
          Workspace data
        </Heading>
        <p>
          When you create or join a workspace, we collect its name, address,
          logo and branding (colors and styling), and the roles and email
          addresses of its members.
        </p>

        <Heading level={3} size="heading-4">
          Requests and content
        </Heading>
        <p>
          We collect request titles, descriptions, stage changes, votes,
          comments, survey answers, and any other content you submit through the
          Service.
        </p>

        <Heading level={3} size="heading-4">
          Widget and visitor data
        </Heading>
        <p>
          When users interact with embedded Reflet widgets, we collect visitor
          identifiers (for anonymous users), user agent strings, page URLs and
          titles, referrer information, language, time zone, screen size, and
          any external user metadata provided by the host application. A report
          can also carry screenshots, the parts of the page its author points
          at, and the recent errors and warnings of the browser console.
        </p>

        <Heading level={3} size="heading-4">
          Support conversations
        </Heading>
        <p>
          If you use our support chat feature, we collect conversation messages,
          status information, and message reactions.
        </p>

        <Heading level={3} size="heading-4">
          Sessions
        </Heading>
        <p>
          When you record a session, we collect your voice, the address and
          title of the page, screenshots of the tab, and what you click, point
          at or mark. We transcribe the voice and keep the transcript; the audio
          itself is deleted once transcribed, within 24 hours at most. When
          several people talk and the person recording ticks “Several people are
          talking”, the voice is also streamed live to Mistral AI to tell voices
          apart. A few seconds of each voice stay in the recording browser so a
          paused session keeps the same labels; they are deleted with the
          finished session, or after 24 hours without activity.
        </p>

        <Heading level={3} size="heading-4">
          Usage and technical data
        </Heading>
        <p>
          We automatically collect API request logs including endpoints
          accessed, HTTP methods, status codes, user agent strings, and
          timestamps. We also collect session data to keep you logged in,
          including the IP address and browser of each login. To stop abuse, we
          count the requests and email sign-ups that come from one network. The
          count is kept under a code made from the IP address, not under the
          address itself.
        </p>
      </>
    ),
    title: "1. Information we collect",
  },
  {
    body: (
      <>
        <p>We use the information we collect to:</p>
        <ul>
          <li>Provide, maintain, and improve the Service</li>
          <li>Process transactions and send related notifications</li>
          <li>Send you technical notices, updates, and support messages</li>
          <li>Respond to your comments, questions, and requests</li>
          <li>
            Provide AI-powered features such as tag suggestions, spam detection,
            request clarification, draft replies, and release notes
          </li>
          <li>Monitor and analyze trends, usage, and activities</li>
          <li>Detect, investigate, and prevent security incidents</li>
        </ul>
      </>
    ),
    title: "2. How we use your information",
  },
  {
    body: (
      <>
        <p>
          We share your information with the following third-party service
          providers who assist us in operating the Service:
        </p>

        <LegalTable
          columns={["Service", "Purpose", "Data shared"]}
          rows={THIRD_PARTY_SERVICES}
        />

        <p>
          We may also share information when required by law, to protect our
          rights, or in connection with a business transfer.
        </p>
      </>
    ),
    title: "3. Information sharing",
  },
  {
    body: (
      <>
        <p>
          We retain your information for as long as your account is active or as
          needed to provide the Service:
        </p>
        <ul>
          <li>Login session data: 30 days</li>
          <li>
            Account data: Until you ask us to delete your account, at the
            address below
          </li>
          <li>
            Requests and workspace data: For the lifetime of the workspace
          </li>
          <li>API logs: 30 days</li>
          <li>Session voice audio: until transcribed, 24 hours at most</li>
        </ul>
      </>
    ),
    title: "4. Data retention",
  },
  {
    body: (
      <>
        <Heading level={3} size="heading-4">
          For EU residents (GDPR)
        </Heading>
        <p>You have the right to:</p>
        <ul>
          <li>Access your personal data</li>
          <li>Rectify inaccurate data</li>
          <li>Request erasure (“right to be forgotten”)</li>
          <li>Restrict processing</li>
          <li>Data portability</li>
          <li>Object to processing</li>
          <li>Withdraw consent at any time</li>
        </ul>

        <Heading level={3} size="heading-4">
          For California residents (CCPA)
        </Heading>
        <p>You have the right to:</p>
        <ul>
          <li>Know what personal information we collect</li>
          <li>Delete your personal information</li>
          <li>Opt-out of the sale of personal information</li>
          <li>Non-discrimination for exercising your rights</li>
        </ul>
        <p>We do not sell personal information as defined by the CCPA.</p>
      </>
    ),
    title: "5. Your rights",
  },
  {
    body: (
      <>
        <p>
          Your information may be transferred to and processed in countries
          other than your own, including the United States. We rely on Standard
          Contractual Clauses and other lawful mechanisms to transfer data
          outside the European Economic Area.
        </p>
      </>
    ),
    title: "6. International data transfers",
  },
  {
    body: (
      <>
        <p>
          We implement appropriate technical and organizational measures to
          protect your information, including encryption in transit (TLS),
          secure password hashing, role-based access controls, and regular
          security reviews.
        </p>
      </>
    ),
    title: "7. Security",
  },
  {
    body: (
      <>
        <p>
          The Service is not intended for children under 16. We do not knowingly
          collect personal information from children. If you believe we have
          collected such information, please contact us immediately.
        </p>
      </>
    ),
    title: "8. Children’s privacy",
  },
  {
    body: (
      <>
        <p>
          We may update this Privacy Policy from time to time. We will notify
          you of material changes by posting the new policy on this page and
          updating the effective date. Your continued use of the Service after
          changes constitutes acceptance of the updated policy.
        </p>
      </>
    ),
    title: "9. Changes to this policy",
  },
  {
    body: (
      <LegalContact>
        If you have questions about this Privacy Policy or wish to exercise your
        rights, please contact us at:
      </LegalContact>
    ),
    title: "10. Contact us",
  },
];

export function PrivacyDocument({ title }: { title: string }) {
  return (
    <LegalDocument
      changes={CHANGES}
      effectiveDate="December 22, 2026"
      intro={INTRO}
      path="/privacy"
      sections={SECTIONS}
      title={title}
    />
  );
}
