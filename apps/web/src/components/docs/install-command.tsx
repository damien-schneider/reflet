import { cn } from "@ctrl-ui/react/lib/cn";
import { CopyButton } from "@/components/copy-button";
import { CODE_FRAME } from "./code-block";

interface InstallCommandProps {
  command: string;
}

function InstallCommand({ command }: InstallCommandProps) {
  return (
    <div className={cn("flex items-center gap-2 py-1 pr-1.5 pl-4", CODE_FRAME)}>
      <pre className="text-foreground text-label min-w-0 flex-1 overflow-x-auto py-1.5 font-mono">
        <code>
          <span aria-hidden className="text-muted-foreground select-none">
            {" "}
          </span>
          {command}
        </code>
      </pre>
      <CopyButton label="Copy command" value={command} />
    </div>
  );
}

export { InstallCommand };
