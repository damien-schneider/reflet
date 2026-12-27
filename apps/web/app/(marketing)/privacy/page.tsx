import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@ctrl-ui/react/ui/table";
import Link from "next/link";

import {
  LegalContactSection,
  LegalEmailLink,
} from "@/features/homepage/components/legal-contact-section";
import { LegalDocument } from "@/features/homepage/components/legal-document";
import { PUBLISHER } from "@/lib/publisher";
import { generatePageMetadata } from "@/lib/seo-config";

export const metadata = generatePageMetadata({
  description:
    "Learn how Reflet collects, uses, and protects your personal information. Understand your GDPR and CCPA privacy rights and how to request data deletion.",
  path: "/privacy",
  title: "Privacy policy",
});

const THIRD_PARTY_SERVICES = [
  {
    dataShared: "Customer ID, subscription details",
    purpose: "Payment processing",
    service: "Stripe",
  },
  {
    dataShared: "Email addresses, notification content",
    purpose: "Email delivery",
    service: "Resend",
  },
  {
    dataShared: "All user and organization data",
    purpose: "Database and backend",
    service: "Convex",
  },
  {
    dataShared: "IP address, browser and page address of each visit",
    purpose: "Hosting the web app",
    service: "Vercel",
  },
  {
    dataShared:
      "Pages visited, clicks, browser, name and email address once you are logged in. Form inputs are masked.",
    purpose:
      "Product analytics and session replay, only after you allow analytics",
    service: "PostHog",
  },
  {
    dataShared:
      "Page address and title, referrer, browser, screen size, language and approximate location, not linked to your account",
    purpose: "Page view counts with Umami, on a server we rent",
    service: "OVH",
  },
  {
    dataShared: "Notification content, encrypted for your browser",
    purpose: "Delivering push notifications, when you turn them on",
    service: "Browser maker",
  },
  {
    dataShared: "Account info, repository data",
    purpose: "OAuth and issue sync",
    service: "GitHub",
  },
  {
    dataShared: "Account info",
    purpose: "OAuth",
    service: "Google",
  },
  {
    dataShared:
      "Feedback content, commits, session audio and transcripts for AI processing. Session audio and transcripts only go to providers that keep nothing (zero data retention).",
    purpose:
      "Routing AI requests to the company that runs the model, which it picks for each request",
    service: "OpenRouter",
  },
  {
    dataShared: "Feedback titles and descriptions",
    purpose:
      "Suggesting tags, spotting spam and duplicates, through OpenRouter",
    service: "TypeSafe AI",
  },
  {
    dataShared: "Session voice audio, under zero data retention",
    purpose: "Transcribing sessions, through OpenRouter",
    service: "ElevenLabs",
  },
  {
    dataShared:
      "Session voice audio, streamed live. Kept for up to 30 days, never used for training.",
    purpose:
      "Telling voices apart, only when “Several people are talking” is ticked",
    service: "Mistral AI",
  },
];

