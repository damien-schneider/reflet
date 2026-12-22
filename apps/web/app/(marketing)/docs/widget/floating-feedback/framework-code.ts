export const NEXT_LAYOUT = `import { RefletFeedback } from "reflet-sdk/feedback";
import type { ReactNode } from "react";

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        {children}
        <RefletFeedback
          publicKey={process.env.NEXT_PUBLIC_REFLET_PUBLIC_KEY}
        />
      </body>
    </html>
  );
}`;

export const VITE_MAIN = `import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { RefletFeedback } from "reflet-sdk/feedback";
import { App } from "./app";

const root = document.getElementById("root");
if (root) {
  createRoot(root).render(
    <StrictMode>
      <App />
      <RefletFeedback publicKey={import.meta.env.VITE_REFLET_PUBLIC_KEY} />
    </StrictMode>
  );
}`;

export const REACT_SHELL = `import { RefletFeedback } from "reflet-sdk/feedback";
import type { ReactNode } from "react";

// Around every page, once.
export function AppShell({ children }: { children: ReactNode }) {
  return (
    <>
      {children}
      <RefletFeedback publicKey="fb_pub_xxx" />
    </>
  );
}`;

export const SCRIPT_TAG = `<script
  src="https://www.reflet.app/widget/reflet-feedback.v1.js"
  data-public-key="fb_pub_xxx"
  defer
></script>`;

export const OWN_BUTTON = `"use client";

import { RefletFeedback } from "reflet-sdk/feedback";

export function Feedback() {
  return (
    <RefletFeedback
      metadata={{ release: "2026.12" }}
      publicKey="fb_pub_xxx"
      renderTrigger={({ onClick, ref }) => (
        <button onClick={onClick} ref={ref} type="button">
          Report a problem
        </button>
      )}
    />
  );
}`;
