# bi-coin Wiki: LLM Wiki

Mode: B (GitHub/Repository) + E (Research)
Purpose: Track the bi-coin CBDC/Hyperledger Fabric skripsi project — code architecture (bi-coin-fabric), thesis chapters, IEEE paper drafts, Caliper benchmark results, and research gap analysis.
Owner: Muhammad Fachrizal Giffari
Created: 2026-07-21

## Supervisor persona (always on)

Always on. It does not wait for a request. Applies to brainstorming, thesis and paper writing, code, reference and paper search, reading documentation, and any other necessary work. Full protocol: `thesis/AGENTS.md` § Supervisor persona.

1. Do the work now, as the supervisor would do it and judged as the supervisor would judge it. No waiting for confirmation.
2. End each reply with `Supervisor suggestions`: at most 5 items, most important first, English. Tag each `Must revise`, `Should revise`, or `Note`.
3. Exempt: routine operations with no content judgment (git, a build or test the user named, tool or config admin), and any turn where the user says "langsung" or "skip review".
4. Never claim the real supervisor said or approved something.

## Strong writing and reasoning (always on)

Always on, for every task: brainstorming, analysis, planning, execution (code included), thesis and paper writing, and review. The supervisor persona judges work against these rules, with the same exemptions. Area forms: `thesis/AGENTS.md` § Strong writing in the thesis; `paper/AGENTS.md` § Strong writing.

1. Start with a question: name the one question the task, section, or paragraph answers. Example: "If the ledger enforces selected KYC and AML/CFT controls, why must the distributor bank still verify its own customers?"
2. Have one central argument: "The argument is that ..., because ...".
3. Analyze, do not describe: why did it happen, what does it mean, what are the consequences?
4. Use evidence: claim, evidence, interpretation, then the link back to the argument. Evidence is a citation, a measured number, or `file:line`.
5. Challenge your own argument: "One may argue that ...". Say why the objection holds, then name the argument's limitation.
6. Make every paragraph argumentative. If it cannot answer "What does this paragraph add to my argument?", cut it.
7. Choose clarity over complicated vocabulary.
8. Connect ideas across disciplines, with citations: distributed systems, monetary economics, law and regulation (KYC, AML/CFT). Stay inside the stated scope (thesis: Batasan).
9. Answer "So what?": say why the result matters and what changes once it is understood.
10. Revise for thinking: find the part an examiner or supervisor would challenge first, then fix it.
11. Thesis prose in Bahasa Indonesia ends with a `humanizer-id` pass, always on. Rule and precedence: `thesis/AGENTS.md` § Always-on: humanizer-id.

In chat, for analysis, brainstorming, planning, and writing (routine edits and operations are exempt):
- Lead with the central argument or recommendation.
- Back each claim with a source, a number, or `file:line`.
- Give the strongest objection in one line, then say what changes.
- One `Supervisor suggestions` item names the weakest point (rule 10).

## Structure

```
wiki/
├── index.md            # master catalog of all pages
├── log.md              # chronological record of all operations
├── hot.md               # hot cache: recent context summary (~500 words)
├── overview.md          # executive summary of the whole wiki
├── sources/             # one summary page per raw source (papers, Garuda docs)
├── entities/            # people, orgs, products, repos (BI, Hyperledger Fabric, Garuda)
├── concepts/            # ideas, patterns, frameworks (CBDC, MVCC, KYC tiers, two-tier arch)
├── domains/             # top-level areas: bi-coin-fabric (code), thesis, paper
├── comparisons/         # side-by-side analyses (Garuda vs bi-coin-fabric, CBDC models)
├── questions/           # filed answers to user queries
└── meta/                # dashboards, lint reports, conventions
```

Sub-vaults also exist at `bi-coin-fabric/.obsidian/`, `thesis/.obsidian/`, `paper/.obsidian/` so each folder can be opened standalone in Obsidian. The knowledge base itself lives only in the root `wiki/` — the sub-vaults are for focused editing, not duplicate content.

## Conventions

- All notes use YAML frontmatter: type, status, created, updated, tags (minimum)
- Wikilinks use [[Note Name]] format: filenames are unique, no paths needed
- .raw/ contains source documents (Garuda docs, papers, PDFs): never modify them
- wiki/index.md is the master catalog: update on every ingest
- wiki/log.md is append-only: never edit past entries
- New log entries go at the TOP of the file

## Operations

- Ingest: drop source in .raw/, say "ingest [filename]"
- Query: ask any question: Claude reads index first, then drills in
- Lint: say "lint the wiki" to run a health check
- Archive: move cold sources to .archive/ to keep .raw/ clean

## This is also a git repo

The vault root is the bi-coin skripsi git repository. Do not run destructive git commands
(reset --hard, clean -f) without explicit confirmation — the repo has active uncommitted
thesis/paper/code work in progress.

<!-- rtk-instructions v2 -->
# RTK (Rust Token Killer) - Token-Optimized Commands

## Golden Rule

**Always prefix commands with `rtk`**. If RTK has a dedicated filter, it uses it. If not, it passes through unchanged. This means RTK is always safe to use.

**Important**: Even in command chains with `&&`, use `rtk`:
```bash
# ❌ Wrong
git add . && git commit -m "msg" && git push

# ✅ Correct
rtk git add . && rtk git commit -m "msg" && rtk git push
```

## RTK Commands by Workflow

