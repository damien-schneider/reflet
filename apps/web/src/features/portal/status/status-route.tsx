import { api } from "@reflet/backend/convex/_generated/api";
import { fetchQuery } from "convex/nextjs";
import { JsonLd } from "@/components/json-ld";
import { breadcrumbJsonLd } from "@/features/portal/lib/portal-json-ld";
import type { PortalSource } from "@/features/portal/lib/portal-request";
import { portalMetadata } from "@/features/portal/server/portal-metadata";
import { readPortal, seedOf } from "@/features/portal/server/read-portal";
import type { StatusSeed } from "@/features/portal/status/status-page";
import { StatusPage } from "@/features/portal/status/status-page";
import { HISTORY_DAYS } from "@/features/portal/status/status-words";

const STATUS = { name: "Status", path: "/status" };
const NO_SEED: StatusSeed = { history: [], status: null, uptime: null };

const readStatus = async (orgSlug: string): Promise<StatusSeed> => {
  const queries = api.status.publicQueries;
  const [status, uptime, history] = await Promise.all([
    fetchQuery(queries.getPublicStatus, { orgSlug }),
    fetchQuery(queries.getPublicUptimeBars, { orgSlug }),
    fetchQuery(queries.getPublicIncidentHistory, {
      days: HISTORY_DAYS,
      orgSlug,
    }),
  ]);
  return { history, status, uptime };
};

export const statusMetadata = (source: PortalSource) =>
  portalMetadata(source, {
    description: (name) =>
      `Is ${name} working? Uptime of every service over the last ${HISTORY_DAYS} days, incidents and planned maintenance.`,
    path: STATUS.path,
    title: (name) => `Status – ${name}`,
  });

export async function StatusRoute({ source }: { source: PortalSource }) {
  const request = await readPortal(source);
  const { org } = request;
  const seed = org ? await seedOf(readStatus(org.slug)) : null;
  return (
    <>
      {org ? (
        <JsonLd
          data={breadcrumbJsonLd(source, [
            { name: org.name, path: "" },
            STATUS,
          ])}
        />
      ) : null}
      <StatusPage request={request} seed={seed ?? NO_SEED} />
    </>
  );
}
