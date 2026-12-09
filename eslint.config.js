import js from "@eslint/js";
import tseslint from "typescript-eslint";
import eslintPluginAstro from "eslint-plugin-astro";
import globals from "globals";

const ALLOWED_COMMENT =
  /^\s*(eslint-disable|eslint-enable|@ts-expect-error|\/\s*<reference\b)/;

const noComments = {
  meta: {
    type: "suggestion",
    docs: {
      description:
        "Disallow comments; relocate their information per CODING_STANDARDS.md",
    },
    schema: [],
    messages: {
      comment:
        "Comment not allowed: delete it or move its information (see CODING_STANDARDS.md § Comments).",
    },
  },
  create(context) {
    const report = (node) => context.report({ node, messageId: "comment" });
    return {
      Program() {
        for (const comment of context.sourceCode.getAllComments()) {
          if (comment.type === "Shebang") continue;
          if (ALLOWED_COMMENT.test(comment.value)) continue;
          report(comment);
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

  {
    files: [
      "{src,db,api,.sandcastle}/**/*.ts",
      "{src,db,api,.sandcastle}/**/*.astro",
      "{src,db,api,.sandcastle}/**/*.mjs",
    ],
    plugins: { local: { rules: { "no-comments": noComments } } },
    rules: {
      "local/no-comments": "error",
    },
  },
];
