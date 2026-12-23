import { FEEDBACK_STATUSES } from "./admin-commands-feedback";
import type { CommandSpec } from "./admin-flags";
import {
  arg,
  bool,
  choice,
  day,
  json,
  optionalChoice,
  req,
  timestamp,
  wholeNumber,
} from "./admin-flags";

const LINK_ACTIONS = ["link", "unlink"] as const;

const RELEASE_STATUSES = ["draft", "published", "all"] as const;

const MILESTONE_STATUSES = ["active", "completed", "archived", "all"] as const;

const TIME_HORIZONS = [
  "now",
  "next_month",
  "next_quarter",
  "half_year",
  "next_year",
  "future",
] as const;

const SURVEY_STATUSES = ["draft", "active", "paused", "closed"] as const;

const RESPONSE_STATUSES = ["in_progress", "completed", "abandoned"] as const;

/** The API invites members only; admins are promoted from the dashboard. */
const INVITABLE_ROLES = ["member"] as const;

export const CONTENT_COMMANDS: Record<string, Record<string, CommandSpec>> = {
  invitation: {
    cancel: {
      args: "<invitationId>",
      run: (c, p) => c.cancelInvitation(arg(p, 0, "invitationId")),
    },
    create: {
      flags: ["email", "role"],
      run: (c, _p, f) =>
        c.createInvitation({
          email: req(f.email, "email"),
          role: optionalChoice(f.role, INVITABLE_ROLES),
        }),
    },
    list: { run: (c) => c.listInvitations() },
  },
  member: { list: { run: (c) => c.listMembers() } },
  milestone: {
    complete: {
      args: "<milestoneId>",
      run: (c, p) => c.completeMilestone(arg(p, 0, "milestoneId")),
    },
    create: {
      flags: [
        "name",
        "color",
        "horizon",
        "description",
        "emoji",
        "target-date",
        "public",
      ],
      run: (c, _p, f) =>
        c.createMilestone({
          color: req(f.color, "color"),
          description: f.description,
          emoji: f.emoji,
          isPublic: bool(f.public),
          name: req(f.name, "name"),
          targetDate: day(f["target-date"]),
          timeHorizon: choice(req(f.horizon, "horizon"), TIME_HORIZONS),
        }),
    },
    delete: {
      args: "<milestoneId>",
      run: (c, p) => c.deleteMilestone(arg(p, 0, "milestoneId")),
    },
    get: {
      args: "<milestoneId>",
      run: (c, p) => c.getMilestone(arg(p, 0, "milestoneId")),
    },
    link: {
      args: "<milestoneId> <feedbackId> [link|unlink]",
      run: (c, p) =>
        c.linkMilestoneFeedback(
          arg(p, 0, "milestoneId"),
          arg(p, 1, "feedbackId"),
          choice(p[2] ?? "link", LINK_ACTIONS)
        ),
    },
    list: {
      flags: ["status"],
      run: (c, _p, f) =>
        c.listMilestones({
          status: optionalChoice(f.status, MILESTONE_STATUSES),
        }),
    },
    update: {
      args: "<milestoneId>",
      flags: [
        "name",
        "color",
        "horizon",
        "description",
        "emoji",
        "target-date",
        "public",
      ],
      run: (c, p, f) =>
        c.updateMilestone({
          color: f.color,
          description: f.description,
          emoji: f.emoji,
          isPublic: bool(f.public),
          milestoneId: arg(p, 0, "milestoneId"),
          name: f.name,
          targetDate: day(f["target-date"]),
          timeHorizon: optionalChoice(f.horizon, TIME_HORIZONS),
        }),
    },
  },
  org: {
    get: { run: (c) => c.getOrganization() },
    update: {
      flags: ["name", "public", "color", "support"],
      run: (c, _p, f) =>
        c.updateOrganization({
          isPublic: bool(f.public),
          name: f.name,
          primaryColor: f.color,
          supportEnabled: bool(f.support),
        }),
    },
  },
  release: {
    "cancel-schedule": {
      args: "<releaseId>",
      run: (c, p) => c.cancelScheduledRelease(arg(p, 0, "releaseId")),
    },
    create: {
      flags: ["title", "description", "version"],
      run: (c, _p, f) =>
        c.createRelease({
          description: f.description,
          title: req(f.title, "title"),
          version: f.version,
        }),
    },
    delete: {
      args: "<releaseId>",
      run: (c, p) => c.deleteRelease(arg(p, 0, "releaseId")),
    },
    get: {
      args: "<releaseId>",
      run: (c, p) => c.getRelease(arg(p, 0, "releaseId")),
    },
    link: {
      args: "<releaseId> <feedbackId> [link|unlink]",
      run: (c, p) =>
        c.linkReleaseFeedback(
          arg(p, 0, "releaseId"),
          arg(p, 1, "feedbackId"),
          choice(p[2] ?? "link", LINK_ACTIONS)
        ),
    },
    list: {
      flags: ["status", "limit", "offset"],
      run: (c, _p, f) =>
        c.listReleases({
          limit: wholeNumber(f.limit, "limit", 1),
          offset: wholeNumber(f.offset, "offset", 0),
          status: optionalChoice(f.status, RELEASE_STATUSES),
        }),
    },
    publish: {
      args: "<releaseId>",
      run: (c, p) => c.publishRelease(arg(p, 0, "releaseId")),
    },
    schedule: {
      args: "<releaseId>",
      flags: [
        "at",
        "feedback-status",
        "email-subscribers",
        "notify-voters",
        "push-to-github",
      ],
      run: (c, p, f) =>
        c.scheduleRelease({
          emailSubscribers: bool(f["email-subscribers"]),
          feedbackStatus: optionalChoice(
            f["feedback-status"],
            FEEDBACK_STATUSES
          ),
          notifyVoters: bool(f["notify-voters"]),
          pushToGithub: bool(f["push-to-github"]),
          releaseId: arg(p, 0, "releaseId"),
          scheduledPublishAt: timestamp(req(f.at, "at")) ?? 0,
        }),
    },
    unpublish: {
      args: "<releaseId>",
      run: (c, p) => c.unpublishRelease(arg(p, 0, "releaseId")),
    },
    update: {
      args: "<releaseId>",
      flags: ["title", "description", "version"],
      run: (c, p, f) =>
        c.updateRelease({
          description: f.description,
          releaseId: arg(p, 0, "releaseId"),
          title: f.title,
          version: f.version,
        }),
    },
  },
  status: {
    create: {
      flags: ["name", "color", "icon"],
      run: (c, _p, f) =>
        c.createStatus({
          color: req(f.color, "color"),
          icon: f.icon,
          name: req(f.name, "name"),
        }),
    },
    delete: {
      args: "<statusId>",
      run: (c, p) => c.deleteStatus(arg(p, 0, "statusId")),
    },
    list: { run: (c) => c.listStatuses() },
    update: {
      args: "<statusId>",
      flags: ["name", "color", "icon"],
      run: (c, p, f) =>
        c.updateStatus({
          color: f.color,
          icon: f.icon,
          name: f.name,
          statusId: arg(p, 0, "statusId"),
        }),
    },
  },
  survey: {
    analytics: {
      args: "<surveyId>",
      run: (c, p) => c.getSurveyAnalytics(arg(p, 0, "surveyId")),
    },
    create: {
      flags: ["title", "description", "trigger", "trigger-config", "questions"],
      run: (c, _p, f) =>
        c.createSurvey({
          description: f.description,
          questions: json(req(f.questions, "questions")) ?? [],
          title: req(f.title, "title"),
          triggerConfig: json(f["trigger-config"]),
          triggerType: req(f.trigger, "trigger"),
        }),
    },
    delete: {
      args: "<surveyId>",
      run: (c, p) => c.deleteSurvey(arg(p, 0, "surveyId")),
    },
    duplicate: {
      args: "<surveyId>",
      flags: ["title"],
      run: (c, p, f) => c.duplicateSurvey(arg(p, 0, "surveyId"), f.title),
    },
    get: {
      args: "<surveyId>",
      run: (c, p) => c.getSurvey(arg(p, 0, "surveyId")),
    },
    list: {
      flags: ["status"],
      run: (c, _p, f) =>
        c.listSurveys({
          status: optionalChoice(f.status, SURVEY_STATUSES),
        }),
    },
    responses: {
      args: "<surveyId>",
      flags: ["status", "limit", "cursor"],
      run: (c, p, f) =>
        c.listSurveyResponses(arg(p, 0, "surveyId"), {
          cursor: f.cursor,
          limit: wholeNumber(f.limit, "limit", 1),
          status: optionalChoice(f.status, RESPONSE_STATUSES),
        }),
    },
    status: {
      args: "<surveyId> <draft|active|paused|closed>",
      run: (c, p) =>
        c.updateSurveyStatus(
          arg(p, 0, "surveyId"),
          choice(arg(p, 1, "status"), SURVEY_STATUSES)
        ),
    },
    update: {
      args: "<surveyId>",
      flags: [
        "title",
        "description",
        "trigger",
        "trigger-config",
        "max-responses",
      ],
      run: (c, p, f) =>
        c.updateSurvey({
          description: f.description,
          maxResponses:
            f["max-responses"] === "none"
              ? null
              : wholeNumber(f["max-responses"], "max-responses", 1),
          surveyId: arg(p, 0, "surveyId"),
          title: f.title,
          triggerConfig: json(f["trigger-config"]),
          triggerType: f.trigger,
        }),
    },
  },
  tag: {
    create: {
      flags: ["name", "color", "icon", "description", "public"],
      run: (c, _p, f) =>
        c.createTag({
          color: req(f.color, "color"),
          description: f.description,
          icon: f.icon,
          isPublic: bool(f.public),
          name: req(f.name, "name"),
        }),
    },
    delete: { args: "<tagId>", run: (c, p) => c.deleteTag(arg(p, 0, "tagId")) },
    list: { run: (c) => c.listTags() },
    update: {
      args: "<tagId>",
      flags: ["name", "color", "icon", "description", "public"],
      run: (c, p, f) =>
        c.updateTag({
          color: f.color,
          description: f.description,
          icon: f.icon,
          isPublic: bool(f.public),
          name: f.name,
          tagId: arg(p, 0, "tagId"),
        }),
    },
  },
};
