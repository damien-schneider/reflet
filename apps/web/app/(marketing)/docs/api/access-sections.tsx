import { REFERENCE_PAGES } from "@/components/docs/catalogue/reference-pages";
import { CodeBlock } from "@/components/docs/code/code-block";
import {
  DocsSection,
  DocsSubsection,
} from "@/components/docs/page/docs-section";
import {
  DocsList,
  DocsNote,
  DocsText,
} from "@/components/docs/prose/docs-prose";
import { ReferenceTable } from "@/components/docs/reference/reference-table";
import {
  ERROR_ROWS,
  FIRST_CALL,
  KEY_ROWS,
  LIMIT_ROWS,
  SESSION_ROUTES,
  SIGNED_HEADERS,
} from "./request-facts";

const PAGE = REFERENCE_PAGES.api;

export function FirstCallSection() {
  return (
    <DocsSection id="base-url" page={PAGE}>
      <DocsText>
        Create a key in Developers, Keys. The key also says which workspace you
        mean, so no call takes a workspace id.
      </DocsText>
      <CodeBlock code={FIRST_CALL} language="bash" />
      <DocsText>
        Answers are JSON. Creating something returns 201, the rest 200. If you
        run Reflet yourself, use your own backend address, the one that ends in
        `.convex.site`.
      </DocsText>
    </DocsSection>
  );
}

export function AuthenticationSection() {
  return (
    <DocsSection id="authentication" page={PAGE}>
      <ReferenceTable
        columns={[
          { kind: "name", label: "Key" },
          { kind: "text", label: "What it opens" },
        ]}
        rows={KEY_ROWS}
      />
      <DocsText>
        A public key can carry a list of domains. Calls then need a matching
        `Origin` or `Referer`, port included, and get 403 without one.
        `*.example.com` covers subdomains and not `example.com` itself. This
        keeps other sites from using your key. It does not prove who a person
        is, because anything outside a browser can send these headers.
      </DocsText>
      <DocsSubsection id="user-token" title="Act for a person">
        <DocsText>
          Sign the person’s id on your server with `signUser` and the secret
          key, and send the token along. [Sign users on your
          server](/docs/sdk/installation#user-signing) has the code.
        </DocsText>
        <CodeBlock code={SIGNED_HEADERS} language="text" />
        <DocsList
          items={[
            "Voting, commenting and following need a valid token. An expired or wrong one gets 401.",
            "Posting a request with a wrong token still works, without a name, unless the workspace only takes signed-in people.",
            "The token stands for a person who uses your app, never for a member of your team.",
          ]}
        />
      </DocsSubsection>
      <DocsNote>
        Never put a secret key in a browser, an address or a repository. Turn a
        leaked key off in Developers, Keys. It stops at once.
      </DocsNote>
    </DocsSection>
  );
}

export function MemberSection() {
  return (
    <DocsSection id="sdk-transports" page={PAGE}>
      <DocsText>
        Tools for your team and recordings sign in a member instead of using a
        key. Use the SDK for them. [Developer tools](/docs/sdk/devtools#access)
        explains the access, and [recordings](/docs/sdk/devtools#sessions) the
        flow.
      </DocsText>
      <DocsList
        items={[
          "`POST /devtools/token` trades a connect code for an `fb_dev_` token, and `POST /devtools/revoke` ends it. It can read requests, post internal ones and attach screenshots.",
          "`POST /team/token` and `POST /team/revoke` do the same for `fb_team_` tokens, which only work on the site they were made for.",
          "Both can call the routes below.",
        ]}
      />
      <CodeBlock
        code={SESSION_ROUTES}
        language="text"
        title="After /api/v1/sessions"
      />
    </DocsSection>
  );
}

export function LimitsSection() {
  return (
    <DocsSection id="rate-limiting" page={PAGE}>
      <ReferenceTable
        columns={[
          { kind: "text", label: "Calls per minute" },
          { kind: "text", label: "One visitor" },
          { kind: "text", label: "All visitors" },
        ]}
        rows={LIMIT_ROWS}
      />
      <DocsText>
        This is what a public key allows. A visitor is the signed-in user, or
        else the network the call comes from. A secret key has 300 of these
        writes per minute in total. Reading has no limit. A 429 carries no
        `Retry-After` header. Its `error` says how long to wait.
      </DocsText>
    </DocsSection>
  );
}

export function ErrorsSection() {
  return (
    <DocsSection id="errors" page={PAGE}>
      <DocsText>
        An error is JSON too, with a sentence for you in `error`.
      </DocsText>
      <CodeBlock
        code={'{ "error": "Feedback ID is required" }'}
        language="json"
      />
      <ReferenceTable
        columns={[
          { kind: "name", label: "Status" },
          { kind: "text", label: "What happened" },
        ]}
        rows={ERROR_ROWS}
      />
      <DocsText>
        When the network drops during a write, look first and retry second. A
        second vote takes the first one back, and a second create makes a second
        request.
      </DocsText>
    </DocsSection>
  );
}
