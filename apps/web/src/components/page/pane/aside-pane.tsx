import { cn } from "@ctrl-ui/react/lib/cn";
import { ScrollArea } from "@ctrl-ui/react/ui/scroll-area";
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@ctrl-ui/react/ui/sheet";
import { useRef } from "react";
import { VIEWPORT_STOP } from "@/components/page/pane/viewport-stop";
import { useFocusHeir } from "@/hooks/use-focus-heir";

/**
 * The server cannot know the width and renders the pane. The step at which it
 * leaves is repeated in CSS, so a phone never paints it.
 */
const WIDTH_CLASS = {
  narrow: "w-88 max-xl:hidden",
  wide: "w-88 max-lg:hidden xl:w-115",
} as const;

interface AsidePaneProps {
  children: React.ReactNode;
  isWide: boolean;
  label: string;
  onOpenChange: (open: boolean) => void;
  /** Only read while there is no room for the pane. */
  open: boolean;
  width?: keyof typeof WIDTH_CLASS;
}

/**
 * The second pane of a page: beside it behind a hairline when there is room, in
 * a sheet when there is not. The content mounts once either way.
 */
export function AsidePane({
  children,
  isWide,
  label,
  onOpenChange,
  open,
  width = "wide",
}: AsidePaneProps) {
  const paneRef = useRef<HTMLElement>(null);
  const place = useFocusHeir(() => paneRef.current);
  if (isWide) {
    return (
      <aside
        aria-label={label}
        className={cn(
          "border-line flex shrink-0 flex-col border-s outline-none",
          WIDTH_CLASS[width]
        )}
        ref={paneRef}
        tabIndex={-1}
        {...place}
      >
        <ScrollArea
          className="min-h-0 flex-1"
          contentClassName="flex min-h-full flex-col gap-8 px-6 pt-4 pb-6"
          lockAxis="x"
          viewportProps={VIEWPORT_STOP}
        >
          {children}
        </ScrollArea>
      </aside>
    );
  }

  return (
    <Sheet onOpenChange={onOpenChange} open={open}>
      <SheetContent className="w-full max-w-md" showCloseButton>
        <SheetHeader>
          <SheetTitle>{label}</SheetTitle>
        </SheetHeader>
        <SheetBody className="gap-8">{children}</SheetBody>
      </SheetContent>
    </Sheet>
  );
}
