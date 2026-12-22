/** `contactEmail` is null when Reflet already knows who is writing. */
export function feedbackDescription(
  description: string,
  contactEmail: string | null
): string {
  const body = description.trim() || "No additional details provided.";
  const contact = contactEmail ? `\n\n---\nContact: ${contactEmail}` : "";
  return `${body}${contact}`;
}
