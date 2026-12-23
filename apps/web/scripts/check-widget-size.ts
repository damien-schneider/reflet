import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { gzipSync } from "node:zlib";

/**
 * The scripts customers put on their own pages, with the most each may weigh
 * in bytes, gzipped. A change that needs more raises the number here, where a
 * reviewer sees it. Lower it when a script gets lighter, but leave a hundred
 * bytes: the addresses of the backend are in the script, and differ per deploy.
 */
const LIMITS = {
  "reflet-changelog.v1.js": 12_700,
  "reflet-feedback.v1.js": 23_100,
  "reflet-surveys.v1.js": 13_100,
  "reflet-widget.v1.js": 13_750,
};

const FOLDER = resolve(import.meta.dirname, "../public/widget");

const problemWith = (file: string, limit: number): string | null => {
  const path = resolve(FOLDER, file);
  if (!existsSync(path)) {
    return `${file} is missing. Build its package first.`;
  }
  const size = gzipSync(readFileSync(path), { level: 9 }).byteLength;
  process.stdout.write(`${file}: ${size} of ${limit} bytes gzipped\n`);
  return size > limit
    ? `${file} is ${size - limit} bytes over its limit of ${limit}.`
    : null;
};

const problems = Object.entries(LIMITS)
  .map(([file, limit]) => problemWith(file, limit))
  .filter((problem) => problem !== null);

if (problems.length > 0) {
  process.stderr.write(`${problems.join("\n")}\n`);
  process.exitCode = 1;
}
