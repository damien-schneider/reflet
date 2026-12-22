import { docsMetadata } from "@/components/docs/catalogue/docs-metadata";
import { SDK_PAGES } from "@/components/docs/catalogue/sdk-pages";
import { CodeBlock } from "@/components/docs/code/code-block";
import { InstallCommand } from "@/components/docs/code/install-command";
import { DocsPage } from "@/components/docs/page/docs-page";
import { DocsSection } from "@/components/docs/page/docs-section";
import {
  DocsList,
  DocsNote,
  DocsText,
} from "@/components/docs/prose/docs-prose";
import { PropsTable } from "@/components/docs/reference/props-table";

const PAGE = SDK_PAGES.installation;

export const metadata = docsMetadata(PAGE);

const CLIENT = `import { Reflet } from "reflet-sdk";

const reflet = new Reflet({ publicKey: "fb_pub_xxx" });

const { name, statuses } = await reflet.getConfig();`;

const SIGNING = `import { signUser } from "reflet-sdk/server";

interface SignedInUser {
  id: string;
  email?: string;
  name?: string;
}

// Call it with the person your own session says is signed in.
export async function createRefletToken(user: SignedInUser) {
  const secretKey = process.env.REFLET_SECRET_KEY;
  if (!secretKey) {
    throw new Error("REFLET_SECRET_KEY is missing");
  }
  const { token } = await signUser(user, secretKey);
  return token;
}`;

const WITH_TOKEN = `import { Reflet } from "reflet-sdk";

export function createUserClient(userToken: string) {
  return new Reflet({ publicKey: "fb_pub_xxx", userToken });
}`;

const CHANGES = `import type { Reflet } from "reflet-sdk";

export function signIn(reflet: Reflet, token: string) {
  reflet.setUserToken(token);
}

export function signOut(reflet: Reflet) {
  reflet.setUserToken(undefined);
}`;

const OPTIONS = [
  {
    description: "Your public key. Safe in the browser.",
    name: "publicKey",
    required: true,
    type: "string",
  },
  {
    description: "Made by your server. It proves who the person is.",
    name: "userToken",
    type: "string",
  },
  {
    description:
      "`{ id, email?, name? }`. Names the author of a request, without proof. Not enough to vote, comment or follow.",
    name: "user",
    type: "RefletUser",
  },
  {
    description:
      "Your own backend, if you run Reflet yourself. Not the address of your portal.",
    name: "baseUrl",
    type: "string",
  },
] as const;

function SigningSection() {
  return (
    <DocsSection id="user-signing" page={PAGE}>
      <DocsText>
        Voting, commenting and following need to know who somebody is. Your
        server says so: it signs the id of the signed-in person with the secret
        key of the same pair, and the browser only ever sees the token.
      </DocsText>
      <CodeBlock code={SIGNING} language="ts" title="On your server" />
      <CodeBlock code={WITH_TOKEN} language="ts" title="In your app" />
      <DocsNote>
        Take the id from your own session. If you sign an id the browser sent,
        anyone can act as anyone.
      </DocsNote>
      <DocsList
        items={[
          "A token works for 24 hours. Pass seconds as the third argument to change that. `signUser` also returns `expiresAt`, in milliseconds.",
          "Nothing refreshes it for you. Ask your server for a new one before it ends.",
          "`verifyUser(token, secretKey)` returns the person, or `null` when the token is wrong or too old.",
          "`avatar` and `metadata` are only stored from a signed token.",
        ]}
      />
    </DocsSection>
  );
}

export default function SdkInstallationPage() {
  return (
    <DocsPage page={PAGE}>
      <DocsSection id="install" page={PAGE}>
        <InstallCommand packages="reflet-sdk" />
        <DocsText>
          The client needs `fetch`. Signing needs Node.js 18 or an edge runtime
          with Web Crypto. The React parts need React and React DOM 18 or 19,
          and the Vite plugin needs Vite 5.
        </DocsText>
      </DocsSection>
      <DocsSection id="configuration" page={PAGE}>
        <CodeBlock code={CLIENT} language="ts" />
        <PropsTable nameLabel="Option" props={OPTIONS} />
        <DocsText>
          Never put the secret key in a component, a public environment variable
          or your repository. For work on your server, such as moving a request
          to another stage, call the [API](/docs/api#admin-api) with it.
        </DocsText>
      </DocsSection>
      <SigningSection />
      <DocsSection id="identity-changes" page={PAGE}>
        <CodeBlock code={CHANGES} language="ts" />
        <DocsText>
          `setUser` takes a plain `user` instead of a token, without proof. Each
          of the two clears the other. In React, change the props of
          [`RefletProvider`](/docs/sdk/react-hooks#provider) instead.
        </DocsText>
      </DocsSection>
    </DocsPage>
  );
}
