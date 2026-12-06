"use client";

import { PublicFeedbackBoardPage } from "@/features/public-org/components/public-feedback-board-page";
import { useCustomDomainOrg } from "@/features/public-org/hooks/use-custom-domain-org";

export default function CustomDomainPage() {
  return <PublicFeedbackBoardPage org={useCustomDomainOrg()} />;
}
