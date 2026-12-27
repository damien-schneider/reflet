import type { ReactNode } from "react";
import { PUBLISHER } from "@/lib/publisher";

export function LegalEmailLink() {
  return <a href={`mailto:${PUBLISHER.email}`}>{PUBLISHER.email}</a>;
}

export function LegalContactSection({
  children,
  heading,
}: {
  children: ReactNode;
  heading: string;
}) {
  return (
    <section className="scroll-mt-24" id="legal-notice">
      <h2>{heading}</h2>
      <p>{children}</p>
      <p>
        <strong>Email:</strong> <LegalEmailLink />, in English or in French.
        Public authorities can use the same address.
      </p>
      <p>
        <strong>Publisher:</strong> {PUBLISHER.name}, {PUBLISHER.status},{" "}
        {PUBLISHER.address}, also the publication director.
      </p>
      <p>
        <strong>Hosting:</strong> Vercel Inc., 440 N Barranca Ave #4133, Covina,
        CA 91723, United States, phone +1 559 288 7060, hosts the website.
        Convex, Inc., 444 DeHaro Street, Suite 218, San Francisco, CA 94107,
        United States, hosts the database and the files.
      </p>
    </section>
  );
}
