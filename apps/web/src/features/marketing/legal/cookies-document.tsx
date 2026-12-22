import { Heading, TextLink } from "@ctrl-ui/react/ui/typography";
import { CookiePreferences } from "@/components/cookie-preferences";
import { LegalContact } from "@/features/marketing/legal/legal-contact";
import type { LegalChanges } from "@/features/marketing/legal/legal-document";
import { LegalDocument } from "@/features/marketing/legal/legal-document";
import type { LegalSection } from "@/features/marketing/legal/legal-section";
import { LegalTable } from "@/features/marketing/legal/legal-table";

const COOKIE_COLUMNS = ["Cookie", "Purpose", "Duration"] as const;

const ESSENTIAL_COOKIES = [
  [
    "better-auth.session_token",
    "Keeps you logged in to your account",
    "30 days",
  ],
  [
    "better-auth.convex_jwt",
    "Proves your login to our database while you use the app",
    "15 minutes, renewed while you are logged in",
  ],
  [
    "github_connect_context",
    "Remembers which workspace you are connecting to GitHub",
    "10 minutes, removed when the connection is made",
  ],
] as const;

const ANALYTICS_SERVICES = [
  [
    "PostHog",
    "Product analytics and session replay, with form inputs masked",
    "Runs only after you allow analytics. Sets a ph_…_posthog cookie for 1 year",
  ],
  [
    "Umami",
    "Page view counts",
    "No personal data collected, no cookies stored",
  ],
] as const;

const INTRO =
  "This Cookie Policy explains how Reflet (“we,” “us,” or “our”) uses cookies and similar technologies when you visit our website or use our Service.";

/** Shown under the introduction until the next version replaces it. */
const CHANGES: LegalChanges = {
  items: [
    "The second essential cookie is named as the Service sets it: better-auth.convex_jwt (section 2). There is no csrf_token cookie.",
    "The cookie used while you connect GitHub is listed (section 2).",
    "The list of what the Service and its widgets keep in the storage of your browser is complete (sections 3 and 5).",
  ],
  since: "December 5, 2026",
};

