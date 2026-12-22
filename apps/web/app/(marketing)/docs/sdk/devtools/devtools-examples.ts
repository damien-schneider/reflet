import type { PropDefinition } from "@/components/docs/reference/props-table";

export const NEXT_ROUTE =
  'export { GET, POST } from "reflet-sdk/devtools/next";';

export const NEXT_CUSTOM_ROUTE = `import { createDevtoolsRoute } from "reflet-sdk/devtools/next";

export const { GET, POST } = createDevtoolsRoute({ editor: "cursor" });`;

export const VITE_PLUGIN = `import react from "@vitejs/plugin-react";
import { refletDevtools } from "reflet-sdk/devtools/vite";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react(), refletDevtools()],
  server: { host: "127.0.0.1" },
});`;

export const REDACTED = `<section data-reflet-redact>
  Account number and balance
</section>`;

export const OPTIONS: readonly PropDefinition[] = [
  {
    default: '"vscode"',
    description: "The editor that opens. Also `REFLET_EDITOR`.",
    name: "editor",
    type: '"cursor" | "vscode" | "webstorm" | "windsurf" | "zed"',
  },
  {
    description:
      "Where your app lives. Files are only read inside the repository around it.",
    name: "root",
    type: "string",
  },
  {
    description:
      "More host names for development, or `REFLET_DEVTOOLS_HOSTS`, separated by commas.",
    name: "allowedHosts",
    type: "string[]",
  },
  {
    description: "Your own backend. Also `REFLET_API_URL`.",
    name: "apiUrl",
    type: "string",
  },
  {
    description: "Your own Reflet site, to sign in. Also `REFLET_APP_URL`.",
    name: "appUrl",
    type: "string",
  },
  {
    description:
      "Reads the board without a member. It cannot record. Also `REFLET_SECRET_KEY`.",
    name: "secretKey",
    type: "string",
  },
];
