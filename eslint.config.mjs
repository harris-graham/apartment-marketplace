import boundaries from "eslint-plugin-boundaries";
import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

/**
 * Architecture rules (see README "Architecture"):
 * - a module's repository is private to its own service;
 * - modules talk to each other through services (or schemas, for FK joins);
 * - actions are thin: they only reach their own service and schema;
 * - pages (src/app) never touch a repository.
 */
const sameModule = { captured: { module: "{{ from.element.captured.module }}" } };
const own = (categories) => ({ element: { type: "module", ...sameModule }, file: { categories } });

const boundariesConfig = {
  files: ["src/**/*.{ts,tsx}"],
  plugins: { boundaries },
  settings: {
    "boundaries/ignore": ["**/*.test.ts"],
    "boundaries/elements": [
      { type: "module", pattern: "src/modules/*", capture: ["module"] },
      { type: "shared", pattern: "src/shared" },
      { type: "app", pattern: "src/app" },
    ],
    "boundaries/files": [
      { pattern: "src/modules/*/schema.ts", category: "schema" },
      { pattern: "src/modules/*/repository.ts", category: "repository" },
      { pattern: "src/modules/*/service.ts", category: "service" },
      { pattern: "src/modules/*/actions.ts", category: "actions" },
      { pattern: "src/modules/*/components/*.tsx", category: "components" },
    ],
  },
  rules: {
    "boundaries/dependencies": [
      "error",
      {
        default: "disallow",
        policies: [
          // Everyone may use shared code and any module's schema (types, FK tables).
          {
            from: { element: { types: ["shared", "app", "module"] } },
            allow: [
              { to: { element: { type: "shared" } } },
              { to: { element: { type: "module" }, file: { categories: "schema" } } },
            ],
          },
          // Within a module: service -> repository, actions -> service, components -> actions/components.
          {
            from: { element: { type: "module" }, file: { categories: "service" } },
            allow: [
              { to: own("repository") },
              { to: { element: { type: "module" }, file: { categories: "service" } } },
            ],
          },
          {
            from: { element: { type: "module" }, file: { categories: "actions" } },
            allow: { to: own("service") },
          },
          {
            from: { element: { type: "module" }, file: { categories: "components" } },
            allow: { to: own(["actions", "components"]) },
          },
          // Pages compose services, actions and components. Never repositories.
          {
            from: { element: { type: "app" } },
            allow: [
              { to: { element: { type: "app" } } },
              {
                to: {
                  element: { type: "module" },
                  file: { categories: ["service", "actions", "components"] },
                },
              },
            ],
          },
        ],
      },
    ],
  },
};
const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  boundariesConfig,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    "legacy/**",
    "coverage/**",
    "playwright-report/**",
    "test-results/**",
  ]),
]);

export default eslintConfig;