export default function PrivacyPolicy() {
  return (
    <LegalDocument
      effectiveDate="December 27, 2026"
      path="/privacy"
      title="Privacy policy"
    >
      <section>
        <p>
          This Privacy Policy describes how Reflet (“we,” “us,” or “our”)
          collects, uses, and shares information about you when you use our
          product feedback and roadmap management platform (the “Service”).{" "}
          {PUBLISHER.name} operates Reflet. Section 10 says how to reach us.
        </p>
        <p>
          We are responsible for the data of accounts, payments and visits to
          this site. What an organization collects with Reflet, such as
          feedback, support messages, survey answers and sessions, is the
          responsibility of that organization. We handle it on its behalf, so
          ask the organization first. If you cannot reach it, write to us.
        </p>
      </section>

      <section>
        <h2>1. Information we collect</h2>

        <h3>Account information</h3>
        <p>
          When you create an account, we collect your email address, name
          (optional), and password (stored in hashed form). If you sign in via
          GitHub OAuth, we also receive your GitHub username, avatar, and
          account type. If you sign in via Google OAuth, we receive your Google
          email address, name, and profile picture.
        </p>

        <h3>Organization data</h3>
        <p>
          When you create or join an organization, we collect the organization
          name, slug, logo, branding preferences (colors), and team member
          information including roles and email addresses.
        </p>

        <h3>Feedback and content</h3>
        <p>
          We collect feedback titles, descriptions, status updates, votes,
          comments, survey answers, and any other content you submit through the
          Service.
        </p>
        <p>
          The organization you write to sees what you send, and your email
          address if you gave it. On a public board, anyone can read published
          feedback and comments, with the name and picture of the person who
          commented.
        </p>

        <h3>Widget and visitor data</h3>
        <p>
          When users interact with embedded Reflet widgets, we collect visitor
          identifiers (for anonymous users), user agent strings, page URLs and
          titles, referrer information, language, time zone, screen size, and
          any external user metadata provided by the host application. A report
          can also carry screenshots, the parts of the page its author points
          at, and the messages of the browser console.
        </p>

        <h3>Support conversations</h3>
        <p>
          If you use our support chat feature, we collect conversation messages,
          status information, and message reactions. If you write to an
          organization by email, we also collect your email and its attachments.
        </p>

        <h3>Sessions</h3>
        <p>
          When you record a session, we collect your voice, the address and
          title of the page, screenshots of the tab, and what you click, point
          at or mark. We transcribe the voice and keep the transcript; the audio
          itself is deleted once transcribed, within about 24 hours. When
          several people talk and the person recording ticks “Several people are
          talking”, the voice is also streamed live to Mistral AI to tell voices
          apart. A few seconds of each voice stay in the recording browser so a
          paused session keeps the same labels; they are deleted with the
          finished session, or after 24 hours without activity.
        </p>

        <h3>Usage and technical data</h3>
        <p>
          We log the API requests that fail: endpoint, HTTP method, status code,
          user agent string, and timestamp. We also collect session data to keep
          you logged in, including the IP address and browser of each login.
        </p>
      </section>

      <section>
        <h2>2. How we use your information</h2>
        <p>We use the information we collect to:</p>
        <ul>
          <li>Provide, maintain, and improve the Service</li>
          <li>Process transactions and send related notifications</li>
          <li>Send you technical notices, updates, and support messages</li>
          <li>Respond to your comments, questions, and requests</li>
          <li>
            Provide AI-powered features such as tag suggestions, spam and
            duplicate detection, feedback clarification, draft replies, and
            release notes
          </li>
          <li>Monitor and analyze trends, usage, and activities</li>
          <li>Detect, investigate, and prevent security incidents</li>
        </ul>

        <h3>Legal bases (GDPR)</h3>
        <ul>
          <li>
            <strong>Our contract with you:</strong> your account, your
            organization, payments, support, and the features you use
          </li>
          <li>
            <strong>Your consent:</strong> PostHog analytics, and emails about
            new releases when you subscribe to them
          </li>
          <li>
            <strong>Our legitimate interest:</strong> receiving feedback from
            people without an account, keeping the Service safe, fixing errors,
            and counting page views
          </li>
          <li>
            <strong>Our legal obligations:</strong> keeping invoices, and
            answering authorities
          </li>
        </ul>
      </section>

      <section>
        <h2>3. Information sharing</h2>
        <p>
          We share your information with the following third-party service
          providers who assist us in operating the Service:
        </p>

        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Service</TableHead>
                <TableHead>Purpose</TableHead>
                <TableHead>Data shared</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {THIRD_PARTY_SERVICES.map((entry) => (
                <TableRow key={entry.service}>
                  <TableCell>{entry.service}</TableCell>
                  <TableCell className="whitespace-normal">
                    {entry.purpose}
                  </TableCell>
                  <TableCell className="whitespace-normal">
                    {entry.dataShared}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>

        <p>
          Organizations can also send their data to tools they choose, such as
          GitHub or their own webhooks.
        </p>
        <p>
          We may also share information when required by law, to protect our
          rights, or in connection with a business transfer.
        </p>
      </section>

      <section>
        <h2>4. Data retention</h2>
        <p>
          We retain your information for as long as your account is active or as
          needed to provide the Service:
        </p>
        <ul>
          <li>Login session data: 30 days, renewed while you use the app</li>
          <li>Account data: Until you ask us to delete your account</li>
          <li>
            Feedback and organization data: Until the organization deletes it or
            asks us to. Deleted feedback stays in the trash for 30 days
          </li>
          <li>API logs: 30 days, then a daily job deletes them</li>
          <li>
            Session voice audio: Until transcribed, about 24 hours at most
          </li>
          <li>
            Email addresses that unsubscribed, bounced or reported us as spam:
            Kept, so that we do not write to them again
          </li>
          <li>Copies of the emails we sent: Until you ask us to delete them</li>
          <li>Invoices: 10 years, as French law requires</li>
        </ul>
      </section>

      <section>
        <h2>5. Your rights</h2>

        <h3>For EU residents (GDPR)</h3>
        <p>You have the right to:</p>
        <ul>
          <li>Access your personal data</li>
          <li>Rectify inaccurate data</li>
          <li>Request erasure (“right to be forgotten”)</li>
          <li>Restrict processing</li>
          <li>Data portability</li>
          <li>Object to processing</li>
          <li>
            Withdraw consent at any time, on the{" "}
            <Link href="/cookies">Cookie policy</Link> page for analytics
          </li>
        </ul>
        <p>
          To use these rights, write to <LegalEmailLink />. We answer within one
          month. You can also complain to the CNIL, the French data protection
          authority, at{" "}
          <a
            href="https://www.cnil.fr/fr/adresser-une-plainte"
            rel="noopener noreferrer"
            target="_blank"
          >
            cnil.fr
          </a>
          , or to the authority of your country.
        </p>

        <h3>For California residents (CCPA)</h3>
        <p>You have the right to:</p>
        <ul>
          <li>Know what personal information we collect</li>
          <li>Delete your personal information</li>
          <li>Opt-out of the sale of personal information</li>
          <li>Non-discrimination for exercising your rights</li>
        </ul>
        <p>We do not sell personal information as defined by the CCPA.</p>
      </section>

      <section>
        <h2>6. International data transfers</h2>
        <p>
          Convex, Vercel, Stripe, Resend, GitHub, Google and OpenRouter process
          data in the United States. Their terms rely on the Standard
          Contractual Clauses of the European Commission, on the EU-US Data
          Privacy Framework, or on both. Write to us for a copy. OpenRouter can
          pass a request to a company in another country. ElevenLabs, which
          transcribes sessions, also stores data in the United States. PostHog
          stores its data in the European Union.
        </p>
      </section>

      <section>
        <h2>7. Security</h2>
        <p>
          We implement appropriate technical and organizational measures to
          protect your information, including encryption in transit (TLS),
          secure password hashing, and role-based access controls.
        </p>
      </section>

      <section>
        <h2>8. Children’s privacy</h2>
        <p>
          The Service is not intended for children under 16. We do not knowingly
          collect personal information from children. If you believe we have
          collected such information, please contact us immediately.
        </p>
      </section>

      <section>
        <h2>9. Changes to this policy</h2>
        <p>
          We may update this Privacy Policy from time to time. We will notify
          you of material changes by posting the new policy on this page and
          updating the effective date.
        </p>
      </section>

      <LegalContactSection heading="10. Contact us">
        If you have questions about this Privacy Policy or wish to exercise your
        rights, please contact us at:
      </LegalContactSection>
    </LegalDocument>
  );
}
