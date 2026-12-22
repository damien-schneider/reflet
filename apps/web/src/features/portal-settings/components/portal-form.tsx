"use client";

import { Field, FieldLabel } from "@ctrl-ui/react/ui/field";
import { Input } from "@ctrl-ui/react/ui/input";
import { Switch } from "@ctrl-ui/react/ui/switch";
import { MAX_PORTAL_HEADLINE_LENGTH } from "@reflet/backend/convex/shared/constants";
import { TextMenu } from "@/components/list/text-menu";
import { ColorField } from "@/components/ui/color-field";
import { CoverPicker } from "@/features/portal-settings/components/cover-picker";
import { LogoField } from "@/features/portal-settings/components/logo-field";
import type { SliderStop } from "@/features/portal-settings/components/stop-slider";
import { StopSlider } from "@/features/portal-settings/components/stop-slider";
import { PORTAL_FONTS } from "@/features/portal-settings/lib/portal-look";
import type { PortalValues } from "@/features/portal-settings/lib/portal-values";
import { OptionRow } from "@/features/project/components/option-row";
import { ProNote } from "@/features/project/components/pro-note";

const CORNER_STOPS: readonly SliderStop[] = [
  { label: "Sharp", value: 0 },
  { label: "Soft", value: 7 },
  { label: "Round", value: 14 },
  { label: "Pill", value: 21 },
];
const SPACING_STOPS: readonly SliderStop[] = [
  { label: "Compact", value: 8 },
  { label: "Comfortable", value: 16 },
  { label: "Roomy", value: 24 },
];

const PRO_NOTE_ID = "portal-pro-note";

export interface PortalFormProps {
  isPro: boolean;
  isReadOnly: boolean;
  onEdit: (edits: Partial<PortalValues>) => void;
  /** A color chosen on Pro, kept while the plan is Free. */
  savedColor?: string;
  values: PortalValues;
  workspaceName: string;
}

function LookFields({ isReadOnly, onEdit, values }: PortalFormProps) {
  return (
    <>
      <OptionRow label="Font">
        <TextMenu
          disabled={isReadOnly}
          label="Font"
          onValueChange={(font) => onEdit({ font })}
          options={PORTAL_FONTS}
          value={values.font}
        />
      </OptionRow>
      <div className="flex flex-col gap-4">
        <StopSlider
          disabled={isReadOnly}
          label="Corners"
          max={21}
          min={0}
          onValueChange={(corners) => onEdit({ corners })}
          stops={CORNER_STOPS}
          value={values.corners}
        />
        <StopSlider
          disabled={isReadOnly}
          label="Spacing"
          max={24}
          min={8}
          onValueChange={(spacing) => onEdit({ spacing })}
          stops={SPACING_STOPS}
          value={values.spacing}
        />
      </div>
    </>
  );
}

function BrandFields({
  isPro,
  isReadOnly,
  onEdit,
  savedColor,
  values,
}: PortalFormProps) {
  const isLocked = isReadOnly || !isPro;
  const describedBy = isPro ? undefined : PRO_NOTE_ID;
  return (
    <div className="flex flex-col gap-1">
      <OptionRow
        hint="Your widgets wear it too."
        htmlFor="button-color"
        label="Button color"
      >
        <ColorField
          describedBy={describedBy}
          disabled={isLocked}
          id="button-color"
          label="Button color"
          onValueChange={(buttonColor) => onEdit({ buttonColor })}
          value={values.buttonColor}
        />
      </OptionRow>
      <OptionRow htmlFor="reflet-badge" label="Powered by Reflet">
        <Switch
          aria-describedby={describedBy}
          checked={!(isPro && values.hideBadge)}
          disabled={isLocked}
          id="reflet-badge"
          onCheckedChange={(isShown) => onEdit({ hideBadge: !isShown })}
        />
      </OptionRow>
      {isPro ? null : (
        <ProNote id={PRO_NOTE_ID}>
          {savedColor
            ? `Your color ${savedColor} is kept. It comes back with Pro, and so does the choice to hide the badge.`
            : "Pro adds your own button color and lets you hide the badge."}
        </ProNote>
      )}
    </div>
  );
}

/** What visitors see first comes first: the logo and the header. */
export function PortalForm(props: PortalFormProps) {
  const { isReadOnly, onEdit, values, workspaceName } = props;
  return (
    <>
      <LogoField
        disabled={isReadOnly}
        logo={values.logo}
        onChange={(logo) => onEdit({ logo })}
        workspaceName={workspaceName}
      />
      <Field>
        <FieldLabel htmlFor="portal-header">Header</FieldLabel>
        <Input
          disabled={isReadOnly}
          id="portal-header"
          maxLength={MAX_PORTAL_HEADLINE_LENGTH}
          onChange={(event) => onEdit({ headline: event.target.value })}
          placeholder="What could we improve?"
          size="lg"
          value={values.headline}
        />
      </Field>
      <CoverPicker disabled={isReadOnly} onEdit={onEdit} values={values} />
      <LookFields {...props} />
      <BrandFields {...props} />
    </>
  );
}
