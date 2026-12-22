import { cn } from "@ctrl-ui/react/lib/cn";

/** The one column every page of a portal sits in. */
export function PortalFrame({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("mx-auto w-full max-w-[63rem] px-4 sm:px-6", className)}>
      {children}
    </div>
  );
}
