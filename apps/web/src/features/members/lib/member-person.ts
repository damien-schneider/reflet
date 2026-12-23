import type { Member } from "@/features/members/lib/member-access";
import type { Person } from "@/lib/person";

export const memberPerson = ({ user }: Member): Person => ({
  avatarUrl: user?.image,
  email: user?.email,
  name: user?.name,
});
