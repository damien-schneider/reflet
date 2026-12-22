"use client";

import { Badge } from "@ctrl-ui/react/ui/badge";
import {
  ColorPicker,
  ColorPickerArea,
  ColorPickerContent,
  ColorPickerHue,
  ColorPickerInput,
  ColorPickerTrigger,
} from "@ctrl-ui/react/ui/color-picker";
import { FieldGroup } from "@ctrl-ui/react/ui/field";
import { Skeleton } from "@ctrl-ui/react/ui/skeleton";
import { Spinner } from "@ctrl-ui/react/ui/spinner";
import { Switch } from "@ctrl-ui/react/ui/switch";
import { Check, WarningCircle } from "@phosphor-icons/react";
import { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { useMutation, useQuery } from "convex/react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { LogoUploader } from "@/features/organizations/components/logo-uploader";
import { DEFAULT_PRIMARY_COLOR } from "@/lib/branding";
import { SettingsRow } from "./settings-page";

const AUTOSAVE_DEBOUNCE_MS = 800;
const SAVED_STATUS_MS = 2000;

type SaveStatus = "idle" | "saving" | "saved" | "error";

interface BrandingSectionProps {
  isAdmin: boolean;
  organizationId: Id<"organizations">;
  orgSlug: string;
}

export function BrandingSection({
  isAdmin,
  organizationId,
  orgSlug,
}: BrandingSectionProps) {
  const org = useQuery(api.organizations.queries.get, { id: organizationId });
  const billingStatus = useQuery(api.billing.queries.getStatus, {
    organizationId,
  });

  if (!org || billingStatus === undefined) {
    return (
      <div aria-busy="true" className="flex flex-col gap-4">
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-9 w-full" />
      </div>
    );
  }

  const isProTier = billingStatus?.tier === "pro";
  // The query already returns what visitors see; the saved color is kept for re-upgrade.
  const savedColor = org.role === null ? undefined : org.savedPrimaryColor;
  return (
    <BrandingForm
      initialColor={org.primaryColor ?? DEFAULT_PRIMARY_COLOR}
      initialHideBranding={org.hideBranding === true}
      initialLogo={org.logo ?? null}
      isAdmin={isAdmin}
      isProTier={isProTier}
      key={org._id}
      organizationId={org._id}
      orgSlug={orgSlug}
      savedColorOutsidePlan={isProTier ? undefined : savedColor}
    />
  );
}

interface BrandingFormProps {
  initialColor: string;
  initialHideBranding: boolean;
  initialLogo: string | null;
  isAdmin: boolean;
  isProTier: boolean;
  organizationId: Id<"organizations">;
  orgSlug: string;
  savedColorOutsidePlan: string | undefined;
}

type BrandingPatch =
  | { logo: string | null }
  | { primaryColor: string }
  | { hideBranding: boolean };

const PRO_UPSELL_ID = "branding-pro-upsell";

function useBrandingAutosave(organizationId: Id<"organizations">) {
  const updateOrg = useMutation(api.organizations.mutations.update);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("idle");
  const savedTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined
  );

  useEffect(() => () => clearTimeout(savedTimerRef.current), []);

  const save = async (patch: BrandingPatch) => {
    setSaveStatus("saving");
    try {
      await updateOrg({ id: organizationId, ...patch });
      setSaveStatus("saved");
      clearTimeout(savedTimerRef.current);
      savedTimerRef.current = setTimeout(
        () => setSaveStatus("idle"),
        SAVED_STATUS_MS
      );
    } catch {
      setSaveStatus("error");
    }
  };

  return { save, saveStatus };
}

