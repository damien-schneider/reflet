import { cn } from "@ctrl-ui/react/lib/cn";
import { Button } from "@ctrl-ui/react/ui/button";
import { ArrowDownIcon } from "@phosphor-icons/react";

interface JumpToEndProps {
  hasNews: boolean;
  isAtEnd: boolean;
  onJump: () => void;
}

/** Floats above the composer once people scroll up. Put it in the footer. */
export function JumpToEnd({ hasNews, isAtEnd, onJump }: JumpToEndProps) {
  return (
    <div
      className={cn(
        "pointer-events-none absolute inset-x-0 bottom-full z-(--z-sticky) flex justify-center pb-2 transition-[opacity,transform] duration-(--duration-fast) motion-reduce:transition-none",
        isAtEnd && "translate-y-1 opacity-0"
      )}
      inert={isAtEnd}
    >
      <div className="bg-card shadow-floating pointer-events-auto rounded-lg">
        <Button
          aria-label={hasNews ? "Go to the new message" : "Go to the latest"}
          iconOnly={!hasNews}
          onClick={onJump}
          size="sm"
          variant="ghost"
        >
          <ArrowDownIcon aria-hidden="true" />
          {hasNews ? "New message" : null}
        </Button>
      </div>
    </div>
  );
}
