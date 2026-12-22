import { Text, TextLink } from "@ctrl-ui/react/ui/typography";
import { Sparkle } from "@phosphor-icons/react/dist/ssr";
import Link from "next/link";
import { generateSetupPrompt } from "reflet-cli/prompt";
import { CopyButton } from "@/components/copy-button";
import { START_PAGES } from "@/components/docs/catalogue/start-pages";

/** The shortest way in, before any guide. */
export function AgentBanner() {
  return (
    <div className="bg-well flex flex-wrap items-center gap-x-5 gap-y-4 rounded-2xl px-6 py-5">
      <Sparkle
        aria-hidden="true"
        className="text-muted-foreground size-5 shrink-0 max-sm:hidden"
      />
      <div className="flex min-w-0 flex-1 basis-72 flex-col gap-0.5">
        <Text weight="medium">Fastest: let your coding agent install it</Text>
        <Text className="text-pretty" size="label" tone="muted">
          One prompt. It reads your codebase, picks the widget or the SDK, and
          signs users the way your app does.{" "}
          <TextLink render={<Link href={START_PAGES.installWithAgent.href} />}>
            See what it does
          </TextLink>
        </Text>
      </div>
      <CopyButton
        label="Copy setup prompt"
        text="Copy setup prompt"
        value={generateSetupPrompt()}
        variant="solid"
      />
    </div>
  );
}
