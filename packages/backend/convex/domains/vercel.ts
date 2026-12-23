import { v } from "convex/values";
import { z } from "zod";
import { internalAction } from "../_generated/server";
import type { DomainProblem } from "./domain_problem";
import { domainProblem, domainProblemOf } from "./domain_problem";

const VERCEL_API_BASE = "https://api.vercel.com";
const HTTP_NOT_FOUND = 404;

const DOMAIN_FORMAT_REGEX =
  /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}$/;

const getVercelHeaders = (): Record<string, string> => {
  const token = process.env.VERCEL_API_TOKEN;
  if (!token) {
    throw new Error("VERCEL_API_TOKEN environment variable is not set");
  }
  return {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
  };
};

const getTeamParam = (): string => {
  const teamId = process.env.VERCEL_TEAM_ID;
  return teamId ? `&teamId=${teamId}` : "";
};

const getProjectId = (): string => {
  const projectId = process.env.VERCEL_PROJECT_ID;
  if (!projectId) {
    throw new Error("VERCEL_PROJECT_ID environment variable is not set");
  }
  return projectId;
};

export const validateDomainFormat = (domain: string): boolean =>
  DOMAIN_FORMAT_REGEX.test(domain.toLowerCase());

const vercelErrorSchema = z.object({
  error: z.object({ code: z.string().catch(""), message: z.string() }),
});

/** An answer with an `error` holds nothing else. */
const vercelDomainResponseSchema = vercelErrorSchema.partial().extend({
  verification: z
    .array(
      z.object({
        domain: z.string(),
        reason: z.string().optional(),
        type: z.string(),
        value: z.string(),
      })
    )
    .optional(),
  verified: z.boolean().optional(),
});

const vercelDomainConfigSchema = z.object({
  acceptedChallenges: z.array(z.string()).optional(),
  configuredBy: z
    .union([
      z.literal("A"),
      z.literal("AAAA"),
      z.literal("CNAME"),
      z.literal("http"),
      z.null(),
    ])
    .optional(),
  misconfigured: z.boolean(),
});

type VercelDomain = Omit<
  z.infer<typeof vercelDomainResponseSchema>,
  "error"
> & { problem?: DomainProblem };

const readAnswer = async (
  response: Response,
  doing: string
): Promise<VercelDomain> => {
  const { error, ...domain } = vercelDomainResponseSchema.parse(
    await response.json()
  );
  return error
    ? { problem: domainProblemOf({ ...error, doing, status: response.status }) }
    : domain;
};

const postDomain = async (domain: string): Promise<VercelDomain> => {
  const response = await fetch(
    `${VERCEL_API_BASE}/v10/projects/${getProjectId()}/domains?${getTeamParam()}`,
    {
      body: JSON.stringify({ name: domain }),
      headers: getVercelHeaders(),
      method: "POST",
    }
  );
  return await readAnswer(response, `adding ${domain}`);
};

const readDomain = async (domain: string): Promise<VercelDomain> => {
  const response = await fetch(
    `${VERCEL_API_BASE}/v9/projects/${getProjectId()}/domains/${domain}?${getTeamParam()}`,
    { headers: getVercelHeaders() }
  );
  return await readAnswer(response, `reading ${domain}`);
};

export const addDomainToVercel = internalAction({
  args: { domain: v.string() },
  handler: async (_ctx, args) => {
    const added = await postDomain(args.domain);
    // Another workspace’s claim may have put it on our project already.
    const data = added.problem ? await readDomain(args.domain) : added;

    if (added.problem && data.problem) {
      return { problem: added.problem, success: false };
    }

    return {
      success: true,
      verification: data.verification?.map((v) => ({
        domain: v.domain,
        reason: v.reason,
        type: v.type,
        value: v.value,
      })),
    };
  },
  returns: v.object({
    problem: v.optional(domainProblem),
    success: v.boolean(),
    verification: v.optional(
      v.array(
        v.object({
          domain: v.string(),
          reason: v.optional(v.string()),
          type: v.string(),
          value: v.string(),
        })
      )
    ),
  }),
});

export const removeDomainFromVercel = internalAction({
  args: { domain: v.string() },
  handler: async (_ctx, args) => {
    const projectId = getProjectId();
    const response = await fetch(
      `${VERCEL_API_BASE}/v9/projects/${projectId}/domains/${args.domain}?${getTeamParam()}`,
      {
        headers: getVercelHeaders(),
        method: "DELETE",
      }
    );

    // Already gone is what was asked for: the workspace must get free of it.
    if (response.ok || response.status === HTTP_NOT_FOUND) {
      return { success: true };
    }
    console.error(
      `[domains] Refused while removing ${args.domain}: ${response.status} ${await response.text()}`
    );
    return { success: false };
  },
  returns: v.object({ success: v.boolean() }),
});

export const verifyDomain = internalAction({
  args: { domain: v.string() },
  handler: async (_ctx, args) => {
    const projectId = getProjectId();
    const response = await fetch(
      `${VERCEL_API_BASE}/v9/projects/${projectId}/domains/${args.domain}/verify?${getTeamParam()}`,
      {
        headers: getVercelHeaders(),
        method: "POST",
      }
    );

    const data = await readAnswer(response, `verifying ${args.domain}`);

    if (data.problem) {
      return { problem: data.problem, verified: false };
    }

    return {
      verification: data.verification?.map((v) => ({
        domain: v.domain,
        reason: v.reason,
        type: v.type,
        value: v.value,
      })),
      verified: data.verified ?? false,
    };
  },
  returns: v.object({
    problem: v.optional(domainProblem),
    verification: v.optional(
      v.array(
        v.object({
          domain: v.string(),
          reason: v.optional(v.string()),
          type: v.string(),
          value: v.string(),
        })
      )
    ),
    verified: v.boolean(),
  }),
});

export const getDomainConfig = internalAction({
  args: { domain: v.string() },
  handler: async (_ctx, args) => {
    const response = await fetch(
      `${VERCEL_API_BASE}/v6/domains/${args.domain}/config?${getTeamParam()}`,
      {
        headers: getVercelHeaders(),
        method: "GET",
      }
    );

    if (!response.ok) {
      return { misconfigured: true };
    }

    const data = vercelDomainConfigSchema.parse(await response.json());

    return {
      configuredBy: data.configuredBy ?? undefined,
      misconfigured: data.misconfigured,
    };
  },
  returns: v.object({
    configuredBy: v.optional(v.string()),
    misconfigured: v.boolean(),
  }),
});
