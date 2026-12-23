import { toast } from "@ctrl-ui/react/ui/toast";
import { api } from "@reflet/backend/convex/_generated/api";
import { useMutation, useQuery } from "convex/react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useRememberOrganization } from "@/features/organizations/hooks/use-active-organization";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { useLeaveSignal } from "@/hooks/use-leave-signal";

const ADDRESS_DELAY_MS = 250;

export const CREATE_FAILURE = "Couldn’t create the workspace. Try again.";

interface CreateWorkspaceOptions {
  /** Whether the dialog around it is open. */
  isOpen?: boolean;
  /** The page of the new workspace that opens, its setup if left out. */
  nextPage?: string;
}

/**
 * A name in, a workspace out, open unless somebody left meanwhile. The address
 * follows the name while you type.
 */
export const useCreateWorkspace = ({
  isOpen,
  nextPage = "start",
}: CreateWorkspaceOptions = {}) => {
  const router = useRouter();
  const leaveSignal = useLeaveSignal(isOpen);
  const createWorkspace = useMutation(api.organizations.mutations.create);
  const remember = useRememberOrganization();
  const [name, changeName] = useState("");
  const [isOpening, setIsOpening] = useState(false);

  const trimmed = name.trim();
  const settled = useDebouncedValue(trimmed, ADDRESS_DELAY_MS);
  const found = useQuery(
    api.organizations.address.forName,
    settled ? { name: settled } : "skip"
  );
  const current = trimmed && settled === trimmed ? found : undefined;
  // Once the workspace is there, the lookup finds its address taken.
  const [sent, setSent] = useState<{ address: typeof current } | null>(null);
  const address = sent ? sent.address : current;

  const create = async () => {
    const signal = leaveSignal();
    setSent({ address });
    const { id, slug } = await createWorkspace({
      name: trimmed,
      slug: address?.slug,
    }).catch((error: unknown) => {
      setSent(null);
      throw error;
    });
    const open = () => {
      remember?.(id);
      router.push(`/dashboard/${slug}/${nextPage}`);
    };
    if (signal.aborted) {
      toast.success(`${trimmed} is ready`, {
        actionProps: { children: "Open", onClick: open },
      });
      return;
    }
    setIsOpening(true);
    open();
  };

  return {
    address,
    changeName,
    create,
    /** Made, and its first page is on the way. */
    isOpening,
    name,
    problems: { name: trimmed ? null : "Enter a name first." },
  };
};

export type NewWorkspace = ReturnType<typeof useCreateWorkspace>;
