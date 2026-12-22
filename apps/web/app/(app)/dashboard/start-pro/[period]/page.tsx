import { StartPro } from "@/features/onboarding/components/start-pro";

export default async function StartProPage({
  params,
}: PageProps<"/dashboard/start-pro/[period]">) {
  const { period } = await params;
  return <StartPro isYearly={period !== "monthly"} />;
}
