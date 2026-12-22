import { Text } from "@ctrl-ui/react/ui/typography";
import type { ReactNode } from "react";
import type { DocsPageEntry } from "@/components/docs/catalogue/docs-page-entry";
import { CodeBlock } from "@/components/docs/code/code-block";
import { DocsPage } from "@/components/docs/page/docs-page";
import {
  DocsSection,
  DocsSubsection,
} from "@/components/docs/page/docs-section";
import { DocsList, DocsText } from "@/components/docs/prose/docs-prose";
import type { PropDefinition } from "@/components/docs/reference/props-table";
import { PropsTable } from "@/components/docs/reference/props-table";
import { ComponentPreview } from "@/components/docs/registry/component-preview";
import { RegistryInstall } from "@/components/docs/registry/registry-install";

export interface Subcomponent {
  description: string;
  name: string;
  props?: readonly PropDefinition[];
}

interface RegistryDocPageProps {
  features: readonly string[];
  importCode: string;
  page: DocsPageEntry;
  preview: ReactNode;
  registryName: string;
  subcomponents: readonly Subcomponent[];
  usageCode: string;
}

function SubcomponentReference({ description, name, props }: Subcomponent) {
  return (
    <DocsSubsection id={name} title={name}>
      <DocsText>{description}</DocsText>
      {props && props.length > 0 ? <PropsTable props={props} /> : null}
    </DocsSubsection>
  );
}

/** A component of the registry: see it, install it, use it, look it up. */
export function RegistryDocPage({
  features,
  importCode,
  page,
  preview,
  registryName,
  subcomponents,
  usageCode,
}: RegistryDocPageProps) {
  return (
    <DocsPage page={page}>
      <DocsSection id="preview" page={page}>
        <ComponentPreview>{preview}</ComponentPreview>
      </DocsSection>
      <DocsSection id="installation" page={page}>
        <RegistryInstall registryName={registryName} />
      </DocsSection>
      <DocsSection id="usage" page={page}>
        <CodeBlock
          code={`${importCode}\n\n${usageCode}`}
          copyLabel="Copy the example"
        />
      </DocsSection>
      <DocsSection id="features" page={page}>
        <DocsList items={features} />
      </DocsSection>
      <DocsSection id="api-reference" page={page}>
        {subcomponents.map((subcomponent) => (
          <SubcomponentReference key={subcomponent.name} {...subcomponent} />
        ))}
        <Text as="p" size="label" tone="muted">
          The installed file is the source of truth for each part, its className
          and its HTML props.
        </Text>
      </DocsSection>
    </DocsPage>
  );
}
