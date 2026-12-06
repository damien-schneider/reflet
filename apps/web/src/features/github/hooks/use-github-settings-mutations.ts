"use client";

import { api } from "@reflet/backend/convex/_generated/api";
import { useAction, useMutation } from "convex/react";

export function useGitHubSettingsMutations() {
  const selectRepositoryMutation = useMutation(
    api.integrations.github.mutations.selectRepository
  );
  const toggleAutoSyncMutation = useMutation(
    api.integrations.github.mutations.toggleAutoSync
  );
  const disconnectAction = useAction(
    api.integrations.github.client_actions.disconnect
  );
  const dismissWebhookCleanupErrorMutation = useMutation(
    api.integrations.github.mutations.dismissWebhookCleanupError
  );
  const toggleIssuesSyncMutation = useMutation(
    api.integrations.github.issue_sync.toggleIssuesSync
  );
  const setPromoteTriggerMutation = useMutation(
    api.integrations.github.issue_sync.setPromoteTrigger
  );
  const upsertLabelMappingMutation = useMutation(
    api.integrations.github.issue_mappings.upsertLabelMapping
  );
  const deleteLabelMappingMutation = useMutation(
    api.integrations.github.issue_mappings.deleteLabelMapping
  );

  return {
    deleteLabelMappingMutation,
    disconnectAction,
    dismissWebhookCleanupErrorMutation,
    selectRepositoryMutation,
    setPromoteTriggerMutation,
    toggleAutoSyncMutation,
    toggleIssuesSyncMutation,
    upsertLabelMappingMutation,
  };
}
