import type { api } from "@reflet/backend/convex/_generated/api";
import type { FunctionArgs } from "convex/server";
import { createContext, use } from "react";
import type { Person, PersonTrust } from "@/lib/person";

/** Points at somebody through what they did, so their own id stays unknown. */
type PersonRef = FunctionArgs<typeof api.people.profile.get>["person"];

export interface KnownPerson {
  /** What the page shows already, while the profile loads. */
  person: Person;
  ref: PersonRef;
  trust: PersonTrust;
}

type OpenPerson = (known: KnownPerson) => void;

export const OpenPersonContext = createContext<OpenPerson | null>(null);

/** Opens the whole profile over the part of the page that asks. */
export function useOpenPerson(): OpenPerson {
  const openPerson = use(OpenPersonContext);
  if (!openPerson) {
    throw new Error("useOpenPerson must be used within a PersonSheetBoundary");
  }
  return openPerson;
}
