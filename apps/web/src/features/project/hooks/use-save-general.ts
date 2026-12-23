"use client";

import { api } from "@reflet/backend/convex/_generated/api";
import { useMutation } from "convex/react";
import { ConvexError } from "convex/values";
import { useRouter } from "next/navigation";
import { useProjectContext } from "@/features/project/components/project-context";
import type { GeneralValues } from "@/features/project/lib/general-values";
import {
  parseStaleDays,
  toAddressMessage,
  trimSlug,
} from "@/features/project/lib/general-values";
import { convexErrorMessage } from "@/lib/convex-error-message";

const STALE_KEYS = [
  "staleAction",
  "staleDays",
  "staleEnabled",
  "staleKeeps",
] as const satisfies readonly (keyof GeneralValues)[];

const isDefined = (value: unknown) => value !== undefined;

/** The page they are on now, under the new address of the workspace. */
const movedAddress = (from: string, to: string): string | null => {
  const { pathname, search } = window.location;
  const root = `/dashboard/${from}`;
  return from !== to && `${pathname}/`.startsWith(`${root}/`)
    ? `/dashboard/${to}${pathname.slice(root.length)}${search}`
    : null;
};

/** Sends the workspace and the clean-up rule, whichever of the two changed. */
export function useSaveGeneral(saved: GeneralValues) {
  const { organizationId, orgSlug } = useProjectContext();
  const router = useRouter();
  const updateWorkspace = useMutation(api.organizations.mutations.update);
  const updateStale = useMutation(api.feedback.stale.updateSettings);

  const saveWorkspace = async (changes: Partial<GeneralValues>) => {
    const { defaultStatus, isPublic, name, requireApproval } = changes;
    const slug =
      changes.slug === undefined ? undefined : trimSlug(changes.slug);
    if (
      ![defaultStatus, isPublic, name, requireApproval, slug].some(isDefined)
    ) {
      return;
    }
    await updateWorkspace({
      feedbackSettings:
        defaultStatus === undefined && requireApproval === undefined
          ? undefined
          : { defaultStatus, requireApproval },
      id: organizationId,
      isPublic,
      name: name?.trim(),
      slug,
    });
    if (slug !== undefined) {
      const moved = movedAddress(orgSlug, slug);
      if (moved) {
        router.replace(moved);
      }
    }
  };

  const saveStale = async (values: GeneralValues) => {
    await updateStale({
      organizationId,
      settings: {
        action: values.staleAction,
        daysInactive: parseStaleDays(values.staleDays) ?? 0,
        enabled: values.staleEnabled,
        excludeStatuses: values.staleKeeps,
      },
    });
  };

  return async (changes: Partial<GeneralValues>) => {
    try {
      if (STALE_KEYS.some((key) => changes[key] !== undefined)) {
        await saveStale({ ...saved, ...changes });
      }
      await saveWorkspace(changes);
    } catch (error) {
      const message = convexErrorMessage(error, "");
      throw message ? new ConvexError(toAddressMessage(message)) : error;
    }
  };
}
