import { generateKeyPairSync } from "node:crypto";
import { vi } from "vitest";

/** A GitHub App that can sign. Undo it with `vi.unstubAllEnvs()`. */
export const stubGithubApp = (): void => {
  const { privateKey } = generateKeyPairSync("rsa", {
    modulusLength: 2048,
    privateKeyEncoding: { format: "pem", type: "pkcs8" },
    publicKeyEncoding: { format: "pem", type: "spki" },
  });
  vi.stubEnv("GITHUB_APP_ID", "1");
  vi.stubEnv("GITHUB_APP_PRIVATE_KEY", privateKey);
};
