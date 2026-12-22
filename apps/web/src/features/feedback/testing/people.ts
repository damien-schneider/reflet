import type {
  Member,
  RequestAuthor,
} from "@/features/feedback/workspace/types";
import { toId, toOrgId } from "@/lib/convex-helpers";

export const customer = (
  change: Partial<RequestAuthor> = {}
): RequestAuthor => ({
  company: "Halcyon",
  email: "ada@halcyon.example",
  image: null,
  kind: "customer",
  name: "Ada Okafor",
  trust: "verified",
  ...change,
});

export const visitor = (change: Partial<RequestAuthor> = {}): RequestAuthor =>
  customer({
    company: null,
    email: undefined,
    kind: "visitor",
    name: null,
    trust: null,
    ...change,
  });

export const teammate = (change: Partial<RequestAuthor> = {}): RequestAuthor =>
  customer({
    company: null,
    email: "maya@acme.example",
    kind: "team",
    name: "Maya Chen",
    ...change,
  });

export const member = (userId: string, name: string): Member => ({
  _creationTime: 0,
  _id: toId("organizationMembers", `membership-${userId}`),
  createdAt: 0,
  organizationId: toOrgId("org-acme"),
  role: "member",
  user: { email: `${userId}@acme.example`, image: null, name },
  userId,
});
