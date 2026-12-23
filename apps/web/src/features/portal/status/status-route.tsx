import { api } from "@reflet/backend/convex/_generated/api";
import { fetchQuery } from "convex/nextjs";
import { JsonLd } from "@/components/json-ld";
import { breadcrumbJsonLd } from "@/features/portal/lib/portal-json-ld";
import type { PortalSource } from "@/features/portal/lib/portal-request";
import { readPortal, seedOf } from "@/features/portal/server/read-portal";
import { STATUS } from "@/features/portal/status/status-metadata";
import type { StatusSeed } from "@/features/portal/status/status-page";
import { StatusPage } from "@/features/portal/status/status-page";
import { HISTORY_DAYS } from "@/features/portal/status/status-words";

const NO_SEED: StatusSeed = {
  history: [],
  readAt: 0,
  status: null,
  uptime: null,
};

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
  return { history, readAt: Date.now(), status, uptime };
};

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
