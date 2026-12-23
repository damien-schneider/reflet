import { cn } from "@ctrl-ui/react/lib/cn";
import { Toaster } from "@ctrl-ui/react/ui/toast";

/**
 * Toasts never lie on the button somebody needs next. They keep above what
 * stays at the bottom: `#phone-bar`, `#comment-dock` or `#reply-dock`. In the
 * dashboard, which has the phone bar on every page, a wide screen shows them
 * beside the rail, because the panes on the right end in Save or Publish.
 */
export function PageToaster() {
  return (
    <Toaster
      className={cn(
        "[body:has(#comment-dock)_&]:bottom-24 md:[body:has(#comment-dock)_&]:bottom-52",
        "max-lg:[body:has(#phone-bar):not(:has(#reply-dock))_&]:bottom-20",
        "max-lg:[body:has(#reply-dock)_&]:bottom-64 max-[22.5rem]:[body:has(#reply-dock)_&]:bottom-80",
        "lg:[body:has(#reply-dock)_&]:bottom-36",
        "lg:[body:has(#phone-bar)_&]:start-20 lg:[body:has(#phone-bar)_&]:end-auto",
        "lg:[body:has(#phone-bar):has(#cookie-question)_&]:start-104"
      )}
    />
  );
}
