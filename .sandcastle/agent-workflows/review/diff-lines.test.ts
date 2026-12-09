import { describe, expect, it } from "vitest";
import { diffLines } from "./diff-lines";

const diff = [
  "diff --git a/src/a.ts b/src/a.ts",
  "index 1111111..2222222 100644",
  "--- a/src/a.ts",
  "+++ b/src/a.ts",
  "@@ -10,3 +10,4 @@ export const a = 1;",
  " context",
  "-removed",
  "+added",
  "+added too",
  " context",
  "@@ -40 +41 @@",
  "+late change",
  "diff --git a/old.ts b/old.ts",
  "deleted file mode 100644",
  "--- a/old.ts",
  "+++ /dev/null",
  "@@ -1 +0,0 @@",
  "-gone",
].join("\n");

describe("diffLines", () => {
  it("returns the new-side lines inside each hunk, the only lines GitHub takes an inline review comment on", () => {
    expect(diffLines(diff).get("src/a.ts")).toEqual(new Set([10, 11, 12, 13, 41]));
  });

  it("skips deleted files, which have no new side to comment on", () => {
    expect([...diffLines(diff).keys()]).toEqual(["src/a.ts"]);
  });
});
