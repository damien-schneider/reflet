export type Stack = "react" | "script";
export type Identity = "named" | "nobody" | "signed";

export const STACKS: readonly { label: string; stack: Stack }[] = [
  { label: "React", stack: "react" },
  { label: "Any other site", stack: "script" },
];

export const IDENTITIES: readonly {
  can: string;
  identity: Identity;
  name: string;
  when: string;
}[] = [
  {
    can: "Reports, with an email if they choose",
    identity: "nobody",
    name: "Nobody",
    when: "Most of your visitors",
  },
  {
    can: "Reports under their name",
    identity: "named",
    name: "Named",
    when: "When your app passes a name",
  },
  {
    can: "Votes, comments and follows too",
    identity: "signed",
    name: "Signed",
    when: "When your server signs them",
  },
];

const SCRIPT_URL = "https://www.reflet.app/widget/reflet-feedback.v1.js";
const EXAMPLE_KEY = "fb_pub_xxx";

const REACT_PROPS: Record<Identity, string> = {
  named: "\n  user={{ id: user.id, name: user.name }}",
  nobody: "",
  signed: "\n  userToken={token}",
};

const SCRIPT_CONFIG: Record<Identity, string> = {
  named: '\n    user: { id: "42", name: "Sofia Klein" },',
  nobody: "",
  signed: "\n    userToken: tokenFromYourServer,",
};

/** What goes in the app. */
export function appSample(stack: Stack, identity: Identity) {
  if (stack === "react") {
    return `import { RefletFeedback } from "reflet-sdk/feedback";

<RefletFeedback
  publicKey={KEY}${REACT_PROPS[identity]}
/>`;
  }
  return `<script>
  window.Reflet = {
    publicKey: "${EXAMPLE_KEY}",${SCRIPT_CONFIG[identity]}
  };
</script>
<script src="${SCRIPT_URL}" defer></script>`;
}

/** What goes on the server, or null when there is nothing to do there. */
export function serverSample(identity: Identity) {
  return identity === "signed"
    ? `// runs on your server, never in the browser
import { signUser } from "reflet-sdk/server";

const { token } = await signUser(
  { id: user.id, email: user.email, name: user.name },
  REFLET_SECRET_KEY
);`
    : null;
}
