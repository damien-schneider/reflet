import { ConvexError } from "convex/values";
import { normalizeEmail } from "../../email/suppression";
import { MAX_EMAIL_LENGTH } from "../../shared/constants";
import { isValidEmail } from "../../shared/validators";

/** SDKs that predate the field end the description with it, after this mark. */
const CONTACT_MARK = "\n\n---\nContact: ";

interface ReportWords {
  /** Where an anonymous reporter wants the answer. Only the team may see it. */
  contactEmail: string | undefined;
  description: string;
}

const isAddress = (email: string): boolean =>
  email.length <= MAX_EMAIL_LENGTH && isValidEmail(email);

/** Takes the address off the end of a description, when there is one. */
export function withoutContact(description: string): ReportWords {
  const markAt = description.lastIndexOf(CONTACT_MARK);
  const contactEmail = normalizeEmail(
    markAt === -1 ? "" : description.slice(markAt + CONTACT_MARK.length)
  );
  return isAddress(contactEmail)
    ? { contactEmail, description: description.slice(0, markAt) }
    : { contactEmail: undefined, description };
}

/** What a new report says, and the address its reporter left apart from it. */
export function reportWords({
  contactEmail,
  description,
}: {
  contactEmail?: string;
  description: string;
}): ReportWords {
  const email = normalizeEmail(contactEmail ?? "");
  if (!email) {
    return withoutContact(description);
  }
  if (!isAddress(email)) {
    throw new ConvexError("Enter a valid email address");
  }
  return { contactEmail: email, description };
}
