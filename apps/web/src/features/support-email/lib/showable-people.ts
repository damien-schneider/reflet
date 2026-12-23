import type { api } from "@reflet/backend/convex/_generated/api";
import { publicName } from "@reflet/backend/convex/people/public_name";
import type { FunctionReturnType } from "convex/server";
import type { Person } from "@/lib/person";

type Member = FunctionReturnType<typeof api.organizations.members.list>[number];

export interface ShowablePerson {
  /** Without a name only an email address would be left to show. */
  isNamed: boolean;
  person: Person;
  userId: string;
}

export const showablePeople = (members: readonly Member[]): ShowablePerson[] =>
  members.map(({ user, userId }) => ({
    isNamed: publicName(user?.name) !== undefined,
    person: { avatarUrl: user?.image, email: user?.email, name: user?.name },
    userId,
  }));

/** The names a customer reads, in the order they were picked. */
export const shownNames = (
  people: readonly ShowablePerson[],
  shownIds: readonly string[]
): { name: string }[] =>
  shownIds.flatMap((id) => {
    const name = publicName(
      people.find(({ userId }) => userId === id)?.person.name
    );
    return name ? [{ name }] : [];
  });