const SECTIONS: readonly LegalSection[] = [
  {
    body: (
      <>
        <p>
          Cookies are small text files placed on your device when you visit a
          website. They help websites remember your preferences, keep you logged
          in, and understand how you use the site. Similar technologies include
          local storage, session storage, and tracking pixels.
        </p>
      </>
    ),
    title: "1. What are cookies?",
  },
  {
    body: (
      <>
        <Heading level={3} size="heading-4">
          Essential cookies
        </Heading>
        <p>
          These cookies are necessary for the Service to function and cannot be
          disabled. They include:
        </p>
        <LegalTable
          columns={COOKIE_COLUMNS}
          hasCodeNames
          rows={ESSENTIAL_COOKIES}
        />

        <Heading level={3} size="heading-4">
          Analytics
        </Heading>
        <p>
          We use two analytics services to understand how visitors use our
          website. PostHog runs only if you allow analytics cookies; Umami runs
          for everyone because it stores nothing on your device:
        </p>
        <LegalTable
          columns={["Service", "Purpose", "Privacy note"]}
          rows={ANALYTICS_SERVICES}
        />
      </>
    ),
    title: "2. Types of cookies we use",
  },
  {
    body: (
      <>
        <p>
          In addition to cookies, we keep a few things in the storage of your
          browser. They stay on your device:
        </p>
        <ul>
          <li>
            <strong>Cookie choice:</strong> Whether you allowed analytics
            cookies
          </li>
          <li>
            <strong>Theme preference:</strong> Your light/dark mode selection
          </li>
          <li>
            <strong>Last workspace:</strong> The workspace you opened last, so
            Reflet opens it again
          </li>
          <li>
            <strong>Reply drafts:</strong> Replies you started and have not
            sent, until you close the tab
          </li>
          <li>
            <strong>Interrupted action:</strong> A vote, comment or request you
            started before signing in, for 20 minutes at most
          </li>
          <li>
            <strong>Support conversation:</strong> A key that lets you read your
            own conversation on a support page without an account
          </li>
          <li>
            <strong>Documentation:</strong> The framework and package manager
            you picked for code examples
          </li>
        </ul>
      </>
    ),
    title: "3. Local storage",
  },
  {
    body: (
      <>
        <p>Some third-party services we integrate may set their own cookies:</p>
        <ul>
          <li>
            <strong>Stripe:</strong> Payment processing cookies for checkout
            sessions
          </li>
          <li>
            <strong>Google:</strong> OAuth authentication cookies when signing
            in with your Google account
          </li>
          <li>
            <strong>GitHub:</strong> OAuth authentication cookies when signing
            in with or connecting your GitHub account
          </li>
        </ul>
        <p>
          These cookies are governed by the respective third-party privacy
          policies:
        </p>
        <ul>
          <li>
            <TextLink
              href="https://stripe.com/privacy"
              rel="noopener noreferrer"
              target="_blank"
            >
              Stripe Privacy Policy
            </TextLink>
          </li>
          <li>
            <TextLink
              href="https://policies.google.com/privacy"
              rel="noopener noreferrer"
              target="_blank"
            >
              Google Privacy Policy
            </TextLink>
          </li>
          <li>
            <TextLink
              href="https://docs.github.com/en/site-policy/privacy-policies/github-privacy-statement"
              rel="noopener noreferrer"
              target="_blank"
            >
              GitHub Privacy Statement
            </TextLink>
          </li>
        </ul>
      </>
    ),
    title: "4. Third-party cookies",
  },
  {
    body: (
      <>
        <p>
          When Reflet widgets are embedded on third-party websites, the
          following data may be collected:
        </p>
        <ul>
          <li>
            <strong>Visitor ID:</strong> A randomly generated identifier for
            anonymous users and survey answers, kept in the storage of the
            browser
          </li>
          <li>
            <strong>Widget state:</strong> Which release was read last, and
            where the feedback button was moved or whether it was hidden, kept
            in the storage of the browser
          </li>
          <li>
            <strong>Page URL:</strong> The URL where the widget is embedded
          </li>
          <li>
            <strong>User agent:</strong> Browser and device information
          </li>
        </ul>
        <p>
          This data is used to enable feedback submission and support
          conversations. It is not used for cross-site tracking.
        </p>
      </>
    ),
    title: "5. Embedded widgets",
  },
  {
    body: (
      <>
        <p>
          Allow or decline analytics cookies at any time. The page reloads to
          apply your choice.
        </p>
        <CookiePreferences />
        <p>
          You can also control cookies through your browser settings. Most
          browsers allow you to:
        </p>
        <ul>
          <li>View what cookies are stored</li>
          <li>Delete individual or all cookies</li>
          <li>Block cookies from specific or all websites</li>
          <li>Set preferences for cookie acceptance</li>
        </ul>
        <p>
          Please note that blocking essential cookies may prevent you from using
          certain features of the Service, including logging in.
        </p>

        <p>For more information on managing cookies in popular browsers:</p>
        <ul>
          <li>
            <TextLink
              href="https://support.google.com/chrome/answer/95647"
              rel="noopener noreferrer"
              target="_blank"
            >
              Google Chrome
            </TextLink>
          </li>
          <li>
            <TextLink
              href="https://support.mozilla.org/en-US/kb/cookies-information-websites-store-on-your-computer"
              rel="noopener noreferrer"
              target="_blank"
            >
              Mozilla Firefox
            </TextLink>
          </li>
          <li>
            <TextLink
              href="https://support.apple.com/guide/safari/manage-cookies-sfri11471/mac"
              rel="noopener noreferrer"
              target="_blank"
            >
              Safari
            </TextLink>
          </li>
          <li>
            <TextLink
              href="https://support.microsoft.com/en-us/microsoft-edge/delete-cookies-in-microsoft-edge-63947406-40ac-c3b8-57b9-2a946a29ae09"
              rel="noopener noreferrer"
              target="_blank"
            >
              Microsoft Edge
            </TextLink>
          </li>
        </ul>
      </>
    ),
    title: "6. Managing cookies",
  },
  {
    body: (
      <>
        <p>
          Our Service does not currently respond to Do Not Track (DNT) browser
          signals. However, we use privacy-focused analytics that do not track
          individual users across websites.
        </p>
      </>
    ),
    title: "7. Do Not Track",
  },
  {
    body: (
      <>
        <p>
          We may update this Cookie Policy from time to time. We will notify you
          of material changes by posting the updated policy and changing the
          effective date. Your continued use of the Service after changes
          constitutes acceptance.
        </p>
      </>
    ),
    title: "8. Changes to this policy",
  },
  {
    body: (
      <LegalContact>
        If you have questions about this Cookie Policy, please contact us at:
      </LegalContact>
    ),
    title: "9. Contact us",
  },
];

export function CookiesDocument({ title }: { title: string }) {
  return (
    <LegalDocument
      changes={CHANGES}
      effectiveDate="December 22, 2026"
      intro={INTRO}
      path="/cookies"
      sections={SECTIONS}
      title={title}
    />
  );
}
