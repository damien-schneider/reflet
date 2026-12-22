import { TextLink } from "@ctrl-ui/react/ui/typography";
import type { ReactNode } from "react";

const LEGAL_EMAIL = "legal@reflet.app";

/** Who to write to. The same at the end of every legal document. */
export function LegalContact({ children }: { children: ReactNode }) {
  return (
    <>
      <p>{children}</p>
      <p>
        <strong>Email:</strong>{" "}
        <TextLink href={`mailto:${LEGAL_EMAIL}`}>{LEGAL_EMAIL}</TextLink>
      </p>
      <p>
        <strong>Entity:</strong> Damien Schneider EI, France
      </p>
    </>
  );
}
