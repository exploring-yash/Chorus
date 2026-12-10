module.exports = {
  extends: ["@commitlint/config-conventional"],
  rules: {
    "header-max-length": [2, "always", 100],
    "subject-case": [0],
    "type-enum": [
      2,
      "always",
      ["feat", "fix", "docs", "spec", "refactor", "perf", "test", "build", "ci", "chore", "security", "skills", "revert"]
    ],
    "scope-enum": [
      2,
      "always",
      ["identity", "social-graph", "pds", "relay", "appview", "video", "delivery", "response", "amplify", "moderation", "client", "infra", "protocol", "docs", "tools", "skills", "agents", "repo", "plan", "deps", "deps-dev"]
    ]
  }
};
