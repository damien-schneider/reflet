"use client";

import { Text } from "@ctrl-ui/react/ui/typography";
import { Check, Minus } from "@phosphor-icons/react";
import { api } from "@reflet/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import { CodeScroll } from "@/components/code/code-scroll";
import { CodeSnippet } from "@/components/developer/code-snippet";
import { ArrowLink } from "@/components/list/arrow-link";
import { useProjectContext } from "@/features/project/components/project-context";

const COLUMNS = ["Nobody named", "Named, with user", "Signed, with userToken"];

const SIGN_CODE = `import { signUser } from "reflet-sdk/server";

const { token } = await signUser(
  { id, email, name, metadata: { plan } },
  process.env.REFLET_SECRET_KEY
);`;

type Row = readonly [label: string, ...allowed: [boolean, boolean, boolean]];

/** The widget settings change what the first row says. */
function toRows({
  allowScreenshots,
  isSignedOnly,
}: {
  allowScreenshots: boolean;
  isSignedOnly: boolean;
}): readonly Row[] {
  return [
    [
      allowScreenshots ? "Post with a screenshot" : "Post",
      !isSignedOnly,
      !isSignedOnly,
      true,
    ],
    ["Their name on the post", false, true, true],
    ["Vote, comment and follow", false, false, true],
    ["Support replies by email", false, false, true],
  ];
}

function Mark({ isAllowed }: { isAllowed: boolean }) {
  return isAllowed ? (
    <>
      <Check aria-hidden="true" className="text-success-text size-4" />
      <span className="sr-only">Yes</span>
    </>
  ) : (
    <>
      <Minus aria-hidden="true" className="text-faint size-4" />
      <span className="sr-only">No</span>
    </>
  );
}

function CapabilityTable({ rows }: { rows: readonly Row[] }) {
  return (
    <CodeScroll label="What people can do">
      <table className="w-full min-w-72 table-fixed text-start">
        <caption className="sr-only">
          What people can do, by how much your app says about them
        </caption>
        <thead>
          <tr>
            <th className="w-[31%] pb-1.5 text-start md:w-1/3" scope="col">
              <span className="sr-only">What people can do</span>
            </th>
            {COLUMNS.map((column) => (
              <th
                className="pe-1.5 pb-1.5 text-start align-bottom"
                key={column}
                scope="col"
              >
                <Text size="label" tone="muted" weight="normal">
                  {column}
                </Text>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(([label, ...allowed]) => (
            <tr key={label}>
              <th className="py-1 pe-3 text-start" scope="row">
                <Text size="label" weight="normal">
                  {label}
                </Text>
              </th>
              {COLUMNS.map((column, index) => (
                <td className="py-1" key={column}>
                  <Mark isAllowed={allowed[index] ?? false} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </CodeScroll>
  );
}

export function IdentityStep() {
  const { isAdmin, organizationId, orgSlug } = useProjectContext();
  const settings = useQuery(api.organizations.widget_settings.get, {
    organizationId,
  });
  return (
    <div className="flex flex-col gap-3">
      <CapabilityTable
        rows={toRows({
          allowScreenshots: settings?.allowScreenshots ?? true,
          isSignedOnly: settings?.whoCanPost === "signed",
        })}
      />
      <CodeSnippet
        code={SIGN_CODE}
        copyLabel="Copy the signing code"
        title="On your server"
      />
      <div className="flex flex-wrap items-center gap-x-6 gap-y-1">
        {isAdmin ? (
          <ArrowLink href={`/dashboard/${orgSlug}/project/api-keys`}>
            Get a secret key
          </ArrowLink>
        ) : null}
        <Text size="label" tone="muted">
          It never goes in the browser.
        </Text>
      </div>
    </div>
  );
}
