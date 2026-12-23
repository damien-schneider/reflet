import { AppShellContent } from "@ctrl-ui/react/ui/app-shell";

/**
 * Where a page goes. It is as tall as the window lets it be and never scrolls
 * itself: `Page`, `DetailPage` and `SplitPage` fill it and scroll inside.
 */
export function FrameContent({
  children,
  ...props
}: React.ComponentProps<typeof AppShellContent>) {
  return (
    <AppShellContent {...props}>
      <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-y-auto">
        {children}
      </div>
    </AppShellContent>
  );
}
