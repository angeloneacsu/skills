# skills

Agent skills by [@angeloneacsu](https://github.com/angeloneacsu). One repo, all skills,
multiple install paths.

## Install

**npx (any agent supporting skills):**
```bash
npx skills add angeloneacsu/skills
```

**Claude Code (plugin marketplace):**
```
/plugin marketplace add angeloneacsu/skills
/plugin install angelo-skills@angeloneacsu
```

**Manual:**
```bash
git clone https://github.com/angeloneacsu/skills
cp -r skills/skills/<name> ~/.claude/skills/        # user-level
# or <repo>/.claude/skills/<name>                   # per project
```

## Skills

| Skill | What |
|---|---|
| [epic-autopilot](skills/epic-autopilot/SKILL.md) | Drive a multi-issue epic to completion, one clean issue per iteration, multi-agent-safe, surviving context limits via the epic's STATE block + a `follow-up` pointer note. Composes `mattpocock-skills` (tdd, code-review, diagnosing-bugs, resolving-merge-conflicts, to-tickets) inside each iteration. |
| [epic-autopilot-subagents](skills/epic-autopilot-subagents/SKILL.md) | Same loop as orchestrator only: builder sub-agent (model per issue: Opus default / Sonnet / auto) + reviewer sub-agent on Fable running `mattpocock-skills:code-review`. You keep forks, landing, tracker state. |
| [follow-up](skills/follow-up/SKILL.md) | Pointer-only follow-up note (≤ 15 lines): next issue id, show commands, scope, skills. State stays on the tracker; the note just sends the next agent there. Saved in `<repo-root>/.followups/` (git-excluded locally). |
| [project-handoff](skills/project-handoff/SKILL.md) | Full handoff document saved inside the project, in `<project-root>/.handoffs/HANDOFF-<date>.md` (root = `.beads/` → `CLAUDE.md`/`AGENTS.md` → git top-level; git-excluded locally, never overwritten). Nothing a later session needs goes under `/tmp`: the same resolver hands back `.scratch/` for working files, drafts are written to files rather than left in prose, and a handoff is deleted before the last issue it covers is closed. |
| [grill-yourself](skills/grill-yourself/SKILL.md) | Self-interrogation resolving technical forks using YOUR principles doc as adjudicator. Principles are user-defined per repo (`docs/PRINCIPLES.md` or path declared in CLAUDE.md) — never bundled. `adversarial-debate` optional (inline steelman fallback). |
| [harvest-learnings](skills/harvest-learnings/SKILL.md) | Harvest of durable lessons into auto-memory, an existing skill's reference files, or the project tracker (`bd remember`). In a project that uses beads a full harvest first runs `session-to-beads`. Three modes: **self-harvest** (the agent captures a single lesson on its own the moment it is corrected, errs, or learns something non-obvious), **full harvest** at the end of a session, and **audit** (verify and prune what is already stored; deletions wait for approval). Filters hard (durable, non-obvious, behaviour-changing, not already stored), routes by scope, and reports what was deliberately NOT saved. With the plugin install, a `SessionStart` hook (`hooks/hooks.json`, matcher `compact`) reminds the agent after a context compaction to harvest what the summary still carries. |
| [session-to-beads](skills/session-to-beads/SKILL.md) | Project state of the session into the beads tracker: what was read and done (chats, meetings, tickets, wiki pages, logs, pastes) becomes bead comments, new beads for what the user owns, and `bd remember` entries for decisions and open questions. Only `bd` is written. `harvest-learnings` runs it first (Phase 0) in a project that uses beads, so one command saves both the state and the lessons. |
| [gcp-iam-analyzer](skills/gcp-iam-analyzer/SKILL.md) | gcloud / gsutil / bq commands → exact IAM permissions, predefined vs custom roles, and a ready Terraform snippet (google provider, or the repo's own IAM tfvars shape). |
| [k8s-scoring-fix](skills/k8s-scoring-fix/SKILL.md) | Kubernetes resource-efficiency fixes on helm / kustomize stacks: CPU/memory right-sizing from real usage, probes (Spring Boot, OIDC-protected frontends, Cloud SQL proxy), non-root hardening, validated with `kubectl diff`, plus technical / executive / plain-English reports. |
| [java-wildfly-performance](skills/java-wildfly-performance/SKILL.md) | JVM (JDK 17/21/25) + WildFly (Undertow, io, IronJacamar) tuning for heavy-load Jakarta EE apps. Scripts: unified-GC-log analyzer, thread-dump analyzer, `standalone.xml` validator, JDK-aware JVM flag recommender. |
| [project-city-3d](skills/project-city-3d/SKILL.md) | A project as a 3D city: one local HTML page where districts follow what each part is for, every resource is a clickable building with its accounts, keys and secrets at its foot, flows and past incidents are animated paths, environments are layers you can compare, and planned work shows as wireframes. The agent inventories the project into one data file and stops for a check; a bundled engine (three.js, no CDN) validates the data, places everything and builds the page. |

### epic-autopilot extras
- `skills/epic-autopilot/templates/HANDOFF-TEMPLATE.md` — copy per epic as the rolling handoff
- `skills/epic-autopilot/docs/CLAUDE-md-block.md` — project-parameter block + concurrency-safe
  merge recipe; paste into each target repo's CLAUDE.md and fill the `<slots>`

Soft dependency: the [mattpocock-skills](https://github.com/mattpocock/skills) Claude Code plugin
(`/plugin install mattpocock-skills`) — the loops call its `tdd`, `code-review`, `diagnosing-bugs`,
`resolving-merge-conflicts`, `to-tickets`; without it those steps degrade to the repo's own
conventions. Place in Matt's flow: `grill-with-docs → to-spec → to-tickets → epic-autopilot(-subagents)`.

**Personalize by wrapping, not forking:** keep these generic; put repo values in the CLAUDE.md
`## Epic-autopilot parameters` block and your house conventions in a thin wrapper skill that invokes
`epic-autopilot` / `epic-autopilot-subagents` with them (e.g. a `<org>-epic-autopilot` that fixes the
tracker, the reviewer model and the forward-command wording).

Requires per target repo: a principles doc (fork adjudication authority) referenced from
CLAUDE.md. Note: agent-local memory does not travel between machines — durable facts go
in the handoff or the issue tracker.

## Layout
```
skills/<name>/SKILL.md       # one dir per skill (npx-skills + Claude Code compatible)
.claude-plugin/              # plugin + marketplace manifests for /plugin install
```

## License
MIT
