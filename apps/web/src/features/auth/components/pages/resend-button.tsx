import { Button } from "@ctrl-ui/react/ui/button";
import { Spinner } from "@ctrl-ui/react/ui/spinner";
import { Text } from "@ctrl-ui/react/ui/typography";
import { Notice } from "@/components/state/notice";
import type { useResendVerification } from "@/features/auth/hooks/use-resend-verification";

type Resend = ReturnType<typeof useResendVerification>;

function resendLabel({
  isSending,
  secondsLeft,
}: Pick<Resend, "isSending" | "secondsLeft">) {
  if (isSending) {
    return "Sending…";
  }
  return secondsLeft > 0
    ? `Send again in ${secondsLeft} s`
    : "Resend verification email";
}

interface ResendButtonProps extends Pick<Resend, "isSending" | "secondsLeft"> {
  /** Left out inside a form, where the button submits. */
  onResend?: () => void;
  variant: "solid" | "surface";
}

export function ResendButton({
  isSending,
  onResend,
  secondsLeft,
  variant,
}: ResendButtonProps) {
  const isWaiting = isSending || secondsLeft > 0;

  return (
    <Button
      className="w-full"
      disabled={isWaiting}
      focusableWhenDisabled
      onClick={onResend}
      size="lg"
      type={onResend ? "button" : "submit"}
      variant={variant}
    >
      {isSending ? (
        <Spinner aria-hidden="true" data-icon="inline-start" size="xs" />
      ) : null}
      {resendLabel({ isSending, secondsLeft })}
    </Button>
  );
}

/** Whether the email went out. Read out when it changes. */
export function ResendResult({ result }: Pick<Resend, "result">) {
  return (
    <div aria-live="polite">
      {result?.isError ? <Notice tone="error">{result.text}</Notice> : null}
      {result && !result.isError ? (
        <Text as="p" className="text-center wrap-anywhere" tone="muted">
          {result.text}
        </Text>
      ) : null}
    </div>
  );
}
