import { SecretOnceCard } from "@/components/developer/secret-once-card";

interface SecretOnceBannerProps {
  onDismiss: () => void;
  secret: string;
  title: string;
}

/** The older name of SecretOnceCard, kept until its three callers move over. */
export function SecretOnceBanner(props: SecretOnceBannerProps) {
  return <SecretOnceCard {...props} />;
}
