import type { api } from "@reflet/backend/convex/_generated/api";
import type { FunctionArgs } from "convex/server";
import { atom } from "jotai";
import type { Person, PersonTrust } from "@/lib/person";

/** Points at somebody through what they did, so their own id stays unknown. */
export type PersonRef = FunctionArgs<typeof api.people.profile.get>["person"];

export interface KnownPerson {
  /** What the page shows already, while the profile loads. */
  person: Person;
  ref: PersonRef;
  trust: PersonTrust;
}

/** Whose profile is open in the sheet. */
export const openPersonAtom = atom<KnownPerson | null>(null);
