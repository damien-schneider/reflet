import { Input } from "@ctrl-ui/react/ui/input";
import { FormField } from "@/components/ui/form/form-field";
import { WorkspaceAddress } from "@/features/organizations/components/create/workspace-address";
import type { NewWorkspace } from "@/features/organizations/hooks/use-create-workspace";
import { takeFocus } from "@/lib/take-focus";

interface WorkspaceNameFieldProps {
  /** On a page. In a dialog it is the first control anyway. */
  takesFocus?: boolean;
  workspace: NewWorkspace;
}

/** The one question a new workspace asks, with the address the name makes. */
export function WorkspaceNameField({
  takesFocus = false,
  workspace: { address, changeName, name },
}: WorkspaceNameFieldProps) {
  return (
    <FormField label="Name of your product or team" name="name">
      <Input
        autoComplete="organization"
        maxLength={100}
        onChange={(event) => changeName(event.target.value)}
        placeholder="Acme"
        ref={takesFocus ? takeFocus : undefined}
        size="lg"
        value={name}
      />
      <WorkspaceAddress address={address} />
    </FormField>
  );
}
