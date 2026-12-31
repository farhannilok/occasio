import type { UserConfig } from "@commitlint/types";

const commitlintConfig: UserConfig = {
  extends: ["@commitlint/config-conventional"],
  rules: {
    "type-enum": [
      2,
      "always",
      ["feat", "fix", "docs", "refactor", "test", "perf", "build", "ci", "chore", "revert"],
    ],
    // A scope is optional, but when present it must name a real part of the project.
    "scope-enum": [
      2,
      "always",
      [
        "api",
        "portal",
        "master-admin",
        "marketing",
        "contracts",
        "i18n",
        "ui",
        "web",
        "config",
        "infra",
        "deps",
        "release",
      ],
    ],
  },
};

export default commitlintConfig;
