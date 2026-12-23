import { cn } from "@ctrl-ui/react/lib/cn";
import type { ComponentProps } from "react";

/** The page gutter of the marketing site: 1312px of content at most. */
export function MarketingContainer({
  className,
  ...props
}: ComponentProps<"div">) {
  return (
    <div
      className={cn(
        "mx-auto w-full max-w-[90rem] px-5 sm:px-8 lg:px-16",
        className
      )}
      {...props}
    />
  );
}
