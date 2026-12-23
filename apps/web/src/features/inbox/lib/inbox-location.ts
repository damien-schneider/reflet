/** What the address of the inbox remembers, so every state can be linked to. */
export interface InboxLocation {
  conversationId: string | null;
  isProfileOpen: boolean;
  isWritingEmail: boolean;
  /** "everyone", "mine", "unassigned" or the id of a teammate. */
  owner: string;
  view: "active" | "closed";
}

export const EVERYONE = "everyone";
export const MINE = "mine";
export const UNASSIGNED = "unassigned";

export const readInboxLocation = (
  params: Pick<URLSearchParams, "get">
): InboxLocation => ({
  conversationId: params.get("conversation") || null,
  isProfileOpen: params.get("person") === "open",
  isWritingEmail: params.get("new") === "email",
  owner: params.get("owner") || EVERYONE,
  view: params.get("view") === "closed" ? "closed" : "active",
});

/** Defaults stay out of the address: "/inbox" is the whole inbox. */
export const inboxQuery = ({
  conversationId,
  isProfileOpen,
  isWritingEmail,
  owner = EVERYONE,
  view,
}: Partial<InboxLocation>): string => {
  const params = new URLSearchParams();
  if (view === "closed") {
    params.set("view", "closed");
  }
  if (owner !== EVERYONE) {
    params.set("owner", owner);
  }
  if (isWritingEmail) {
    params.set("new", "email");
  } else if (conversationId) {
    params.set("conversation", conversationId);
    if (isProfileOpen) {
      params.set("person", "open");
    }
  }
  const query = params.toString();
  return query ? `?${query}` : "";
};
