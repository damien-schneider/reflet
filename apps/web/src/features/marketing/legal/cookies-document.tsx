import { Heading, TextLink } from "@ctrl-ui/react/ui/typography";
import { CookiePreferences } from "@/components/cookie-preferences";
import {
  ANALYTICS_SERVICES,
  BROWSER_STORAGE,
  ESSENTIAL_COOKIES,
  WIDGET_STORAGE,
} from "@/features/marketing/legal/cookies-tables";
import { LegalContact } from "@/features/marketing/legal/legal-contact";
import type { LegalChanges } from "@/features/marketing/legal/legal-document";
import { LegalDocument } from "@/features/marketing/legal/legal-document";
import type { LegalSection } from "@/features/marketing/legal/legal-section";
import { LegalTable } from "@/features/marketing/legal/legal-table";

const COOKIE_COLUMNS = ["Cookie", "Purpose", "Duration"] as const;
const STORAGE_COLUMNS = ["What", "What it holds", "Duration"] as const;

const INTRO =
  "This Cookie Policy explains how Reflet (“we,” “us,” or “our”) uses cookies and similar technologies when you visit our website or use our Service.";

/** Shown under the introduction until the next version replaces it. */
const CHANGES: LegalChanges = {
  items: [
    "The second essential cookie is named as the Service sets it: better-auth.convex_jwt (section 2). There is no csrf_token cookie.",
    "The cookies used while you connect GitHub, or log in with Google or GitHub, are listed (section 2).",
    "The lists of what the Service and its widgets keep in the storage of your browser are complete, and say for how long (sections 3 and 5).",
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
          local storage, session storage, browser databases, and tracking
          pixels.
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
        <p>
          Over a secure connection, the names that start with better-auth have
          __Secure- in front.
        </p>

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
        <LegalTable columns={STORAGE_COLUMNS} rows={BROWSER_STORAGE} />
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
          When Reflet widgets are embedded on third-party websites, they keep
          the following in the storage of the browser. The widgets on our own
          pages do the same:
        </p>
        <LegalTable columns={STORAGE_COLUMNS} rows={WIDGET_STORAGE} />
        <p>The following data may be collected as well:</p>
        <ul>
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
