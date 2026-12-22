"use client";

import { Alert, AlertDescription, AlertTitle } from "@ctrl-ui/react/ui/alert";
import { Badge } from "@ctrl-ui/react/ui/badge";
import { Button, ButtonLink } from "@ctrl-ui/react/ui/button";
import { Field, FieldError, FieldLabel } from "@ctrl-ui/react/ui/field";
import { Input } from "@ctrl-ui/react/ui/input";
import { Skeleton } from "@ctrl-ui/react/ui/skeleton";
import { Spinner } from "@ctrl-ui/react/ui/spinner";
import { toast } from "@ctrl-ui/react/ui/toast";
import {
  ArrowsClockwise,
  CheckCircle,
  WarningCircle,
} from "@phosphor-icons/react";
import { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { useMutation, useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { formatDistanceToNow } from "date-fns";
import Link from "next/link";
import { useState } from "react";
import { CopyButton } from "@/components/copy-button";
import { ROOT_DOMAIN } from "@/features/project/lib/root-domain";
import type { DomainStatus } from "./domain-status";
import { DnsInstructions, DomainStatusBadge } from "./domain-status";
import { RemoveDomainButton } from "./remove-domain-button";
import { SettingsPage, SettingsSection } from "./settings-page";

const DOMAIN_FORMAT_REGEX =
  /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}$/;

interface DomainsSectionProps {
  isAdmin: boolean;
  organizationId: Id<"organizations">;
  orgSlug: string;
}

export function DomainsSection({
  isAdmin,
  organizationId,
  orgSlug,
}: DomainsSectionProps) {
  const domainStatus = useQuery(api.domains.queries.getDomainStatus, {
    organizationId,
  });
  const billingStatus = useQuery(api.billing.queries.getStatus, {
    organizationId,
  });
  const subdomain = `${orgSlug}.${ROOT_DOMAIN}`;

  return (
    <SettingsPage
      description="Where your public roadmap, changelog and feedback board live."
      title="Domains"
    >
      {domainStatus && !domainStatus.isPublic ? (
        <PrivateNotice orgSlug={orgSlug} />
      ) : null}
      <SettingsSection title="Subdomain">
        <div className="flex items-center justify-between gap-4">
          <div className="flex min-w-0 items-center gap-1">
            <code className="text-label truncate font-mono">{subdomain}</code>
            <CopyButton label="Copy subdomain" size="xs" value={subdomain} />
          </div>
          {domainStatus?.isPublic ? (
            <Badge color="green">
              <CheckCircle aria-hidden />
              Active
            </Badge>
          ) : null}
        </div>
      </SettingsSection>

      <SettingsSection
        description="Serve your portal from a domain you own, like feedback.example.com."
        title="Custom domain"
      >
        <div className="flex flex-col gap-4">
          {domainStatus === undefined || billingStatus === undefined ? (
            <Skeleton aria-busy="true" className="h-9" />
          ) : (
            <CustomDomainBody
              domainStatus={domainStatus}
              isAdmin={isAdmin}
              isPro={billingStatus?.tier === "pro"}
              organizationId={organizationId}
              orgSlug={orgSlug}
              subdomain={subdomain}
            />
          )}
        </div>
      </SettingsSection>
    </SettingsPage>
  );
}

function PrivateNotice({ orgSlug }: { orgSlug: string }) {
  return (
    <Alert>
      <WarningCircle aria-hidden />
      <AlertTitle>Your organization is private</AlertTitle>
      <AlertDescription>
        Visitors can’t open your subdomain or custom domain until you make it
        public.{" "}
        <Link
          className="text-foreground font-medium underline underline-offset-4"
          href={`/dashboard/${orgSlug}/project/general`}
        >
          Change visibility
        </Link>
      </AlertDescription>
    </Alert>
  );
}

type DomainStatusData = FunctionReturnType<
  typeof api.domains.queries.getDomainStatus
>;

function CustomDomainBody({
  domainStatus,
  isAdmin,
  isPro,
  organizationId,
  orgSlug,
  subdomain,
}: {
  domainStatus: DomainStatusData;
  isAdmin: boolean;
  isPro: boolean;
  organizationId: Id<"organizations">;
  orgSlug: string;
  subdomain: string;
}) {
  const customDomain = domainStatus?.customDomain;
  if (!(domainStatus && customDomain)) {
    return isPro ? (
      <AddDomainForm isAdmin={isAdmin} organizationId={organizationId} />
    ) : (
      <ProUpsell orgSlug={orgSlug} />
    );
  }
  return (
    <>
      {/* A domain added on Pro stays visible after a downgrade so it can still be removed. */}
      {isPro ? null : <ProUpsell orgSlug={orgSlug} />}
      <CustomDomainDetails
        challengeToken={domainStatus.customDomainChallengeToken}
        domain={customDomain}
        error={domainStatus.customDomainError}
        isAdmin={isAdmin}
        lastCheckedAt={domainStatus.customDomainLastCheckedAt}
        organizationId={organizationId}
        status={domainStatus.customDomainStatus}
        subdomain={subdomain}
        verification={domainStatus.customDomainVerification}
      />
      {isAdmin ? null : <AdminOnlyNote />}
    </>
  );
}

function ProUpsell({ orgSlug }: { orgSlug: string }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <p className="text-body text-muted-foreground">
        Custom domains are part of Pro.
      </p>
      <ButtonLink
        render={<Link href={`/dashboard/${orgSlug}/project/billing`} />}
        size="sm"
        variant="surface"
      >
        Compare plans
      </ButtonLink>
    </div>
  );
}

