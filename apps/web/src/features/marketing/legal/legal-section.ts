import type { ReactNode } from "react";
import { headingSlug } from "@/lib/heading-slug";

export interface LegalSection {
  body: ReactNode;
  /** Numbered, the way people quote it: "9. License of the source code". */
  title: string;
}

/** The address of a section: "#6-subscription-and-billing". */
export const sectionId = ({ title }: LegalSection): string =>
  headingSlug(title);