function BrandingForm({
  initialColor,
  initialHideBranding,
  initialLogo,
  isAdmin,
  isProTier,
  organizationId,
  orgSlug,
  savedColorOutsidePlan,
}: BrandingFormProps) {
  const { save, saveStatus } = useBrandingAutosave(organizationId);
  const [logo, setLogo] = useState(initialLogo);
  const [primaryColor, setPrimaryColor] = useState(initialColor);
  const [hideBranding, setHideBranding] = useState(initialHideBranding);
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined
  );
  const canEditProBranding = isAdmin && isProTier;

  useEffect(() => () => clearTimeout(debounceTimerRef.current), []);

  const handleColorChange = (value: string) => {
    setPrimaryColor(value);
    clearTimeout(debounceTimerRef.current);
    debounceTimerRef.current = setTimeout(() => {
      save({ primaryColor: value });
    }, AUTOSAVE_DEBOUNCE_MS);
  };

  const handleLogoChange = (newLogo: string | null) => {
    setLogo(newLogo);
    save({ logo: newLogo });
  };

  const handleHideBrandingChange = (checked: boolean) => {
    setHideBranding(checked);
    save({ hideBranding: checked });
  };

  return (
    <div className="flex flex-col gap-2">
      <FieldGroup variant="card">
        <SettingsRow label="Logo">
          <div className="w-full">
            <LogoUploader
              currentLogo={logo}
              disabled={!isAdmin}
              onLogoChange={handleLogoChange}
            />
          </div>
        </SettingsRow>

        <PrimaryColorField
          disabled={!canEditProBranding}
          isProTier={isProTier}
          onChange={handleColorChange}
          value={primaryColor}
        />

        <SettingsRow
          htmlFor="hide-branding"
          label={
            <ProLabel isProTier={isProTier}>Hide “Powered by Reflet”</ProLabel>
          }
        >
          <Switch
            aria-describedby={isProTier ? undefined : PRO_UPSELL_ID}
            checked={hideBranding}
            disabled={!canEditProBranding}
            id="hide-branding"
            onCheckedChange={handleHideBrandingChange}
          />
        </SettingsRow>
      </FieldGroup>

      <div className="flex flex-wrap items-center justify-between gap-2">
        {isProTier ? null : (
          <ProUpsell orgSlug={orgSlug} savedColor={savedColorOutsidePlan} />
        )}
        <SaveStatusMessage status={saveStatus} />
      </div>
    </div>
  );
}

function ProLabel({
  children,
  isProTier,
}: {
  children: React.ReactNode;
  isProTier: boolean;
}) {
  return (
    <>
      {children}
      {isProTier ? null : (
        <Badge size="sm" variant="outline">
          Pro
        </Badge>
      )}
    </>
  );
}

function ProUpsell({
  orgSlug,
  savedColor,
}: {
  orgSlug: string;
  savedColor: string | undefined;
}) {
  return (
    <p className="text-caption text-muted-foreground" id={PRO_UPSELL_ID}>
      {savedColor
        ? `Public pages use the default color on Free. Your saved color, ${savedColor}, comes back when you upgrade.`
        : "Custom colors and hiding Reflet branding are part of Pro."}{" "}
      <Link
        className="text-foreground font-medium underline underline-offset-4"
        href={`/dashboard/${orgSlug}/project/billing`}
      >
        Compare plans
      </Link>
    </p>
  );
}

interface PrimaryColorFieldProps {
  disabled: boolean;
  isProTier: boolean;
  onChange: (value: string) => void;
  value: string;
}

function PrimaryColorField({
  disabled,
  isProTier,
  onChange,
  value,
}: PrimaryColorFieldProps) {
  return (
    <SettingsRow
      htmlFor="primary-color"
      label={<ProLabel isProTier={isProTier}>Primary color</ProLabel>}
    >
      <ColorPicker
        disabled={disabled}
        format="hex"
        onValueChange={onChange}
        value={value}
      >
        <div className="flex w-full items-center gap-2">
          <ColorPickerTrigger aria-label="Pick the organization primary color" />
          <ColorPickerInput
            aria-describedby={isProTier ? undefined : PRO_UPSELL_ID}
            aria-label="Primary color"
            className="flex-1"
            id="primary-color"
          />
        </div>
        <ColorPickerContent>
          <ColorPickerArea />
          <ColorPickerHue />
        </ColorPickerContent>
      </ColorPicker>
    </SettingsRow>
  );
}

function SaveStatusMessage({ status }: { status: SaveStatus }) {
  return (
    <p
      aria-live="polite"
      className="text-caption text-muted-foreground ms-auto flex min-h-5 items-center justify-end gap-1.5"
    >
      {status === "saving" ? (
        <>
          <Spinner aria-hidden size="xs" />
          Saving…
        </>
      ) : null}
      {status === "saved" ? (
        <>
          <Check aria-hidden className="text-success-text size-3.5" />
          Saved
        </>
      ) : null}
      {status === "error" ? (
        <span className="text-destructive-text flex items-center gap-1.5">
          <WarningCircle aria-hidden className="size-3.5" />
          Couldn’t save branding. Try again.
        </span>
      ) : null}
    </p>
  );
}
