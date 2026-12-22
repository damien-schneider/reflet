import { Spinner } from "@ctrl-ui/react/ui/spinner";
import { Text } from "@ctrl-ui/react/ui/typography";
import { AuthCard } from "@/features/auth/components/auth-card";
import { AuthPage } from "@/features/auth/components/auth-page";

export function AuthLoading({ label = "Loading…" }: { label?: string }) {
  return (
    <AuthPage>
      <AuthCard>
        <div className="flex min-h-40 flex-col items-center justify-center gap-4">
          <Spinner aria-hidden="true" size="md" />
          <Text aria-live="polite" as="p" role="status" tone="muted">
            {label}
          </Text>
        </div>
      </AuthCard>
    </AuthPage>
  );
}
