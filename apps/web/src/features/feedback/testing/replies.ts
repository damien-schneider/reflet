import type { Reply } from "@/features/feedback/request/thread/replies";
import { NOW } from "@/features/feedback/testing/requests";
import { toId } from "@/lib/convex-helpers";

export const reply = (id: string, change: Partial<Reply> = {}): Reply => ({
  _creationTime: NOW,
  _id: toId("comments", id),
  attachments: [],
  author: { company: "Halcyon", name: "Ada Okafor" },
  body: "Any news?",
  canDelete: false,
  canEdit: false,
  createdAt: NOW,
  feedbackId: toId("feedback", "dark"),
  isInternal: false,
  isOfficial: false,
  isTeam: false,
  kind: "customer",
  updatedAt: NOW,
  ...change,
});
