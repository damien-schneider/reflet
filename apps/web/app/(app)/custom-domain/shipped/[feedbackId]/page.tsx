import type { Metadata } from "next";
import { readDomainSource } from "@/features/portal/server/read-portal";
import { shippedMetadata } from "@/features/portal/shipped/shipped-metadata";
import { ShippedRoute } from "@/features/portal/shipped/shipped-route";

interface PageProps {
  params: Promise<{ feedbackId: string }>;
}

export const generateMetadata = async ({
  params,
}: PageProps): Promise<Metadata> =>
  await shippedMetadata(await readDomainSource(), (await params).feedbackId);

export default async function DomainShippedPage({ params }: PageProps) {
  const { feedbackId } = await params;
  return <ShippedRoute id={feedbackId} source={await readDomainSource()} />;
}
