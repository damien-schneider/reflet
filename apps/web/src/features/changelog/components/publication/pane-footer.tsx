import { ScrollFade } from "@/components/page/scroll-fade";

/**
 * Stays in reach at the bottom of the pane, however long the pane gets. Below
 * `lg` the pane is a sheet, with its own paper and narrower gutters.
 */
export function PaneFooter({ children }: { children: React.ReactNode }) {
  return (
    <div className="bg-background max-lg:bg-popover sticky bottom-0 z-1 -mx-6 mt-auto -mb-6 flex flex-col gap-2.5 px-6 pt-2 pb-6 max-lg:-mx-4 max-lg:-mb-4 max-lg:px-4 max-lg:pb-4">
      <ScrollFade className="bottom-full max-lg:hidden" edge="bottom" />
      {children}
    </div>
  );
}
