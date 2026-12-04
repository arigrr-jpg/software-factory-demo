import * as fs from "node:fs";
import * as path from "node:path";
import * as sandcastle from "@ai-hero/sandcastle";

export const outputDir = (): string => process.env.OUTPUT_DIR ?? "/tmp";

export const required = (name: string): string => {
  const value = process.env[name];
  if (!value) {
    console.error(`Missing required env var: ${name}`);
    process.exit(1);
  }
  return value;
};

export const writeJson = (filename: string, value: unknown): void => {
  fs.mkdirSync(outputDir(), { recursive: true });
  fs.writeFileSync(
    path.join(outputDir(), filename),
    JSON.stringify(value, null, 2)
  );
};

// The one agent every factory workflow runs. The job passes a GitHub token
// scoped to Copilot Requests and read-only repository access.
export const copilotAgent = (): ReturnType<typeof sandcastle.copilot> =>
  sandcastle.copilot("claude-opus-5.5", {
    env: {
      GITHUB_TOKEN: required("GITHUB_TOKEN"),
    },
  });
