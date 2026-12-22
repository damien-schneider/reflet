import { BASE64URL_SHA256 } from "@reflet/backend/convex/devtools/constants";
import { z } from "zod";
import { isSameOriginUrl } from "./team-access-delivery";

const MAX_ORIGIN_LENGTH = 500;
const MAX_KEY_LENGTH = 200;
const MAX_RETURN_URL_LENGTH = 2000;

/** What an app asks for in the address of the page. Anything odd is refused. */
export const teamAccessRequestSchema = z
  .object({
    code_challenge: z.string().regex(BASE64URL_SHA256),
    origin: z.string().min(1).max(MAX_ORIGIN_LENGTH),
    public_key: z.string().startsWith("fb_pub_").max(MAX_KEY_LENGTH),
    return_to: z.string().max(MAX_RETURN_URL_LENGTH).optional(),
    state: z.string().regex(BASE64URL_SHA256),
  })
  .refine(
    (params) =>
      params.return_to === undefined ||
      isSameOriginUrl(params.return_to, params.origin)
  )
  .transform((params) => ({
    codeChallenge: params.code_challenge,
    origin: params.origin,
    publicKey: params.public_key,
    returnTo: params.return_to ?? null,
    state: params.state,
  }));

export type TeamAccessRequest = z.infer<typeof teamAccessRequestSchema>;

/** Where signing in comes back to. */
export function teamAccessReturnPath(request: TeamAccessRequest): string {
  const params = new URLSearchParams({
    code_challenge: request.codeChallenge,
    origin: request.origin,
    public_key: request.publicKey,
    state: request.state,
    ...(request.returnTo && { return_to: request.returnTo }),
  });
  return `/auth/team?${params}`;
}
