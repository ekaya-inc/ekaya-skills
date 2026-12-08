# AGENTS.md: ekaya-skills

Adds only what is specific to this repository to the workspace `AGENTS.md`.

- **Public repository.** Plans, research notes, REQUIRED files and decision logs go in `.plans/`, which git ignores.
  Never create a tracked `plans/` here.
- **Engine owns the kit.** `kit/` is the 0.1.0 seed that Engine serves byte for byte (`_ekaya/kit/0.1.0/`), so its
  files never change. Kit changes go to Engine's kit as a new version; this repository's skills and patterns
  consume it. The kit is Apache-2.0 in every version; call it "Apache-2.0 licensed", never "open source".
- **Skills defer to Engine.** A skill names a step and the tool for it, and tells the agent to read that tool's own
  description; it never restates a tool's contract or the page policy (truth-discipline rule 6). Skill frontmatter
  holds only `name`, `description` and `license`; tool names are bare, without client prefixes.
- **Two manifests, one plugin.** `plugins/ekaya/.claude-plugin/plugin.json` and `plugins/ekaya/plugin.json` must
  agree on name, version, description and MCP URL; the package test enforces it. Kit addresses in the skills use the
  `v<version>` tag, so a version bump needs that tag before the skills work.
- **Before pushing:** `node --test "tests/*.test.mjs"` (PostgreSQL as the README says),
  `node scripts/build-kit.mjs --check`, and `claude plugin validate . --strict`.
