"use client";

import { api } from "@reflet/backend/convex/_generated/api";
import { useMutation } from "convex/react";
import { sourceUrl } from "@/features/ai-context/lib/source-facts";
import { AddAddressForm } from "@/features/project/components/add-address-form";
import { useProjectContext } from "@/features/project/components/project-context";

export function AddSourceForm() {
  const { organizationId } = useProjectContext();
  const create = useMutation(api.integrations.website_references.create);
  return (
    <AddAddressForm
      action="Add page"
      failed="Couldn’t add the page. Try again."
      hint="One public page at a time, not the whole site. Pages that say what your product does work best."
      label="Add a page"
      onAdd={(url) => create({ organizationId, url })}
      placeholder="docs.example.com/start"
      read={sourceUrl}
      wrong="Write the address of a page, like docs.example.com/start."
    />
  );
}
