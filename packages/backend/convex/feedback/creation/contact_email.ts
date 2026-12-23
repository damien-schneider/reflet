import { ConvexError } from "convex/values";
import { normalizeEmail } from "../../email/suppression";
import { MAX_EMAIL_LENGTH } from "../../shared/constants";
import { isValidEmail } from "../../shared/validators";

/** SDKs that predate the field end the description with it, after this mark. */
const CONTACT_MARK = "\n\n---\nContact: ";

/** What the forms of those SDKs let through: `ada@example` too, without a dot. */
const OLD_FORM_ADDRESS = /^\S+@\S+$/;

interface ReportWords {
  /** Where an anonymous reporter wants the answer. Only the team may see it. */
  contactEmail: string | undefined;
  description: string;
}

/** Takes the address off the end of a description, when there is one. */
export function withoutContact(description: string): ReportWords {
  const markAt = description.lastIndexOf(CONTACT_MARK);
  const contactEmail = normalizeEmail(
    markAt === -1 ? "" : description.slice(markAt + CONTACT_MARK.length)
  );
  const isAddress =
    contactEmail.length <= MAX_EMAIL_LENGTH &&
    OLD_FORM_ADDRESS.test(contactEmail);
  return isAddress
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
  if (email.length > MAX_EMAIL_LENGTH || !isValidEmail(email)) {
    throw new ConvexError("Enter a valid email address");
  }
  return { contactEmail: email, description };
}
