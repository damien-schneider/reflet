import { BASE64URL_SHA256 } from "@reflet/backend/convex/devtools/constants";
import { isAllowedRedirectUri } from "@reflet/backend/convex/devtools/redirect_uri";
import type { ConnectClient } from "./connect-devtools-copy";
import { DESKTOP_APP_CLIENT_PARAM } from "./connect-devtools-copy";

/** The address of the page, as it came in. */
export interface ConnectLink {
  client: string | null;
  codeChallenge: string | null;
  publicKey: string | null;
  redirectUri: string | null;
  state: string | null;
}

export interface ConnectRequest {
  client: ConnectClient;
  codeChallenge: string;
  publicKey: string;
  redirectUri: string;
  serverOrigin: string;
  state: string;
}

export const connectClientOf = ({ client }: ConnectLink): ConnectClient =>
  client === DESKTOP_APP_CLIENT_PARAM ? "desktopApp" : "devServer";

/** Null when a part is missing, malformed or points away from this computer. */
export function parseConnectLink(link: ConnectLink): ConnectRequest | null {
  const { codeChallenge, publicKey, redirectUri, state } = link;
  if (!(codeChallenge && publicKey && redirectUri && state)) {
    return null;
  }
  const isTrusted =
    isAllowedRedirectUri(redirectUri) &&
    BASE64URL_SHA256.test(codeChallenge) &&
    BASE64URL_SHA256.test(state) &&
    publicKey.startsWith("fb_pub_");
  if (!isTrusted) {
    return null;
  }
  return {
    client: connectClientOf(link),
    codeChallenge,
    publicKey,
    redirectUri,
    serverOrigin: new URL(redirectUri).origin,
    state,
  };
}

/** Where signing in comes back to. */
export function connectReturnPath(request: ConnectRequest): string {
  const params = new URLSearchParams({
    code_challenge: request.codeChallenge,
    public_key: request.publicKey,
    redirect_uri: request.redirectUri,
    state: request.state,
  });
  if (request.client === "desktopApp") {
    params.set("client", DESKTOP_APP_CLIENT_PARAM);
  }
  return `/auth/devtools?${params}`;
}
