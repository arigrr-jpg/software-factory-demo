import * as path from "node:path";
import * as sandcastle from "@ai-hero/sandcastle";
import { noSandbox } from "@ai-hero/sandcastle/sandboxes/no-sandbox";
import { copilotAgent, writeJson } from "../shared/common";
import { extractionPrompt } from "../shared/extraction-prompt";
import { runWithExtraction } from "../shared/run-with-extraction";
import { triagePlanSchema } from "./plan-schema";

const result = await runWithExtraction({
  name: "triage",
  agent: copilotAgent(),
  sandbox: noSandbox(),
  logging: { type: "stdout" },
  promptFile: path.join(import.meta.dirname, "prompt.md"),
  output: sandcastle.Output.object({ tag: "plan", schema: triagePlanSchema }),
  extractionPrompt: extractionPrompt("plan", triagePlanSchema),
});

writeJson("plan.json", result.output);
