import { PortalShell } from "@/features/portal/server/portal-shell";
import { readDomainSource } from "@/features/portal/server/read-portal";

export default async function CustomDomainLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <PortalShell source={await readDomainSource()}>{children}</PortalShell>
  );
}
