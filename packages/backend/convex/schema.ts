import { defineSchema } from "convex/server";
import { adminApiTables } from "./admin_api/tableFields";
import { billingTables } from "./billing/tableFields";
import { changelogTables } from "./changelog/tableFields";
import { devtoolsTables } from "./devtools/tableFields";
import { duplicateTables } from "./duplicates/tableFields";
import { emailTables } from "./email/tableFields";
import { feedbackTables } from "./feedback/tableFields";
import { triageTables } from "./feedback/triage_contract";
import { githubTables } from "./integrations/github/tableFields";
import { notificationTables } from "./notifications/tableFields";
import { organizationTables } from "./organizations/tableFields";
import { roadmapTables } from "./roadmap/tableFields";
import { sessionsTables } from "./sessions/tableFields";
import { statusTables } from "./status/tableFields";
import { supportEmailTables } from "./support/email/tableFields";
import { supportTables } from "./support/tableFields";
import { surveyTables } from "./surveys/tableFields";
import { teamAccessTables } from "./team_access/tableFields";
import { uploadTables } from "./uploads/tableFields";
import { webhookTables } from "./webhooks/tableFields";
import { widgetTables } from "./widget/tableFields";

export default defineSchema({
  ...organizationTables,
  ...feedbackTables,
  ...triageTables,
  ...changelogTables,
  ...roadmapTables,
  ...notificationTables,
  ...supportTables,
  ...supportEmailTables,
  ...widgetTables,
  ...githubTables,
  ...billingTables,
  ...emailTables,
  ...adminApiTables,
  ...devtoolsTables,
  ...duplicateTables,
  ...surveyTables,
  ...statusTables,
  ...webhookTables,
  ...teamAccessTables,
  ...sessionsTables,
  ...uploadTables,
});
