import { Switch } from "@ctrl-ui/react/ui/switch";
import type { GeneralFieldProps } from "@/features/project/components/general/general-field-props";
import { OptionRow } from "@/features/project/components/option-row";
import { trimSlug } from "@/features/project/lib/general-values";
import { portalAddress } from "@/features/project/lib/root-domain";

export function VisibilityFields({
  isReadOnly,
  onEdit,
  values,
}: GeneralFieldProps) {
  return (
    <OptionRow
      hint={
        values.isPublic
          ? `Anyone can read the requests, the roadmap and the changelog at ${portalAddress(trimSlug(values.slug))}.`
          : "Only members of this workspace can open the portal."
      }
      hintId="public-toggle-hint"
      htmlFor="public-toggle"
      label="Public portal"
    >
      <Switch
        aria-describedby="public-toggle-hint"
        checked={values.isPublic}
        disabled={isReadOnly}
        id="public-toggle"
        onCheckedChange={(isPublic) => onEdit({ isPublic })}
      />
    </OptionRow>
  );
}
