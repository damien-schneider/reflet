import type { api } from "@reflet/backend/convex/_generated/api";
import type { FunctionReturnType } from "convex/server";

export type SupportEmailSettings = FunctionReturnType<
  typeof api.support.email.settings.get
>;

export type SendingDomain = NonNullable<SupportEmailSettings["domain"]>;

export type SendingDomainRecord = SendingDomain["records"][number];

export type GmailConfirmation = NonNullable<
  SupportEmailSettings["gmailConfirmation"]
>;
