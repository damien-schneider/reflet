"use client";

import { api } from "@reflet/backend/convex/_generated/api";
import { useMutation } from "convex/react";
import { AddAddressForm } from "@/features/project/components/add-address-form";
import { useProjectContext } from "@/features/project/components/project-context";
import { readDomain } from "@/features/project/lib/domain-facts";

export function AddDomainForm() {
  const { organizationId } = useProjectContext();
  const addDomain = useMutation(api.domains.publicMutations.addDomain);
  return (
    <AddAddressForm
      action="Add domain"
      failed="Couldn’t add the domain. Try again."
      hint="A subdomain of a domain you own. Next you add its DNS records."
      label="Domain"
      onAdd={(domain) => addDomain({ domain, organizationId })}
      placeholder="feedback.example.com"
      read={readDomain}
      wrong="Write a domain like feedback.example.com."
    />
  );
}
