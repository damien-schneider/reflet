import type { Metadata } from "next";
import { CheckEmail } from "@/features/auth/components/pages/check-email";
import { readAuthTrip } from "@/features/auth/lib/auth-trip";

export const metadata: Metadata = {
  robots: { index: false },
  title: "Check your inbox",
};

export default async function CheckEmailPage({
  searchParams,
}: PageProps<"/auth/check-email">) {
  return <CheckEmail {...readAuthTrip(await searchParams)} />;
}
