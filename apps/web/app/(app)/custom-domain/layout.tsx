import type { Metadata } from "next";
import { PortalShell } from "@/features/portal/server/portal-shell";
import { readDomainSource } from "@/features/portal/server/read-portal";

/** Every page here names itself. What is left is an address without a page. */
export const metadata: Metadata = { title: { absolute: "Page not found" } };

export default async function CustomDomainLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <PortalShell source={await readDomainSource()}>{children}</PortalShell>
  );
}
