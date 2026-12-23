import { env } from "@reflet/env/server";
import { notFound } from "next/navigation";
import { TiptapTestEditor } from "./tiptap-test-editor";

// Fixture for e2e/requests/tiptap-slash-command.e2e.ts; never served in production.
export default function TestTiptapPage() {
  if (env.NODE_ENV === "production") {
    notFound();
  }
  return <TiptapTestEditor />;
}
