import type { Metadata } from "next";
import { notFound } from "next/navigation";

export const metadata: Metadata = {
  robots: { follow: false, index: false },
  title: { absolute: "Page not found" },
};

/** Any other address on a customer's domain is theirs too, not Reflet's 404. */
export default function UnknownDomainPage() {
  notFound();
}
