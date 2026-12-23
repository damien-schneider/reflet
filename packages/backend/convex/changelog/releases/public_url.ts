import type { Doc, Id } from "../../_generated/dataModel";
import { orgPublicBaseUrl } from "../../domains/publicUrl";

export const publicReleaseUrl = (
  organization: Doc<"organizations">,
  releaseId: Id<"releases">
): string => `${orgPublicBaseUrl(organization)}/changelog#release-${releaseId}`;
