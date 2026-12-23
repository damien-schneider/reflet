import { cn } from "@ctrl-ui/react/lib/cn";

const WIDTHS = {
  /** As wide as text is good to read. */
  column: "max-w-3xl",
  wide: "max-w-[63rem]",
} as const;

interface PortalFrameProps {
  children: React.ReactNode;
  className?: string;
  width?: keyof typeof WIDTHS;
}

/** The one column everything in a portal sits in. */
export function PortalFrame({
  children,
  className,
  width = "wide",
}: PortalFrameProps) {
  return (
    <div
      className={cn("mx-auto w-full px-4 sm:px-6", WIDTHS[width], className)}
    >
      {children}
    </div>
  );
}

/** Every page starts at one height, so its title stays put from page to page. */
export function PortalPage({ className, ...frame }: PortalFrameProps) {
  return (
    <PortalFrame
      className={cn("flex flex-1 flex-col pt-5 sm:pt-6", className)}
      {...frame}
    />
  );
}