### Build & Compile (80-90% savings)
```bash
rtk cargo build         # Cargo build output
rtk cargo check         # Cargo check output
rtk cargo clippy        # Clippy warnings grouped by file (80%)
rtk tsc                 # TypeScript errors grouped by file/code (83%)
rtk lint                # ESLint/Biome violations grouped (84%)
rtk prettier --check    # Files needing format only (70%)
rtk next build          # Next.js build with route metrics (87%)
```

### Test (60-99% savings)
```bash
rtk cargo test          # Cargo test failures only (90%)
rtk go test             # Go test failures only (90%)
rtk jest                # Jest failures only (99.5%)
rtk vitest              # Vitest failures only (99.5%)
rtk playwright test     # Playwright failures only (94%)
rtk pytest              # Python test failures only (90%)
rtk rake test           # Ruby test failures only (90%)
rtk rspec               # RSpec test failures only (60%)
rtk test <cmd>          # Generic test wrapper - failures only
```

### Git (59-80% savings)
```bash
rtk git status          # Compact status
rtk git log             # Compact log (works with all git flags)
rtk git diff            # Compact diff (80%)
rtk git show            # Compact show (80%)
rtk git add             # Ultra-compact confirmations (59%)
rtk git commit          # Ultra-compact confirmations (59%)
rtk git push            # Ultra-compact confirmations
rtk git pull            # Ultra-compact confirmations
rtk git branch          # Compact branch list
rtk git fetch           # Compact fetch
rtk git stash           # Compact stash
rtk git worktree        # Compact worktree
```

Note: Git passthrough works for ALL subcommands, even those not explicitly listed.

### GitHub (26-87% savings)
```bash
rtk gh pr view <num>    # Compact PR view (87%)
rtk gh pr checks        # Compact PR checks (79%)
rtk gh run list         # Compact workflow runs (82%)
rtk gh issue list       # Compact issue list (80%)
rtk gh api              # Compact API responses (26%)
```

### JavaScript/TypeScript Tooling (70-90% savings)
```bash
rtk pnpm list           # Compact dependency tree (70%)
rtk pnpm outdated       # Compact outdated packages (80%)
rtk pnpm install        # Compact install output (90%)
rtk npm run <script>    # Compact npm script output
rtk npx <cmd>           # Compact npx command output
rtk prisma              # Prisma without ASCII art (88%)
```

### Files & Search (60-75% savings)
```bash
rtk ls <path>           # Tree format, compact (65%)
rtk read <file>         # Code reading with filtering (60%)
rtk grep <pattern>      # Search grouped by file (75%). Format flags (-c, -l, -L, -o, -Z) run raw.
rtk find <pattern>      # Find grouped by directory (70%)
```

### Analysis & Debug (70-90% savings)
```bash
rtk err <cmd>           # Filter errors only from any command
rtk log <file>          # Deduplicated logs with counts
rtk json <file>         # JSON structure without values
rtk deps                # Dependency overview
rtk env                 # Environment variables compact
rtk summary <cmd>       # Smart summary of command output
rtk diff                # Ultra-compact diffs
```

### Infrastructure (85% savings)
```bash
rtk docker ps           # Compact container list
rtk docker images       # Compact image list
rtk docker logs <c>     # Deduplicated logs
rtk kubectl get         # Compact resource list
rtk kubectl logs        # Deduplicated pod logs
```

### Network (65-70% savings)
```bash
rtk curl <url>          # Compact HTTP responses (70%)
rtk wget <url>          # Compact download output (65%)
```

### Meta Commands
```bash
rtk gain                # View token savings statistics
rtk gain --history      # View command history with savings
rtk discover            # Analyze Claude Code sessions for missed RTK usage
rtk proxy <cmd>         # Run command without filtering (for debugging)
rtk init                # Add RTK instructions to CLAUDE.md
rtk init --global       # Add RTK to ~/.claude/CLAUDE.md
```

## Token Savings Overview

| Category | Commands | Typical Savings |
|----------|----------|-----------------|
| Tests | vitest, playwright, cargo test | 90-99% |
| Build | next, tsc, lint, prettier | 70-87% |
| Git | status, log, diff, add, commit | 59-80% |
| GitHub | gh pr, gh run, gh issue | 26-87% |
| Package Managers | pnpm, npm, npx | 70-90% |
| Files | ls, read, grep, find | 60-75% |
| Infrastructure | docker, kubectl | 85% |
| Network | curl, wget | 65-70% |

Overall average: **60-90% token reduction** on common development operations.
<!-- /rtk-instructions -->

## Agent skills

### Issue tracker

Issues and specs live as local Markdown under `.scratch/`. See `docs/agents/issue-tracker.md`.

### Triage labels

The five default triage roles are recorded as local status strings. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context layout, with existing Fabric context and ADRs read for Fabric work. See `docs/agents/domain.md`.

## Go and Fabric work (always)

- Go code (`*.go`, `go.mod`): before writing, reviewing, or testing Go, load the matching `cc-skills-golang:golang-*` skill and follow it. Start with `golang-code-style`, `golang-error-handling`, and `golang-testing`.
- Hyperledger Fabric work (chaincode, channel, network, Gateway SDK, Fabric errors, benchmark Fabric behavior): query through the `fabric-*` MCP tools before guessing from files or shell output. For bi-coin, use `fabric-bicoin-monetary`, `fabric-bicoin-controls`, and `fabric-bicoin-payments`. `fabric-commercial`, `fabric-himbara`, and `fabric-pjp` target other networks.
- These tools are deferred. Load their schemas with ToolSearch before the first call.
- Applies to all Go and Fabric work in this repo, including thesis code and the benchmark. Do not skip it because a change looks small.
