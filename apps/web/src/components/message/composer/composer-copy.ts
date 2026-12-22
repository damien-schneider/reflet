export type ComposerMode = "note" | "reply";

const customer = (recipientName: string | null | undefined): string =>
  recipientName ?? "The customer";

/** Naming the person is what stops a note from going out as a reply. */
export const composerPlaceholder = (
  mode: ComposerMode,
  recipientName?: string | null
): string =>
  mode === "note"
    ? `Note for your team. ${customer(recipientName)} won’t see it.`
    : `Reply to ${recipientName ?? "the visitor"}…`;

export const noteAudience = (recipientName?: string | null): string =>
  `Only your team sees this. ${customer(recipientName)} won’t.`;
