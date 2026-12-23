import { api } from "@reflet/backend/convex/_generated/api";
import { useMutation, useQuery } from "convex/react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useRememberOrganization } from "@/features/organizations/hooks/use-active-organization";
import { useDebouncedValue } from "@/hooks/use-debounced-value";

const ADDRESS_DELAY_MS = 250;

export const CREATE_FAILURE = "Couldn’t create the workspace. Try again.";

/**
 * A name in, a workspace out, open on `nextPage`: its setup if left out. The
 * address follows the name while you type.
 */
export const useCreateWorkspace = (nextPage = "start") => {
  const router = useRouter();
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
  const address = trimmed && settled === trimmed ? found : undefined;

  const create = async () => {
    const { id, slug } = await createWorkspace({
      name: trimmed,
      slug: address?.slug,
    });
    remember?.(id);
    setIsOpening(true);
    router.push(`/dashboard/${slug}/${nextPage}`);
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
