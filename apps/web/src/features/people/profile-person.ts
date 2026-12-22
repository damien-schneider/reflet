import type { PersonProfile } from "@/features/inbox/lib/person/person-profile";
import type { Person } from "@/lib/person";

/** The profile wins over what the page remembered about them. */
export const profilePerson = (
  { email, image, name }: Pick<PersonProfile, "email" | "image" | "name">,
  known: Person
): Person => ({
  avatarUrl: image ?? known.avatarUrl,
  email: email ?? known.email,
  name: name ?? known.name,
});
