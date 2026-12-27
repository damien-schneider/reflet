import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@ctrl-ui/react/ui/table";
import { Text } from "@ctrl-ui/react/ui/typography";

import { CookiePreferences } from "@/components/cookie-preferences";
import { LegalContactSection } from "@/features/homepage/components/legal-contact-section";
import { LegalDocument } from "@/features/homepage/components/legal-document";
import { generatePageMetadata } from "@/lib/seo-config";

export const metadata = generatePageMetadata({
  description:
    "Learn how Reflet uses essential and analytics cookies, which third-party services may set cookies, and how to change your analytics choice.",
  path: "/cookies",
  title: "Cookie policy",
});

interface CookieTableProps {
  columns: readonly [string, string, string];
  identifierColumn?: boolean;
  rows: readonly (readonly [string, string, string])[];
}

function CookieTable({ columns, identifierColumn, rows }: CookieTableProps) {
  return (
    <div className="overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow>
            {columns.map((column) => (
              <TableHead key={column}>{column}</TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map(([name, purpose, detail]) => (
            <TableRow key={name}>
              <TableCell>
                <Text mono={identifierColumn}>{name}</Text>
              </TableCell>
              <TableCell className="whitespace-normal">{purpose}</TableCell>
              <TableCell className="whitespace-normal">{detail}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

const COOKIE_COLUMNS = ["Cookie", "Purpose", "Duration"] as const;

const ESSENTIAL_COOKIES = [
  [
    "better-auth.session_token",
    "Keeps you logged in to your account",
    "30 days, renewed while you use the app",
  ],
  [
    "better-auth.session_data",
    "Holds a copy of your login, to check it faster",
    "5 minutes, renewed while you use the app",
  ],
  [
    "better-auth.convex_jwt",
    "Proves your login to our database",
    "15 minutes, renewed while you use the app",
  ],
  [
    "better-auth.state",
    "Makes sure that a login with Google or GitHub ends in the browser that started it",
    "5 minutes",
  ],
  [
    "github_connect_context",
    "Remembers which organization you are connecting to GitHub",
    "10 minutes, removed when the connection is made",
  ],
] as const;

const ANALYTICS_SERVICES = [
  [
    "PostHog",
    "Product analytics and session replay, with form inputs masked",
    "Runs only after you allow analytics. Sets a ph_…_posthog cookie for 1 year, and keeps entries that start with ph_ in the storage of your browser",
  ],
  [
    "Umami",
    "Page view counts",
    "Stores nothing on your device. Not linked to your account",
  ],
] as const;

export default function CookiePolicy() {
  return (
    <LegalDocument
      effectiveDate="December 27, 2026"
      path="/cookies"
      title="Cookie policy"
    >
      <section>
        <p>
          This Cookie Policy explains how Reflet (“we,” “us,” or “our”) uses
          cookies and similar technologies when you visit our website or use our
          Service.
        </p>
      </section>

      <section>
        <h2>1. What are cookies?</h2>
        <p>
          Cookies are small text files placed on your device when you visit a
          website. They help websites remember your preferences, keep you logged
          in, and understand how you use the site. Similar technologies include
          local storage, session storage, and tracking pixels.
        </p>
      </section>

      <section>
        <h2>2. Types of cookies we use</h2>

        <h3>Essential cookies</h3>
        <p>
          These cookies are necessary for the Service to function and cannot be
          disabled. They include:
        </p>
        <CookieTable
          columns={COOKIE_COLUMNS}
          identifierColumn
          rows={ESSENTIAL_COOKIES}
        />
        <p>
          On our website, the names that start with better-auth have __Secure-
          in front.
        </p>

        <h3>Analytics</h3>
        <p>
          We use two analytics services to understand how visitors use our
          website. PostHog runs only if you allow analytics cookies; Umami runs
          for everyone because it stores nothing on your device:
        </p>
        <CookieTable
          columns={["Service", "Purpose", "Privacy note"]}
          rows={ANALYTICS_SERVICES}
        />
      </section>

      <section>
        <h2>3. Local storage</h2>
        <p>
          In addition to cookies, we keep a few things in the storage of your
          browser, until you clear the data of this site:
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
            <strong>Support conversation:</strong> On a support page without an
            account, the email address you gave and an identifier that finds
            your conversation again
          </li>
          <li>
            <strong>Login notice:</strong> The time of your last login change,
            so that other open tabs follow
          </li>
          <li>
            <strong>Emoji list:</strong> The names of all emoji, once you opened
            the emoji picker
          </li>
        </ul>
      </section>

      <section>
        <h2>4. Third-party cookies</h2>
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
            <a
              href="https://stripe.com/privacy"
              rel="noopener noreferrer"
              target="_blank"
            >
              Stripe Privacy Policy
            </a>
          </li>
          <li>
            <a
              href="https://policies.google.com/privacy"
              rel="noopener noreferrer"
              target="_blank"
            >
              Google Privacy Policy
            </a>
          </li>
          <li>
            <a
              href="https://docs.github.com/en/site-policy/privacy-policies/github-privacy-statement"
              rel="noopener noreferrer"
              target="_blank"
            >
              GitHub Privacy Statement
            </a>
          </li>
        </ul>
      </section>

      <section>
        <h2>5. Embedded widgets</h2>
        <p>
          When Reflet widgets are embedded on third-party websites, the
          following data may be collected:
        </p>
        <ul>
          <li>
            <strong>Visitor ID:</strong> A randomly generated identifier for
            anonymous users, kept in the storage of the browser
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
        <p>
          The widgets also keep the time of the last release you read, and the
          fact that you hid the feedback button. For members of the team who
          sign in to the Reflet tools on their site, the browser keeps their
          access key, their settings, and the recordings that are waiting to be
          sent.
        </p>
      </section>

      <section>
        <h2>6. Managing cookies</h2>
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
            <a
              href="https://support.google.com/chrome/answer/95647"
              rel="noopener noreferrer"
              target="_blank"
            >
              Google Chrome
            </a>
          </li>
          <li>
            <a
              href="https://support.mozilla.org/en-US/kb/cookies-information-websites-store-on-your-computer"
              rel="noopener noreferrer"
              target="_blank"
            >
              Mozilla Firefox
            </a>
          </li>
          <li>
            <a
              href="https://support.apple.com/guide/safari/manage-cookies-sfri11471/mac"
              rel="noopener noreferrer"
              target="_blank"
            >
              Safari
            </a>
          </li>
          <li>
            <a
              href="https://support.microsoft.com/en-us/microsoft-edge/delete-cookies-in-microsoft-edge-63947406-40ac-c3b8-57b9-2a946a29ae09"
              rel="noopener noreferrer"
              target="_blank"
            >
              Microsoft Edge
            </a>
          </li>
        </ul>
      </section>

      <section>
        <h2>7. Do Not Track</h2>
        <p>
          Our Service does not currently respond to Do Not Track (DNT) browser
          signals. Our analytics do not follow you across websites.
        </p>
      </section>

      <section>
        <h2>8. Changes to this policy</h2>
        <p>
          We may update this Cookie Policy from time to time. We will notify you
          of material changes by posting the updated policy and changing the
          effective date.
        </p>
      </section>

      <LegalContactSection heading="9. Contact us">
        If you have questions about this Cookie Policy, please contact us at:
      </LegalContactSection>
    </LegalDocument>
  );
}
