import type { Infer } from "convex/values";
import { v } from "convex/values";
import type { Doc, Id } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";
import { query } from "../_generated/server";
import { getFeedbackCategories } from "../feedback/categories/visibility";
import { isFeedbackPublishable } from "../feedback/property_values";
import { isFeedbackPubliclyVisible } from "../feedback/public_projection";
import { isOrgMemberViewer } from "../shared/access";
import { releaseSourceDate } from "./release_lifecycle";
import type { SemverParts } from "./semver";
import {
  compareSemver,
  isVersionIncrement,
  nextVersions,
  parseSemver,
} from "./semver";
import { changelogTables } from "./tableFields";

const linkedFeedback = v.object({
  _id: v.id("feedback"),
  status: v.string(),
  title: v.string(),
  voteCount: v.number(),
});

const MAX_PUBLIC_RELEASES = 100;
const MAX_TEAM_RELEASES = 200;
const MAX_VERSIONS = 500;

function highestVersion(
  versions: string[]
): { parts: SemverParts; version: string } | null {
  let highest: { parts: SemverParts; version: string } | null = null;
  for (const version of versions) {
    const parts = parseSemver(version);
    if (parts && (!highest || compareSemver(parts, highest.parts) > 0)) {
      highest = { parts, version };
    }
  }
  return highest;
}

async function withLinkedFeedback(
  ctx: QueryCtx,
  options: {
    isMember: boolean;
    org: Doc<"organizations">;
    /** Leaves out what customers cannot open, also for the team. */
    publicOnly?: boolean;
    releaseId: Id<"releases">;
  }
): Promise<Infer<typeof linkedFeedback>[]> {
  const { isMember, org, publicOnly = false, releaseId } = options;
  const links = await ctx.db
    .query("releaseFeedback")
    .withIndex("by_release", (q) => q.eq("releaseId", releaseId))
    .collect();

  const feedback = await Promise.all(
    links.map(async (link) => {
      const item = await ctx.db.get(link.feedbackId);
      const isVisible =
        item?.organizationId === org._id &&
        (isMember
          ? !publicOnly || isFeedbackPublishable(item)
          : isFeedbackPubliclyVisible(org, item));
      return item && isVisible
        ? {
            _id: item._id,
            status: item.status,
            title: item.title,
            voteCount: item.voteCount,
          }
        : null;
    })
  );

  return feedback.filter((item) => item !== null);
}

function byPublishedDesc(
  a: { createdAt: number; publishedAt?: number },
  b: { createdAt: number; publishedAt?: number }
): number {
  if (a.publishedAt && b.publishedAt) {
    return b.publishedAt - a.publishedAt;
  }
  if (a.publishedAt) {
    return -1;
  }
  if (b.publishedAt) {
    return 1;
  }
  return b.createdAt - a.createdAt;
}

/** Members. Whole releases, the 200 newest; `releases.list.forTeam` is lighter. */
export const list = query({
  args: {
    organizationId: v.id("organizations"),
    publishedOnly: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const org = await ctx.db.get(args.organizationId);
    if (!org) {
      return [];
    }

    if (!(await isOrgMemberViewer(ctx, args.organizationId))) {
      return [];
    }

    let releases = await ctx.db
      .query("releases")
      .withIndex("by_organization", (q) =>
        q.eq("organizationId", args.organizationId)
      )
      .order("desc")
      .take(MAX_TEAM_RELEASES);

    if (args.publishedOnly) {
      releases = releases.filter((r) => r.publishedAt !== undefined);
    }

    releases.sort(byPublishedDesc);

    return await Promise.all(
      releases.map(async (release) => {
        const feedback = await withLinkedFeedback(ctx, {
          isMember: true,
          org,
          releaseId: release._id,
        });

        const snapshot = await ctx.db
          .query("releaseCommits")
          .withIndex("by_release", (q) => q.eq("releaseId", release._id))
          .first();
        return {
          ...release,
          commitCount: snapshot?.commits.length ?? 0,
          feedback,
          sourceDate: releaseSourceDate(release, snapshot),
        };
      })
    );
  },
  returns: v.array(
    v.object({
      ...changelogTables.releases.validator.fields,
      _creationTime: v.number(),
      _id: v.id("releases"),
      commitCount: v.number(),
      feedback: v.array(linkedFeedback),
      sourceDate: v.number(),
    })
  ),
});

/** Takes any text: a broken link leads to a page that says so. */
export const get = query({
  args: { id: v.string() },
  handler: async (ctx, args) => {
    const releaseId = ctx.db.normalizeId("releases", args.id);
    const release = releaseId ? await ctx.db.get(releaseId) : null;
    if (!release) {
      return null;
    }

    const org = await ctx.db.get(release.organizationId);
    if (!org) {
      return null;
    }

    if (!(await isOrgMemberViewer(ctx, release.organizationId))) {
      return null;
    }

    const links = await ctx.db
      .query("releaseFeedback")
      .withIndex("by_release", (q) => q.eq("releaseId", release._id))
      .collect();

    const feedbackItems = await Promise.all(
      links.map(async (link) => {
        const feedback = await ctx.db.get(link.feedbackId);
        if (feedback?.organizationId !== org._id) {
          return null;
        }
        return {
          ...feedback,
          tags: await getFeedbackCategories(ctx, feedback._id, true),
        };
      })
    );

    return {
      ...release,
      feedbackItems: feedbackItems.filter((item) => item !== null),
      isMember: true,
      organization: org,
    };
  },
});

