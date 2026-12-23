import { CommandRow } from "@/components/developer/command-row";
import { CodeChoice } from "@/components/docs/code/code-choice";

const PACKAGE_MANAGERS = [
  { command: "npm install", value: "npm" },
  { command: "pnpm add", value: "pnpm" },
  { command: "yarn add", value: "yarn" },
  { command: "bun add", value: "bun" },
] as const;

/** Adds a package with the manager the reader uses. */
export function InstallCommand({ packages }: { packages: string }) {
  return (
    <CodeChoice
      legend="Which package manager do you use?"
      options={PACKAGE_MANAGERS.map(({ command, value }) => ({
        content: (
          <CommandRow
            command={`${command} ${packages}`}
            copyLabel={`Copy the ${value} command`}
          />
        ),
        label: value,
        value,
      }))}
      topic="packages"
    />
  );
}
