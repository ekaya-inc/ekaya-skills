# AGENTS.md: ekaya-skills

Adds only what is specific to this repository to the workspace `AGENTS.md`.

- **Public repository.** Plans, research notes, REQUIRED files and decision logs go in `.plans/`, which git ignores.
  Never create a tracked `plans/` here.
- **Engine owns the kit.** `kit/` is the 0.1.0 seed that Engine serves byte for byte (`_ekaya/kit/0.1.0/`), so its
  files never change. Kit changes go to Engine's kit as a new version; this repository's skills and patterns
  consume it. The kit is Apache-2.0 in every version.
- **Open source.** This repository is Apache-2.0 licensed and open source, and so is kit source mirrored into it.
  Call a kit version from 0.2.0 on open source only once its mirror here is published. Text that Engine or ekaya.ai
  publishes says "Apache-2.0 licensed" instead.
- **Skills defer to Engine.** A skill names a step and the tool for it, and tells the agent to read that tool's own
  description; it never restates a tool's contract or the page policy (truth-discipline rule 6). Skill frontmatter
  holds only `name`, `description` and `license`; tool names are bare, without client prefixes.
- **Two manifests, one plugin.** `plugins/ekaya/.claude-plugin/plugin.json` and `plugins/ekaya/plugin.json` must
  agree on name, version, description and MCP URL; the package test enforces it. The kit has its own version: kit
  addresses in the skills use the `v0.1.0` tag, which carries kit 0.1.0, so a plugin release does not move them.
- **Before pushing:** `node --test "tests/*.test.mjs"` (PostgreSQL as the README says),
  `node scripts/build-kit.mjs --check`, and `claude plugin validate . --strict`.
