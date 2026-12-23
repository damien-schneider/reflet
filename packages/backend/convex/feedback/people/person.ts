import type { Infer } from "convex/values";
import { v } from "convex/values";
import { z } from "zod";
import type { Doc, Id } from "../../_generated/dataModel";
import type { QueryCtx } from "../../_generated/server";
import { authComponent } from "../../auth/auth";
import { publicName } from "../../people/public_name";
import { nonUserActorName, SYSTEM_ACTOR_ID } from "../../shared/actors";

const ANONYMOUS_PREFIX = "anonymous:";
const UNKNOWN_EMAIL = "unknown";
/** Beyond this many different accounts on one screen, the rest stay unnamed. */
const MAX_ACCOUNTS = 400;

export const personKind = v.union(
  v.literal("team"),
  v.literal("customer"),
  v.literal("visitor"),
  v.literal("cli")
);

/** How sure the team can be of who wrote. Only members see it. */
export const personTrust = v.union(
  v.literal("portal"),
  v.literal("verified"),
  v.literal("named"),
  v.null()
);

export const personValidator = v.object({
  company: v.union(v.string(), v.null()),
  email: v.optional(v.string()),
  image: v.union(v.string(), v.null()),
  kind: personKind,
  name: v.union(v.string(), v.null()),
  trust: personTrust,
});

export type Person = Infer<typeof personValidator>;

/** Somebody of the team, as only the team sees them. */
export const teammateValidator = v.object({
  email: v.optional(v.string()),
  id: v.string(),
  image: v.union(v.string(), v.null()),
  name: v.union(v.string(), v.null()),
});

export type Teammate = Infer<typeof teammateValidator>;

export interface Viewer {
  isMember: boolean;
  teamIds: ReadonlySet<string>;
}

type Authored = Pick<
  Doc<"feedback">,
  "authorId" | "context" | "externalUserId" | "source"
>;

interface Account {
  email?: string;
  image?: string | null;
  name?: string;
}

const NOBODY: Person = {
  company: null,
  image: null,
  kind: "visitor",
  name: null,
  trust: null,
};

const companyMetadata = z.object({
  company: z.union([
    z.string().min(1),
    z.object({ name: z.string().min(1) }).transform((company) => company.name),
  ]),
});

const companyOf = (metadata: unknown): string | null => {
  const parsed = companyMetadata.safeParse(metadata);
  return parsed.success ? parsed.data.company : null;
};

const nameFor = (
  name: string | undefined,
  { isMember }: Pick<Viewer, "isMember">
): string | null => (isMember ? name : publicName(name)) || null;

export function externalPerson(
  user: Doc<"externalUsers">,
  isMember: boolean
): Person {
  const isKnown = Boolean(user.verified || user.name || user.email);
  const trust = user.verified ? "verified" : "named";
  return {
    company: isMember ? companyOf(user.metadata) : null,
    email: isMember ? user.email : undefined,
    image: user.avatar ?? null,
    kind: isKnown ? "customer" : "visitor",
    name: nameFor(user.name, { isMember }),
    trust: isMember && isKnown ? trust : null,
  };
}

/** `anonymous:<email>` is how the portal stores a visitor without an account. */
const visitorPerson = (authorId: string, isMember: boolean): Person => {
  const email = authorId.slice(ANONYMOUS_PREFIX.length);
  return {
    ...NOBODY,
    email: isMember && email !== UNKNOWN_EMAIL ? email : undefined,
  };
};

/** The widget and the SDK stamp their version, plain API calls do not. */
export const cameFromWidget = (
  feedback: Pick<Doc<"feedback">, "context" | "source">
): boolean =>
  feedback.source === "widget" ||
  (feedback.source === "api" && feedback.context?.sdkVersion !== undefined);

function unsignedPerson(feedback: Authored): Person {
  const isMachine = feedback.source === "api" && !cameFromWidget(feedback);
  return isMachine ? { ...NOBODY, kind: "cli" } : NOBODY;
}

const machinePerson = (authorId: string): Person => ({
  ...NOBODY,
  kind: "cli",
  name:
    authorId === SYSTEM_ACTOR_ID
      ? "GitHub"
      : (nonUserActorName(authorId) ?? null),
});

const asTeammate = (userId: string, account: Account): Teammate => ({
  email: account.email,
  id: userId,
  image: account.image ?? null,
  name: account.name ?? null,
});

/** One read per key, shared by everybody who asks while it is on its way. */
function readOnce<T>(
  reads: Map<string, Promise<T>>,
  key: string,
  read: () => Promise<T>
): Promise<T> {
  const known = reads.get(key);
  if (known) {
    return known;
  }
  const started = read();
  reads.set(key, started);
  return started;
}

/**
 * Turns the ids on requests and comments into people, for one viewer. Emails,
 * companies and trust are for members only. Each account is read once.
 */
export function createPersonResolver(ctx: QueryCtx, viewer: Viewer) {
  const accounts = new Map<string, Promise<Account | null>>();
  const externalUsers = new Map<string, Promise<Person>>();

  const accountOf = (userId: string): Promise<Account | null> =>
    readOnce(accounts, userId, () =>
      accounts.size < MAX_ACCOUNTS
        ? authComponent.getAnyUserById(ctx, userId)
        : Promise.resolve(null)
    );

  const accountPerson = async (userId: string): Promise<Person> => {
    const account = await accountOf(userId);
    const isTeam = viewer.teamIds.has(userId);
    return {
      company: null,
      email: viewer.isMember ? account?.email : undefined,
      image: account?.image ?? null,
      kind: isTeam ? "team" : "customer",
      name: nameFor(account?.name, viewer),
      trust: viewer.isMember && account && !isTeam ? "portal" : null,
    };
  };

  const externalPersonOf = (id: Id<"externalUsers">): Promise<Person> =>
    readOnce(externalUsers, id, async () => {
      const user = await ctx.db.get(id);
      return user ? externalPerson(user, viewer.isMember) : NOBODY;
    });

  return {
    accountPerson,
    authorOf: async (feedback: Authored): Promise<Person> => {
      const { authorId, externalUserId } = feedback;
      if (externalUserId) {
        return await externalPersonOf(externalUserId);
      }
      if (!authorId) {
        return unsignedPerson(feedback);
      }
      if (authorId.startsWith(ANONYMOUS_PREFIX)) {
        return visitorPerson(authorId, viewer.isMember);
      }
      return nonUserActorName(authorId)
        ? machinePerson(authorId)
        : await accountPerson(authorId);
    },
    teammateOf: async (
      userId: string | undefined
    ): Promise<Teammate | null> => {
      const account = userId ? await accountOf(userId) : null;
      return userId && account ? asTeammate(userId, account) : null;
    },
  };
}

export type PersonResolver = ReturnType<typeof createPersonResolver>;
