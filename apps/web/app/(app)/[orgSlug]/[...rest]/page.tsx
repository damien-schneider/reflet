import type { Metadata } from "next";
import { notFound } from "next/navigation";

/** A private portal and no portal look the same from here, and answer 200. */
export const metadata: Metadata = { robots: { follow: false, index: false } };

/** A mistyped address inside a portal stays in it, with its way back. */
export default function UnknownPortalPage() {
  notFound();
}
