import { readFileSync } from "node:fs";
import { join } from "node:path";
import { Text } from "@ctrl-ui/react/ui/typography";
import { CaretDown } from "@phosphor-icons/react/dist/ssr";
import { CommandRow } from "@/components/developer/command-row";
import { CodeBlock } from "@/components/docs/code/code-block";

const readRegistrySource = (registryName: string): string =>
  readFileSync(
    join(process.cwd(), `../../packages/ui/registry/${registryName}.tsx`),
    "utf-8"
  );

/** One command, or the file itself for projects without the shadcn CLI. */
export function RegistryInstall({ registryName }: { registryName: string }) {
  return (
    <div className="flex flex-col gap-3">
      <CommandRow
        command={`npx shadcn add https://www.reflet.app/r/${registryName}.json`}
      />
      <details className="group/source" data-copy="skip">
        <summary className="hover:text-foreground focus-visible:outline-ring flex min-h-9 w-fit cursor-pointer list-none items-center gap-1.5 rounded-sm focus-visible:outline-2 pointer-coarse:min-h-11 [&::-webkit-details-marker]:hidden">
          <Text size="label" weight="medium">
            Or copy the file yourself
          </Text>
          <CaretDown
            aria-hidden="true"
            className="text-muted-foreground ease-standard size-3.5 transition-transform duration-(--duration-fast) group-open/source:rotate-180 motion-reduce:transition-none"
          />
        </summary>
        <div className="pt-2">
          <CodeBlock
            code={readRegistrySource(registryName).trim()}
            title={`${registryName}.tsx`}
          />
        </div>
      </details>
    </div>
  );
}
