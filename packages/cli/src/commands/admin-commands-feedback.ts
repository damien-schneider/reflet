import type { CommandSpec } from "./admin-flags";
import {
  arg,
  bool,
  choice,
  list,
  optionalChoice,
  req,
  timestamp,
  wholeNumber,
} from "./admin-flags";
import { downloadScreenshots } from "./screenshot-download";

export const FEEDBACK_STATUSES = [
  "open",
  "under_review",
  "planned",
  "in_progress",
  "completed",
  "closed",
] as const;

const FEEDBACK_SORTS = ["votes", "newest", "oldest", "comments"] as const;

const COMMENT_SORTS = ["newest", "oldest"] as const;

const PRIORITIES = ["critical", "high", "medium", "low", "none"] as const;

const COMPLEXITIES = [
  "trivial",
  "simple",
  "moderate",
  "complex",
  "very_complex",
] as const;

const DUPLICATE_ACTIONS = ["confirm", "reject"] as const;

export const FEEDBACK_COMMANDS: Record<string, Record<string, CommandSpec>> = {
  changelog: {
    list: {
      flags: ["limit"],
      run: (c, _p, f) => c.getChangelog(wholeNumber(f.limit, "limit", 1)),
    },
  },
  comment: {
    delete: {
      args: "<commentId>",
      run: (c, p) => c.deleteComment(arg(p, 0, "commentId")),
    },
    official: {
      args: "<commentId> <true|false>",
      run: (c, p) =>
        c.markCommentOfficial(
          arg(p, 0, "commentId"),
          bool(arg(p, 1, "true|false")) === true
        ),
    },
    update: {
      args: "<commentId>",
      flags: ["body"],
      run: (c, p, f) =>
        c.updateComment(arg(p, 0, "commentId"), req(f.body, "body")),
    },
  },
  config: { get: { run: (c) => c.getConfig() } },
  duplicate: {
    list: { run: (c) => c.listPendingDuplicates() },
    merge: {
      args: "<sourceFeedbackId> <targetFeedbackId>",
      flags: ["pair"],
      run: (c, p, f) =>
        c.mergeFeedback({
          pairId: f.pair,
          sourceFeedbackId: arg(p, 0, "sourceFeedbackId"),
          targetFeedbackId: arg(p, 1, "targetFeedbackId"),
        }),
    },
    resolve: {
      args: "<pairId> <confirm|reject>",
      run: (c, p) =>
        c.resolveDuplicate({
          action: choice(arg(p, 1, "confirm|reject"), DUPLICATE_ACTIONS),
          pairId: arg(p, 0, "pairId"),
        }),
    },
  },
  feedback: {
    analysis: {
      args: "<feedbackId>",
      flags: ["priority", "complexity", "time-estimate", "deadline"],
      run: (c, p, f) =>
        c.updateFeedbackAnalysis({
          complexity: optionalChoice(f.complexity, COMPLEXITIES),
          deadline: timestamp(f.deadline),
          feedbackId: arg(p, 0, "feedbackId"),
          priority: optionalChoice(f.priority, PRIORITIES),
          timeEstimate: f["time-estimate"],
        }),
    },
    assign: {
      args: "<feedbackId> [assigneeId]",
      run: (c, p) => c.assignFeedback(arg(p, 0, "feedbackId"), p[1]),
    },
    claim: {
      args: "<feedbackId>",
      flags: ["as"],
      run: (c, p, f) =>
        c.claimFeedback(arg(p, 0, "feedbackId"), req(f.as, "as")),
    },
    "claim-next": {
      flags: ["as", "statuses", "tags"],
      run: (c, _p, f) =>
        c.claimNext({
          claimedBy: req(f.as, "as"),
          statuses: list(f.statuses),
          tagIds: list(f.tags),
        }),
    },
    comment: {
      args: "<feedbackId>",
      flags: ["body", "parent"],
      run: (c, p, f) =>
        c.createComment({
          body: req(f.body, "body"),
          feedbackId: arg(p, 0, "feedbackId"),
          parentId: f.parent,
        }),
    },
    comments: {
      args: "<feedbackId>",
      flags: ["sort"],
      run: (c, p, f) =>
        c.listComments(
          arg(p, 0, "feedbackId"),
          optionalChoice(f.sort, COMMENT_SORTS)
        ),
    },
    create: {
      flags: ["title", "description", "tag"],
      run: (c, _p, f) =>
        c.createFeedback({
          description: req(f.description, "description"),
          tagId: f.tag,
          title: req(f.title, "title"),
        }),
    },
    delete: {
      args: "<feedbackId>",
      run: (c, p) => c.deleteFeedback(arg(p, 0, "feedbackId")),
    },
    get: {
      args: "<feedbackId>",
      run: (c, p) => c.getFeedback(arg(p, 0, "feedbackId")),
    },
    issue: {
      args: "<feedbackId>",
      run: (c, p) => c.createGithubIssue(arg(p, 0, "feedbackId")),
    },
    list: {
      flags: [
        "status",
        "status-id",
        "tag",
        "search",
        "sort",
        "limit",
        "offset",
      ],
      run: (c, _p, f) =>
        c.listFeedback({
          limit: wholeNumber(f.limit, "limit", 1),
          offset: wholeNumber(f.offset, "offset", 0),
          search: f.search,
          sortBy: optionalChoice(f.sort, FEEDBACK_SORTS),
          status: optionalChoice(f.status, FEEDBACK_STATUSES),
          statusId: f["status-id"],
          tagId: f.tag,
        }),
    },
    next: {
      flags: ["statuses", "tags", "limit"],
      run: (c, _p, f) =>
        c.nextFeedback({
          limit: wholeNumber(f.limit, "limit", 1),
          statuses: list(f.statuses),
          tagIds: list(f.tags),
        }),
    },
    restore: {
      args: "<feedbackId>",
      run: (c, p) => c.restoreFeedback(arg(p, 0, "feedbackId")),
    },
    status: {
      args: "<feedbackId> <status|statusId>",
      run: (c, p) => {
        const target = arg(p, 1, "status|statusId");
        return FEEDBACK_STATUSES.some((status) => status === target)
          ? c.setFeedbackStatus(arg(p, 0, "feedbackId"), undefined, target)
          : c.setFeedbackStatus(arg(p, 0, "feedbackId"), target);
      },
    },
    tags: {
      args: "<feedbackId>",
      flags: ["add", "remove"],
      run: (c, p, f) =>
        c.updateFeedbackTags(
          arg(p, 0, "feedbackId"),
          list(f.add),
          list(f.remove)
        ),
    },
    update: {
      args: "<feedbackId>",
      flags: ["title", "description"],
      run: (c, p, f) =>
        c.updateFeedback({
          description: f.description,
          feedbackId: arg(p, 0, "feedbackId"),
          title: f.title,
        }),
    },
  },
  roadmap: { get: { run: (c) => c.getRoadmap() } },
  screenshot: {
    delete: {
      args: "<screenshotId>",
      run: (c, p) => c.deleteScreenshot(arg(p, 0, "screenshotId")),
    },
    download: {
      args: "<feedbackId>",
      flags: ["out"],
      run: (c, p, f) =>
        downloadScreenshots(c, arg(p, 0, "feedbackId"), { out: f.out }),
    },
    list: {
      args: "<feedbackId>",
      run: (c, p) => c.listScreenshots(arg(p, 0, "feedbackId")),
    },
  },
};
