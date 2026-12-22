import { BASE_URL } from "@/lib/seo-config";

export type InstallTarget = "next" | "react" | "script" | "vite";

export const INSTALL_TARGETS = [
  { label: "Next.js", value: "next" },
  { label: "Vite", value: "vite" },
  { label: "another React app", value: "react" },
  { label: "any other site", value: "script" },
] as const satisfies readonly { label: string; value: InstallTarget }[];

/** What the command does to a project, so nobody runs it blind. */
export const COMMAND_EFFECTS: Record<
  Exclude<InstallTarget, "script">,
  string
> = {
  next: "Adds reflet-sdk, puts the key in .env.local and mounts the widget in app/layout.tsx.",
  react:
    "Adds reflet-sdk, puts the key in your env file and mounts the widget in the file every page renders through. If it finds none, it prints the line to paste.",
  vite: "Adds reflet-sdk, puts the key in .env and mounts the widget in src/main.tsx.",
};

export const installCommand = (publicKey: string): string =>
  `npx reflet-cli init --public-key ${publicKey} --yes`;

export const scriptTag = (publicKey: string): string => `<script
  src="${BASE_URL}/widget/reflet-feedback.v1.js"
  data-public-key="${publicKey}"
  defer
></script>`;
