/**
 * Accounts made with an email link, and some apps, carry the address as the
 * name. Nobody outside the team may read an address.
 */
export const publicName = (
  name: string | null | undefined
): string | undefined => (name && !name.includes("@") ? name : undefined);
