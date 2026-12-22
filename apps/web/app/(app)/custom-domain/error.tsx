"use client";

import { PortalError } from "@/features/portal/shell/portal-error";

export default function DomainErrorPage(
  props: React.ComponentProps<typeof PortalError>
) {
  return <PortalError {...props} />;
}
