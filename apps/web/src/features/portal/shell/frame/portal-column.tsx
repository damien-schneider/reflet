import { cn } from "@ctrl-ui/react/lib/cn";

/** A column as wide as a page is good to read. */
export function PortalColumn({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "mx-auto flex w-full max-w-3xl flex-1 flex-col px-4 sm:px-6",
        className
      )}
    >
      {children}
    </div>
  );
}
