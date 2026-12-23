"use client";

import { PortalError } from "@/features/portal/shell/portal-error";

export default function PortalErrorPage(
  props: React.ComponentProps<typeof PortalError>
) {
  return <PortalError {...props} />;
}
