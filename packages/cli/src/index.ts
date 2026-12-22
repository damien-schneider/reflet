#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { homedir } from "node:os";
import { createInterface } from "node:readline/promises";
import { parseArgs } from "node:util";
import { LIVE_HUB_DEFAULT_PORT } from "reflet-sdk/live-hub";
import { AGENT_PROMPT } from "./agent-prompt";
import { ADMIN_RESOURCES, runAdmin } from "./commands/admin";
import { runAgentInstall } from "./commands/agent-install";
import { runDoctor } from "./commands/doctor";
import type { InitReport } from "./commands/init";
import { runInit, SDK_PACKAGE } from "./commands/init";
import { runLogin } from "./commands/login";
import { runLive } from "./live/live-command";
import { LIVE_AGENT_PROMPT } from "./live/live-prompt";
import { DEFAULT_TIMEOUT_SECONDS } from "./live/watch";
import type { PackageManager } from "./project";
import { nodeFileSystem } from "./project";
import { heading, indent, SYMBOL, style, terminalSafe } from "./render";
import { SETUP_PROMPT } from "./setup-prompt";
import { isWidgetPosition, WIDGET_POSITIONS } from "./widget-position";

// Same depth from src/ and from dist/, so this resolves in both
function readVersion(): string {
  try {
    const manifest: unknown = JSON.parse(
      readFileSync(new URL("../package.json", import.meta.url), "utf8")
    );
    return typeof manifest === "object" &&
      manifest !== null &&
      typeof Reflect.get(manifest, "version") === "string"
      ? Reflect.get(manifest, "version")
      : "0.0.0";
  } catch {
    return "0.0.0";
  }
}

const INSTALL_COMMAND: Record<PackageManager, string[]> = {
  bun: ["add"],
  npm: ["install"],
  pnpm: ["add"],
  yarn: ["add"],
};

const HELP = `${style.bold("reflet")} — the Reflet feedback widget and admin API from your terminal

${style.bold("Widget setup")}
  reflet init [options]     install the SDK and mount the widget
  reflet doctor             check an existing setup
  reflet prompt             print the setup prompt for a coding agent

${style.bold("Coding agents")}
  reflet agent install      write the feedback and live loops as skills in this repository
    --global               write the live loop once for every repository (~/.claude, ~/.agents)
  reflet prompt agent       print the fix-a-feedback loop for a coding agent
  reflet prompt live        print the follow-my-recording loop for a coding agent
  reflet live               start Reflet Live and open its window to record across your apps
    --port <n>             port of the Live window (default ${LIVE_HUB_DEFAULT_PORT})
    --no-open              do not open the Live window
  reflet live watch         wait for what you say while Reflet Live records
    --timeout <seconds>    return with nothing new after this long (default ${DEFAULT_TIMEOUT_SECONDS})
    --json                 print JSON (default when piped)

${style.bold("Admin API")} ${style.dim("(REFLET_API_KEY or reflet login)")}
  reflet login              store a secret key in ~/.reflet/config.json
  reflet <resource> <action> [args] [--flags] [--json]
  resources: ${ADMIN_RESOURCES.join(", ")}
  reflet <resource>         list its actions

${style.bold("Options for init")}
  --public-key <key>        your fb_pub_… key from the Reflet dashboard
  --position <corner>       bottom-right (default), bottom-left, top-right, top-left
  --dry-run                 show what would change without writing
  --skip-install            do not run the package manager
  --yes                     never prompt, use defaults
  --cwd <dir>               project root (defaults to the current directory)

${style.bold("Examples")}
  npx reflet-cli init --public-key fb_pub_abc --yes
  npx reflet-cli agent install
  npx reflet-cli live
  npx reflet-cli login --api-key fb_sec_abc
  npx reflet-cli feedback claim-next --json
  npx reflet-cli screenshot download <id>
  npx reflet-cli feedback status <id> completed`;

const AGENT_INSTALL_HELP = `${style.bold("reflet agent install")} [--global] [--dry-run] [--cwd <dir>]

  Writes the feedback and live loops as agent skills in this repository.

  --global     write the live loop once for every repository (~/.claude, ~/.agents)
  --dry-run    show what would change without writing
  --cwd <dir>  repository root (defaults to the current directory)`;

