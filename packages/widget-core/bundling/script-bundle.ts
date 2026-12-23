import { cpSync } from "node:fs";
import { resolve } from "node:path";
import type { UserConfig } from "vite";
import { loadEnv } from "vite";

const WEB_APP_DIR = resolve(import.meta.dirname, "../../../apps/web");
const PRODUCTION_SITE_URL = "https://www.reflet.app";

interface ScriptBundle {
  /** `import.meta.dirname` of the package. */
  directory: string;
  entry?: string;
  /** The global the bundle leaves behind. */
  globalName: string;
  mode: string;
  /** The versioned file customers load. Its name never changes. */
  publicName: `reflet-${string}.v1.js`;
}

const readUrls = (mode: string) => {
  const env = loadEnv(mode, WEB_APP_DIR, "NEXT_PUBLIC_");
  const { NEXT_PUBLIC_CONVEX_SITE_URL, NEXT_PUBLIC_CONVEX_URL } = env;
  if (!(NEXT_PUBLIC_CONVEX_SITE_URL && NEXT_PUBLIC_CONVEX_URL)) {
    throw new Error(
      "NEXT_PUBLIC_CONVEX_SITE_URL and NEXT_PUBLIC_CONVEX_URL are required to build a widget: set them in the environment or apps/web/.env"
    );
  }
  return {
    apiUrl: NEXT_PUBLIC_CONVEX_SITE_URL,
    convexUrl: NEXT_PUBLIC_CONVEX_URL,
    siteUrl: env.NEXT_PUBLIC_SITE_URL ?? PRODUCTION_SITE_URL,
  };
};

/** How each widget becomes the one file a customer's page loads from our site. */
export const scriptBundle = ({
  directory,
  entry = "src/index.ts",
  globalName,
  mode,
  publicName,
}: ScriptBundle): UserConfig => {
  const urls = readUrls(mode);
  return {
    build: {
      lib: {
        entry: resolve(directory, entry),
        fileName: () => publicName,
        formats: ["iife"],
        name: globalName,
      },
      // Two scripts of one widget share the folder.
      emptyOutDir: false,
      outDir: "dist",
      target: "es2022",
    },
    define: {
      __API_URL__: JSON.stringify(urls.apiUrl),
      __CONVEX_URL__: JSON.stringify(urls.convexUrl),
      __SITE_URL__: JSON.stringify(urls.siteUrl),
      "process.env.NODE_ENV": JSON.stringify("production"),
    },
    plugins: [
      {
        closeBundle() {
          cpSync(
            resolve(directory, "dist", publicName),
            resolve(WEB_APP_DIR, "public/widget", publicName)
          );
        },
        name: "copy-to-web-public",
      },
    ],
  };
};
