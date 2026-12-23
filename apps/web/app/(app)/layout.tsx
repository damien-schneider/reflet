import { PageToaster } from "@/components/state/page-toaster";
import { AuthDialog } from "@/features/auth/components/auth-dialog";
import { Providers } from "@/lib/providers";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <Providers>
      {children}
      <PageToaster />
      <AuthDialog />
    </Providers>
  );
}
