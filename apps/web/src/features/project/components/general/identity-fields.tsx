import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@ctrl-ui/react/ui/field";
import { Input } from "@ctrl-ui/react/ui/input";
import { InputGroup, InputGroupAddon } from "@ctrl-ui/react/ui/input-group";
import type { GeneralFieldProps } from "@/features/project/components/general/general-field-props";
import { toSlugDraft } from "@/features/project/lib/general-values";
import { ROOT_DOMAIN } from "@/features/project/lib/root-domain";

interface IdentityFieldsProps extends GeneralFieldProps {
  /** Said by the server, e.g. that another workspace has this address. */
  isAddressRefused: boolean;
}

export function IdentityFields({
  errors,
  isAddressRefused,
  isReadOnly,
  onEdit,
  values,
}: IdentityFieldsProps) {
  const slugHasError = Boolean(errors.slug) || isAddressRefused;
  return (
    <FieldGroup className="max-w-md">
      <Field>
        <FieldLabel htmlFor="org-name">Name</FieldLabel>
        <Input
          aria-describedby={errors.name ? "org-name-error" : undefined}
          aria-invalid={errors.name ? true : undefined}
          autoComplete="organization"
          id="org-name"
          onChange={(event) => onEdit({ name: event.target.value })}
          readOnly={isReadOnly}
          value={values.name}
        />
        <FieldError
          id="org-name-error"
          match={Boolean(errors.name)}
          role="alert"
        >
          {errors.name}
        </FieldError>
      </Field>
      <Field>
        <FieldLabel htmlFor="org-slug">Address</FieldLabel>
        <InputGroup>
          <InputGroupAddon>{ROOT_DOMAIN}/</InputGroupAddon>
          <Input
            aria-describedby="org-slug-hint"
            aria-invalid={slugHasError || undefined}
            autoCapitalize="none"
            id="org-slug"
            onChange={(event) =>
              onEdit({ slug: toSlugDraft(event.target.value) })
            }
            readOnly={isReadOnly}
            spellCheck={false}
            value={values.slug}
          />
        </InputGroup>
        {errors.slug ? (
          <FieldError id="org-slug-hint" match role="alert">
            {errors.slug}
          </FieldError>
        ) : (
          <FieldDescription id="org-slug-hint">
            Links with the old address keep working after a change.
          </FieldDescription>
        )}
      </Field>
    </FieldGroup>
  );
}