function AdminOnlyNote() {
  return (
    <p className="text-caption text-muted-foreground">
      Only admins and owners can manage custom domains.
    </p>
  );
}

function AddDomainForm({
  isAdmin,
  organizationId,
}: {
  isAdmin: boolean;
  organizationId: Id<"organizations">;
}) {
  const addDomain = useMutation(api.domains.publicMutations.addDomain);
  const [domainInput, setDomainInput] = useState("");
  const [isAdding, setIsAdding] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const domain = domainInput.toLowerCase().trim();
    if (!DOMAIN_FORMAT_REGEX.test(domain)) {
      setError("Enter a domain like feedback.example.com");
      return;
    }
    setIsAdding(true);
    setError(null);
    try {
      await addDomain({ domain, organizationId });
      setDomainInput("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn’t add the domain");
    }
    setIsAdding(false);
  };

  return (
    <form noValidate onSubmit={handleSubmit}>
      <Field>
        <FieldLabel htmlFor="custom-domain">Domain</FieldLabel>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Input
            aria-describedby="custom-domain-error"
            aria-invalid={error ? true : undefined}
            autoCapitalize="none"
            disabled={!isAdmin}
            id="custom-domain"
            inputMode="url"
            onChange={(event) => {
              setDomainInput(event.target.value);
              setError(null);
            }}
            placeholder="feedback.example.com"
            spellCheck={false}
            value={domainInput}
          />
          <Button
            disabled={!isAdmin || isAdding || !domainInput.trim()}
            tone="primary"
            type="submit"
            variant="solid"
          >
            {isAdding ? (
              <Spinner aria-hidden data-icon="inline-start" size="xs" />
            ) : null}
            {isAdding ? "Adding…" : "Add domain"}
          </Button>
        </div>
        <FieldError
          id="custom-domain-error"
          match={error !== null}
          role="alert"
        >
          {error}
        </FieldError>
        {isAdmin ? null : <AdminOnlyNote />}
      </Field>
    </form>
  );
}

interface CustomDomainDetailsProps {
  challengeToken?: string;
  domain: string;
  error?: string;
  isAdmin: boolean;
  lastCheckedAt?: number;
  organizationId: Id<"organizations">;
  status?: DomainStatus;
  subdomain: string;
  verification?: Array<{ domain: string; type: string; value: string }>;
}

function CustomDomainDetails({
  challengeToken,
  domain,
  error,
  isAdmin,
  lastCheckedAt,
  organizationId,
  status,
  subdomain,
  verification,
}: CustomDomainDetailsProps) {
  const checkVerification = useMutation(
    api.domains.publicMutations.checkVerification
  );
  const [isChecking, setIsChecking] = useState(false);
  const isVerifiable = status !== "active" && status !== "removing";

  const handleCheckVerification = async () => {
    setIsChecking(true);
    try {
      await checkVerification({ organizationId });
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Couldn’t check verification"
      );
    }
    setIsChecking(false);
  };

  return (
    <>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <code className="text-label font-mono break-all">{domain}</code>
          {status ? <DomainStatusBadge status={status} /> : null}
          {isVerifiable && lastCheckedAt ? (
            <span className="text-caption text-muted-foreground">
              Last checked{" "}
              <time dateTime={new Date(lastCheckedAt).toISOString()}>
                {formatDistanceToNow(lastCheckedAt, { addSuffix: true })}
              </time>
            </span>
          ) : null}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {isVerifiable ? (
            <Button
              disabled={!isAdmin || isChecking}
              onClick={handleCheckVerification}
              size="sm"
              variant="surface"
            >
              {isChecking ? (
                <Spinner aria-hidden data-icon="inline-start" size="xs" />
              ) : (
                <ArrowsClockwise aria-hidden />
              )}
              {isChecking ? "Checking…" : "Check verification"}
            </Button>
          ) : null}
          <RemoveDomainButton
            disabled={!isAdmin || status === "removing"}
            domain={domain}
            organizationId={organizationId}
            subdomain={subdomain}
          />
        </div>
      </div>

      {error ? (
        <Alert tone="danger">
          <WarningCircle aria-hidden />
          <AlertTitle>Domain configuration problem</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      {status === "active" ? null : (
        <DnsInstructions
          challengeToken={challengeToken}
          domain={domain}
          verification={verification}
        />
      )}
    </>
  );
}
