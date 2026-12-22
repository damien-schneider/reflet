import { notFound } from "next/navigation";

/** Any other address on a customer's domain is theirs too, not Reflet's 404. */
export default function UnknownDomainPage() {
  notFound();
}
