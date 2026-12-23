import { notFound } from "next/navigation";

/** A mistyped address inside a portal stays in it, with its way back. */
export default function UnknownPortalPage() {
  notFound();
}
