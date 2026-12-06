import { createInterface } from "node:readline/promises";
import { parseArgs } from "node:util";
import { RefletAdminClient } from "../api/client";
import { RefletApiError } from "../api/transport";
import {
  CONFIG_PATH,
  readStoredConfig,
  resolveApiUrl,
  writeStoredConfig,
} from "../config";
import { SYMBOL, style, terminalSafe } from "../render";

const UNAUTHORIZED = 401;
const FORBIDDEN = 403;

const usage = (
  configPath: string
): string => `${style.bold("reflet login")} [--api-key <fb_sec_…>] [--api-url <url>]

  Checks a secret key against the API, then stores it in ${configPath}.
  Without --api-key, asks for it when run in a terminal.

  --api-key <key>  secret key from Settings → Agents & CLI
  --api-url <url>  API origin of a self-hosted Reflet, kept for later commands

  REFLET_API_KEY and REFLET_API_URL override the stored values.
`;

async function askForSecretKey(): Promise<string> {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  try {
    const answer = await rl.question(
      `${SYMBOL.info} Secret key from Reflet dashboard → Settings → Agents & CLI ${style.dim("(fb_sec_…)")}: `
    );
    return answer.trim();
  } finally {
    rl.close();
  }
}

async function readKey(flag: string | undefined): Promise<string | undefined> {
  if (flag !== undefined) {
    return flag;
  }
  if (process.stdin.isTTY !== true) {
    process.stderr.write(
      `${SYMBOL.cross} No terminal to ask for the key. Pass --api-key fb_sec_… or set REFLET_API_KEY.\n`
    );
    return undefined;
  }
  const answer = await askForSecretKey();
  if (!answer) {
    process.stderr.write(
      `${SYMBOL.cross} No key entered. Create one in Settings → Agents & CLI, then run reflet login again.\n`
    );
    return undefined;
  }
  return answer;
}

/** Returns the organization name, or undefined once the rejection is reported. */
async function verifyKey(
  apiKey: string,
  apiUrl: string
): Promise<string | undefined> {
  const client = new RefletAdminClient({ baseUrl: apiUrl, secretKey: apiKey });
  try {
    return (await client.getOrganization()).name;
  } catch (error) {
    const rejected =
      error instanceof RefletApiError &&
      (error.status === UNAUTHORIZED || error.status === FORBIDDEN);
    if (!rejected) {
      throw error;
    }
    process.stderr.write(
      `${SYMBOL.cross} Key rejected by ${apiUrl}: ${terminalSafe(error.message)}\n`
    );
    return undefined;
  }
}

export async function runLogin(
  argv: string[],
  configPath = CONFIG_PATH
): Promise<number> {
  const { values } = parseArgs({
    args: argv,
    options: {
      "api-key": { type: "string" },
      "api-url": { type: "string" },
      help: { short: "h", type: "boolean" },
    },
  });
  if (values.help) {
    process.stdout.write(usage(configPath));
    return 0;
  }

  const apiKey = await readKey(values["api-key"]);
  if (!apiKey) {
    return 1;
  }

  const stored = readStoredConfig(configPath);
  const apiUrl = values["api-url"] ?? resolveApiUrl(process.env, stored);
  const organizationName = await verifyKey(apiKey, apiUrl);
  if (organizationName === undefined) {
    return 1;
  }

  writeStoredConfig(
    { apiKey, apiUrl: values["api-url"] ?? stored.apiUrl },
    configPath
  );
  process.stdout.write(
    `${SYMBOL.tick} Logged in to ${style.bold(terminalSafe(organizationName))} ${style.dim(`(${configPath})`)}\n`
  );
  const envKey = process.env.REFLET_API_KEY;
  if (envKey && envKey !== apiKey) {
    process.stderr.write(
      `${SYMBOL.warn} REFLET_API_KEY is set in this shell and takes precedence over the stored key. Unset it to use this login.\n`
    );
  }
  return 0;
}