function install(manager: PackageManager, cwd: string): void {
  const args = [...INSTALL_COMMAND[manager], SDK_PACKAGE];
  process.stdout.write(
    `${SYMBOL.info} ${style.dim(`${manager} ${args.join(" ")}`)}\n`
  );

  const result = spawnSync(manager, args, { cwd, stdio: "inherit" });
  if (result.status !== 0) {
    throw new Error(
      `${manager} ${args.join(" ")} failed — install ${SDK_PACKAGE} yourself and rerun with --skip-install`
    );
  }
}

async function askForKey(): Promise<string | undefined> {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  try {
    const answer = await rl.question(
      `${SYMBOL.info} Public key from your Reflet dashboard ${style.dim("(fb_pub_…, leave empty to fill in later)")}: `
    );
    return answer.trim() || undefined;
  } finally {
    rl.close();
  }
}

function reportChanges(report: InitReport, dryRun: boolean): void {
  process.stdout.write(heading(dryRun ? "Would change" : "Changed"));
  process.stdout.write("\n");

  for (const change of report.changes) {
    const symbol = change.status === "skipped" ? SYMBOL.warn : SYMBOL.tick;
    const note = change.note ? style.dim(` — ${change.note}`) : "";
    process.stdout.write(
      indent(`${symbol} ${change.path} ${style.dim(change.status)}${note}\n`)
    );
  }

  const skipped = report.changes.some((change) => change.status === "skipped");
  if (skipped) {
    process.stdout.write(heading("Add this yourself"));
    process.stdout.write(`\n${indent(report.snippet)}\n`);
  }

  const needsKey = report.changes.some(
    (change) => change.note === "fill in your public key"
  );

  process.stdout.write(heading("Next"));
  process.stdout.write(
    `\n${indent(
      [
        needsKey
          ? `Set ${style.cyan(report.envKey)} to your fb_pub_… key (Reflet dashboard → Settings → API Keys & Widget).`
          : null,
        "Start the app and click the floating button.",
        `Stuck? ${style.cyan("npx reflet-cli doctor")}`,
      ]
        .filter(Boolean)
        .join("\n")
    )}\n\n`
  );
}

async function commandInit(values: {
  cwd?: string;
  "dry-run"?: boolean;
  position?: string;
  "public-key"?: string;
  "skip-install"?: boolean;
  yes?: boolean;
}): Promise<number> {
  const dryRun = values["dry-run"] === true;

  const position = values.position;
  if (position !== undefined && !isWidgetPosition(position)) {
    process.stderr.write(
      `${SYMBOL.cross} Unknown position "${position}" — expected one of ${WIDGET_POSITIONS.join(", ")}\n`
    );
    return 1;
  }

  const interactive =
    !(values.yes || values["public-key"] || dryRun) &&
    process.stdin.isTTY === true;

  const publicKey =
    values["public-key"] ?? (interactive ? await askForKey() : undefined);

  const report = runInit({
    cwd: values.cwd ?? process.cwd(),
    dryRun,
    files: nodeFileSystem,
    install,
    position,
    publicKey,
    skipInstall: values["skip-install"] === true,
  });

  reportChanges(report, dryRun);
  return 0;
}

function commandDoctor(cwd: string): number {
  const { checks, ok } = runDoctor(nodeFileSystem, cwd);

  process.stdout.write(heading("Reflet setup"));
  process.stdout.write("\n");
  for (const check of checks) {
    const symbol = check.ok ? SYMBOL.tick : SYMBOL.cross;
    const hint = check.ok || !check.hint ? "" : style.dim(` — ${check.hint}`);
    process.stdout.write(indent(`${symbol} ${check.label}${hint}\n`));
  }
  process.stdout.write("\n");

  return ok ? 0 : 1;
}

