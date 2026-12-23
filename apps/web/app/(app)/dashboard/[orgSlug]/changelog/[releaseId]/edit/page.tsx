"use client";

import { use } from "react";
import { SavedRelease } from "@/features/changelog/components/editor/saved-release";

interface EditReleaseRouteProps {
  params: Promise<{ orgSlug: string; releaseId: string }>;
}

export default function EditReleaseRoute({ params }: EditReleaseRouteProps) {
  return <SavedRelease {...use(params)} />;
}
