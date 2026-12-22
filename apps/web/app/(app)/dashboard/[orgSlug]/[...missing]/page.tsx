import { notFound } from "next/navigation";

/** An address under a workspace that leads nowhere stays inside the workspace. */
export default function MissingPage() {
  notFound();
}