/**
 * The public changelog. A page made for customers asks for `publicOnly`, so
 * members see there what visitors see.
 */
export const listPublished = query({
  args: {
    organizationId: v.id("organizations"),
    publicOnly: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const org = await ctx.db.get(args.organizationId);
    if (!org) {
      return [];
    }

    const isMember = await isOrgMemberViewer(ctx, args.organizationId);
    if (!(org.isPublic || isMember)) {
      return [];
    }

    const publishedReleases = await ctx.db
      .query("releases")
      .withIndex("by_published", (q) =>
        q.eq("organizationId", args.organizationId).gt("publishedAt", 0)
      )
      .order("desc")
      .take(MAX_PUBLIC_RELEASES);

    return await Promise.all(
      publishedReleases.map(async (release) => ({
        _creationTime: release._creationTime,
        _id: release._id,
        description: release.description,
        feedback: await withLinkedFeedback(ctx, {
          isMember,
          org,
          publicOnly: args.publicOnly,
          releaseId: release._id,
        }),
        githubHtmlUrl: release.githubHtmlUrl,
        githubReleaseId: release.githubReleaseId,
        publishedAt: release.publishedAt,
        title: release.title,
        version: release.version,
      }))
    );
  },
  returns: v.array(
    v.object({
      _creationTime: v.number(),
      _id: v.id("releases"),
      description: v.optional(v.string()),
      feedback: v.array(linkedFeedback),
      githubHtmlUrl: v.optional(v.string()),
      githubReleaseId: v.optional(v.string()),
      publishedAt: v.optional(v.number()),
      title: v.string(),
      version: v.optional(v.string()),
    })
  ),
});

/** Versions in use here and on GitHub, without those of the release being edited. */
const knownVersions = async (
  ctx: QueryCtx,
  args: {
    excludeReleaseId?: Id<"releases">;
    organizationId: Id<"organizations">;
  }
): Promise<{ drafts: string[]; released: string[] }> => {
  const { excludeReleaseId, organizationId } = args;
  const releases = await ctx.db
    .query("releases")
    .withIndex("by_organization", (q) => q.eq("organizationId", organizationId))
    .order("desc")
    .take(MAX_VERSIONS);
  const githubReleases = await ctx.db
    .query("githubReleases")
    .withIndex("by_organization", (q) => q.eq("organizationId", organizationId))
    .order("desc")
    .take(MAX_VERSIONS);

  const isExcluded = (releaseId: Id<"releases"> | undefined): boolean =>
    excludeReleaseId !== undefined && releaseId === excludeReleaseId;
  const versionsWhere = (isPublished: boolean): string[] =>
    releases.flatMap(({ _id, publishedAt, version }) =>
      version && Boolean(publishedAt) === isPublished && !isExcluded(_id)
        ? [version]
        : []
    );
  return {
    drafts: versionsWhere(false),
    released: [
      ...versionsWhere(true),
      ...githubReleases.flatMap(({ isDraft, refletReleaseId, tagName }) =>
        isDraft || isExcluded(refletReleaseId) ? [] : [tagName]
      ),
    ],
  };
};

export const getNextVersion = query({
  args: {
    excludeReleaseId: v.optional(v.id("releases")),
    organizationId: v.id("organizations"),
  },
  handler: async (ctx, args) => {
    const org = await ctx.db.get(args.organizationId);
    const isMember = await isOrgMemberViewer(ctx, args.organizationId);
    if (!(org && isMember)) {
      return {
        autoVersioning: true,
        current: null,
        defaultIncrement: "patch" as const,
        major: null,
        minor: null,
        patch: null,
      };
    }

    const settings = org.changelogSettings;
    const autoVersioning = settings?.autoVersioning !== false;
    const defaultIncrement = isVersionIncrement(settings?.versionIncrement)
      ? settings.versionIncrement
      : "patch";
    const prefix = settings?.versionPrefix ?? "v";

    const { drafts, released } = await knownVersions(ctx, args);
    const latestReleased = highestVersion(released);
    const highestKnown = highestVersion([...released, ...drafts]);

    return {
      autoVersioning,
      current: latestReleased?.version ?? null,
      defaultIncrement,
      ...nextVersions(
        highestKnown?.parts ?? { major: 0, minor: 0, patch: 0 },
        prefix
      ),
    };
  },
  returns: v.object({
    autoVersioning: v.boolean(),
    current: v.union(v.string(), v.null()),
    defaultIncrement: v.union(
      v.literal("major"),
      v.literal("minor"),
      v.literal("patch")
    ),
    major: v.union(v.string(), v.null()),
    minor: v.union(v.string(), v.null()),
    patch: v.union(v.string(), v.null()),
  }),
});
