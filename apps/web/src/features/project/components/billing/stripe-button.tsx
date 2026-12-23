import { Button } from "@ctrl-ui/react/ui/button";
import { Spinner } from "@ctrl-ui/react/ui/spinner";

interface StripeButtonProps {
  children: string;
  isOpening: boolean;
  onClick: () => void;
  variant: "solid" | "surface";
}

/** Leaves for a page of Stripe, and says so while that page is prepared. */
export function StripeButton({
  children,
  isOpening,
  onClick,
  variant,
}: StripeButtonProps) {
  return (
    <Button
      disabled={isOpening}
      focusableWhenDisabled
      onClick={onClick}
      variant={variant}
    >
      {isOpening ? <Spinner aria-hidden="true" size="xs" /> : null}
      {isOpening ? "Opening Stripe…" : children}
    </Button>
  );
}
