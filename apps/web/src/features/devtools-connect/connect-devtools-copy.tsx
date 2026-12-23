import type { ReactNode } from "react";

export type ConnectClient = "desktopApp" | "devServer";

interface ConsentTarget {
  organizationName: string;
  serverOrigin: string;
}

interface ConnectCopy {
  approveFailed: string;
  approveLabel: string;
  approvingLabel: string;
  consent: (target: ConsentTarget) => ReactNode;
  invalidLink: string;
  redirecting: string;
  signIn: string;
  title: string;
  unknownKey: string;
}

export const DESKTOP_APP_CLIENT_PARAM = "desktop";

export const CONNECT_COPY: Record<ConnectClient, ConnectCopy> = {
  desktopApp: {
    approveFailed: "Couldn’t sign the app in. Try again.",
    approveLabel: "Sign in",
    approvingLabel: "Signing in…",
    consent: ({ organizationName }) => (
      <>
        The app will record sessions, and read and add internal feedback in{" "}
        <strong>{organizationName}</strong>, as you. Continue only if you just
        pressed Sign in with Reflet in that app.
      </>
    ),
    invalidLink:
      "This link is incomplete or too old. Sign in again from the app.",
    redirecting: "Going back to the app…",
    signIn: "Sign in to Reflet to go on in the desktop app.",
    title: "Sign in to a desktop app",
    unknownKey:
      "The key in this app isn’t active on Reflet. Ask whoever set it up to check the key.",
  },
  devServer: {
    approveFailed: "Couldn’t connect your dev server. Try again.",
    approveLabel: "Connect",
    approvingLabel: "Connecting…",
    consent: ({ organizationName, serverOrigin }) => (
      <>
        Reflet devtools on <strong>{serverOrigin}</strong> will record sessions,
        and read and add internal feedback in{" "}
        <strong>{organizationName}</strong>, as you. Continue only if you just
        pressed Connect on your own dev server.
      </>
    ),
    invalidLink:
      "This link is incomplete or too old. Start again from the devtools panel.",
    redirecting: "Going back to your dev server…",
    signIn: "Sign in to Reflet to connect it.",
    title: "Connect your dev server",
    unknownKey:
      "The key on this dev server isn’t active on Reflet. Copy it again from Developers, then Keys, and start over from the devtools panel.",
  },
};
