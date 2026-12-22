import { api } from "@reflet/backend/convex/_generated/api";
import { useMutation, useQuery } from "convex/react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useRememberOrganization } from "@/features/organizations/hooks/use-active-organization";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { convexErrorMessage } from "@/lib/convex-error-message";

const ADDRESS_DELAY_MS = 250;

interface CreateWorkspaceOptions {
  /** The page of the new workspace that opens, "start" for its setup. */
  nextPage?: string;
  onCreated: () => void;
}

/** A name in, a workspace out. The address follows the name while you type. */
export const useCreateWorkspace = ({
  nextPage = "start",
  onCreated,
}: CreateWorkspaceOptions) => {
  const router = useRouter();
  const create = useMutation(api.organizations.mutations.create);
  const remember = useRememberOrganization();
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);

  const trimmed = name.trim();
  const settled = useDebouncedValue(trimmed, ADDRESS_DELAY_MS);
  const address = useQuery(
    api.organizations.address.forName,
    settled ? { name: settled } : "skip"
  );
  const isSettled = settled === trimmed;

  const submit = async () => {
    if (isCreating || !remember) {
      return;
    }
    if (!trimmed) {
      setError("Enter a name first");
      return;
    }
    setIsCreating(true);
    setError(null);
    try {
      const slug = isSettled ? address?.slug : undefined;
      const workspace = await create({ name: trimmed, slug });
      remember(workspace.id);
      onCreated();
      router.push(`/dashboard/${workspace.slug}/${nextPage}`);
    } catch (failure) {
      setError(
        convexErrorMessage(failure, "Couldn’t create the workspace. Try again.")
      );
      setIsCreating(false);
    }
  };

  const changeName = (next: string) => {
    setName(next);
    setError(null);
  };

  return {
    address: trimmed && isSettled ? address : undefined,
    canSubmit: Boolean(remember) && !isCreating,
    changeName,
    error,
    isCreating,
    name,
    submit,
  };
};
