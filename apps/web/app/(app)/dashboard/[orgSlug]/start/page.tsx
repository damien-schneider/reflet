import { StartPage } from "@/features/onboarding/components/start-page";

export default async function Start({
  params,
}: {
  params: Promise<{ orgSlug: string }>;
}) {
  const { orgSlug } = await params;
  return <StartPage slug={orgSlug} />;
}
