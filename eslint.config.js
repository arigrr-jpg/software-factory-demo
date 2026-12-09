import js from "@eslint/js";
import tseslint from "typescript-eslint";
import eslintPluginAstro from "eslint-plugin-astro";
import globals from "globals";

// Directives that tools read stay allowed; any other comment fails the lint.
// CODING_STANDARDS.md says where the information in a comment belongs instead.
const DIRECTIVE = /^\s*(eslint-disable|eslint-enable|@ts-expect-error)\b/;

function isDirective(comment) {
  if (comment.type === "Shebang") return true;
  if (comment.type === "Line" && comment.value.startsWith("/")) return true;
  return DIRECTIVE.test(comment.value);
}

const noCommentsRule = {
  meta: {
    type: "suggestion",
    docs: {
      description:
        "Disallow comments other than tool directives; see CODING_STANDARDS.md for where their information goes",
    },
    messages: {
      noComment:
        "Remove this comment: delete it or move its information where CODING_STANDARDS.md says (\"Where a comment's information goes\").",
    },
    schema: [],
  },
  create(context) {
    const report = (node) =>
      context.report({ loc: node.loc, messageId: "noComment" });
    return {
      Program() {
        for (const comment of context.sourceCode.getAllComments()) {
          if (!isDirective(comment)) report(comment);
        }
      },
      AstroHTMLComment: report,
    };
  },
};

export default [
  // Global ignores
  {
    ignores: ["dist/", "node_modules/", ".astro/", "db/migrations/"],
  },

  // Base JavaScript/TypeScript recommended rules
  js.configs.recommended,
  ...tseslint.configs.recommended,

  // Global settings for all files
  {
    languageOptions: {
      globals: {
        ...globals.browser,
        ...globals.node,
      },
    },
    rules: {
      // Allow unused variables prefixed with _ (common convention for intentional skips)
      "@typescript-eslint/no-unused-vars": [
        "error",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_" },
      ],
    },
  },

  // Astro files
  ...eslintPluginAstro.configs.recommended,

  // TypeScript-specific overrides
  {
    files: ["**/*.ts"],
    languageOptions: {
      parser: tseslint.parser,
    },
  },

  // No comments in source code (workflows under .github/workflows are YAML, out of scope)
  {
    files: ["**/*.ts", "**/*.astro", "**/*.mjs"],
    plugins: { local: { rules: { "no-comments": noCommentsRule } } },
    rules: { "local/no-comments": "error" },
  },
];