function commandAgentInstall(argv: string[]): number {
  const { values } = parseArgs({
    allowPositionals: true,
    args: argv,
    options: {
      cwd: { type: "string" },
      "dry-run": { type: "boolean" },
      global: { type: "boolean" },
      help: { short: "h", type: "boolean" },
    },
  });
  if (values.help) {
    process.stdout.write(`${AGENT_INSTALL_HELP}\n`);
    return 0;
  }
  const dryRun = values["dry-run"] === true;
  const isGlobal = values.global === true;
  const changes = runAgentInstall({
    cwd: isGlobal ? homedir() : (values.cwd ?? process.cwd()),
    dryRun,
    files: nodeFileSystem,
    scope: isGlobal ? "global" : "repo",
  });

  process.stdout.write(heading(dryRun ? "Would write" : "Reflet agent setup"));
  process.stdout.write("\n");
  for (const change of changes) {
    const symbol = change.status === "skipped" ? SYMBOL.warn : SYMBOL.tick;
    const note = change.note ? style.dim(` — ${change.note}`) : "";
    const path = isGlobal ? `~/${change.path}` : change.path;
    process.stdout.write(
      indent(`${symbol} ${path} ${style.dim(change.status)}${note}\n`)
    );
  }
  const liveHint = `Run ${style.cyan("/reflet-live")} in Claude Code or ${style.cyan("$reflet-live")} in Codex while ${style.cyan("npx reflet-cli live")} records you, to get fixes as you talk.`;
  const feedbackHint = `Run ${style.cyan("/reflet")} in Claude Code, ${style.cyan("$reflet")} in Codex, or ask any agent to work the Reflet queue.`;
  process.stdout.write(
    `\n${indent(isGlobal ? liveHint : `${feedbackHint}\n${liveHint}`)}\n\n`
  );
  return 0;
}

export async function run(argv: string[]): Promise<number> {
  const [command, subcommand] = argv;
  if (command !== undefined && ADMIN_RESOURCES.includes(command)) {
    return await runAdmin(argv);
  }
  if (command === "login") {
    return await runLogin(argv.slice(1));
  }
  if (command === "prompt" && subcommand === "agent") {
    process.stdout.write(`${AGENT_PROMPT}\n`);
    return 0;
  }
  if (command === "prompt" && subcommand === "live") {
    process.stdout.write(`${LIVE_AGENT_PROMPT}\n`);
    return 0;
  }
  if (command === "live") {
    return await runLive(argv.slice(1));
  }
  if (command === "agent" && subcommand === "install") {
    return commandAgentInstall(argv.slice(2));
  }

  const { values } = parseArgs({
    allowPositionals: true,
    args: argv,
    options: {
      cwd: { type: "string" },
      "dry-run": { type: "boolean" },
      help: { short: "h", type: "boolean" },
      position: { type: "string" },
      "public-key": { type: "string" },
      "skip-install": { type: "boolean" },
      version: { short: "v", type: "boolean" },
      yes: { short: "y", type: "boolean" },
    },
  });

  if (values.version) {
    process.stdout.write(`${readVersion()}\n`);
    return 0;
  }

  if (values.help || !command) {
    process.stdout.write(`${HELP}\n`);
    return 0;
  }

  switch (command) {
    case "init":
      return await commandInit(values);
    case "doctor":
      return commandDoctor(values.cwd ?? process.cwd());
    case "prompt":
      process.stdout.write(`${SETUP_PROMPT}\n`);
      return 0;
    default:
      process.stderr.write(
        `${SYMBOL.cross} Unknown command: ${command}\n${HELP}\n`
      );
      return 1;
  }
}

/** Points a mistyped flag at the help of the command it was given to. */
function nextStepFor(error: unknown, argv: string[]): string {
  const code = error instanceof Error ? Reflect.get(error, "code") : undefined;
  if (typeof code !== "string" || !code.startsWith("ERR_PARSE_ARGS_")) {
    return "";
  }
  const firstFlag = argv.findIndex((arg) => arg.startsWith("-"));
  const words = argv.slice(0, firstFlag === -1 ? argv.length : firstFlag);
  const command = ["reflet", ...words.slice(0, 2), "--help"].join(" ");
  return `\n  Run \`${command}\` for its options.`;
}

const cliArgs = process.argv.slice(2);
try {
  process.exitCode = await run(cliArgs);
} catch (error) {
  const message = error instanceof Error ? error.message : String(error);
  process.stderr.write(
    `${SYMBOL.cross} ${terminalSafe(message)}${nextStepFor(error, cliArgs)}\n`
  );
  process.exitCode = 1;
}
