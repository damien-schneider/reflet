import { Toaster } from "@ctrl-ui/react/ui/toast";
import { AuthDialog } from "@/features/auth/components/auth-dialog";
import { Providers } from "@/lib/providers";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <Providers>
      {children}
      {/* An undo covers neither the Reply button nor the bar of a phone. */}
      <Toaster className="in-[body:has(#reply-dock)]:bottom-64 max-md:in-[body:has(#phone-bar):not(:has(#reply-dock))]:bottom-20 md:in-[body:has(#reply-dock)]:bottom-34" />
      <AuthDialog />
    </Providers>
  );
}
