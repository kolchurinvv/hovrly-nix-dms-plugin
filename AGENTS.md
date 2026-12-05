# AGENTS.md

<!-- ord-ai-n:core:begin -->
## Agent working contract

<!-- Generated from ai/CORE.md by ai/sync.sh — do not edit this block in place;
     the next sync overwrites it. Repo-specific values belong in Bindings. -->

How AI agents work in this repository, whatever the tool or model. This block is
the non-negotiable core; the depth lives in the `ai/` modules — read the relevant
one before doing the work it governs. `<angle-bracket>` placeholders are bound
once, in this file's **Bindings** section. Where the Bindings or this
repository's decision records say otherwise, they win over the kit's defaults.

### The modules

| When you are… | Read |
|---|---|
| Operating at all (start here) | `ai/00-execution-policy.md` |
| Committing, branching, opening a PR, tagging | `ai/01-commit-and-pr-hygiene.md` |
| After any push / watching CI | `ai/02-ci-discipline.md` |
| Writing code that touches the network, storage, or native/external APIs, or that handles errors at all | `ai/03-defensive-coding.md` |
| Recording or recalling cross-session knowledge | `ai/04-memory-framework.md` |
| Authoring or editing a sub-agent definition | `ai/05-agent-authoring.md` |
| Deciding *where* a piece of knowledge belongs | `ai/06-knowledge-placement.md` |
| Deciding which specialist to delegate to | `ai/07-agent-roster.md` (+ `ai/agents/*.md`) |
| Reviewing agent-authored work before it lands | `ai/08-adversarial-review.md` (+ `ai/agents/adversary.md`) |
| Running several agents on one codebase at once | `ai/09-parallel-streams.md` |
| Writing tests, especially for anything that persists data | `ai/10-test-discipline.md` |
| Setting or changing a coverage floor, threshold, exemption or grandfather list | `ai/11-quality-ratchets.md` |
| Configuring the type checker, linter, formatter or a guard script; writing an architecture rule | `ai/12-static-strictness.md` |

### Non-negotiable core

These are the rules that change turn-to-turn behavior. The modules expand each.

1. **Incremental, focused commits.** A sequence of small commits that each leave
   the tree buildable — never one large end-of-session dump.
2. **Start from a known-good state.** Run the gate (`<gate-command>`, see
   `ai/01`) before changing anything. If it's red at session start, surface that
   to the user *before* touching code — never fix-forward silently. If your
   environment cannot run it, say so up front and in your report — never present
   unverified work as verified.
3. **Generated baselines are append-only.** Golden snapshots, fixtures,
   recorded outputs, lockfiles-of-record: never `rm`, never overwrite, never
   fold into a "cleanup" pass. Regenerate only on explicit user approval,
   recorded in the commit message.
4. **Quality gates ratchet upward only.** Coverage floors, lint thresholds, and
   checks may be raised, never relaxed — except with explicit user approval in
   the commit message. See `ai/11`.
5. **Keep the human-facing status doc aligned in the same change.** When work
   changes project shape (a milestone advances, a component flips status),
   update the status doc (README / roadmap) in the *same* commit series.
6. **Watch every push to a green conclusion.** "It probably didn't break
   anything" is how red reaches the main branch. See `ai/02`.
7. **Fail soft on the world, loud on yourself.** Networks time out, payloads are
   malformed, storage is unwritable: degrade gracefully. But a broken invariant,
   a contract your own code violates, or a check that cannot run fails loudly and
   at once — never a silent default, a swallowed error, or a vacuous pass. See
   `ai/03`.
8. **Autonomous mode is conditional on rules 1–7.** Where a repository grants
   broad tool permissions, they hold only while the rules above are honored. The
   instant one cannot be, drop out and confirm with the user. See `ai/00`.
9. **Durable agent state lives in version control.** Agent definitions and
   on-disk memory are tracked files, not per-checkout scratch — anything that
   cleans or re-syncs a checkout will otherwise silently delete them. See
   `ai/05`.
10. **Agent-authored work gets one adversarial pass before it lands,** and every
    finding gets an answer: fixed, rebutted with evidence, or held for the user's
    ruling. Another round is the user's call: reviewing until the reviewer finds
    nothing doesn't converge. The pass's first question is "is this the change
    that was asked for?", the failure no gate can see, because gates check a
    change against itself. A green pipeline is a claim to verify, not evidence.
    See `ai/08`.

> **Numbering is a contract.** Items 1–8 mirror `ai/00-execution-policy.md`'s
> rule numbers exactly, so "rule 4" means the same thing in every repo and every
> module that cites it. Items 9–10 are core rules whose depth lives elsewhere.
> If you change one list, change the other in the same commit.

**Done means done.** A change is finished only when `ai/00` § Definition of
done holds. Name whatever you couldn't verify in your report.

### Autonomy level

The default posture is **propose-then-act for anything outward-facing or hard to
reverse** (pushing, opening PRs, deleting, anything that leaves the machine).

A repository MAY grant a broader **autonomous ("yolo") mode** — agents operate
with wide tool permissions and commit/push without per-step confirmation —
**conditional on the execution policy (rules 1–7) being honored**. The instant
those rules cannot be followed, drop out of autonomous mode and confirm with the
user. Grant and scope this in the provider config (`ai/providers.md`), and record
what is granted in Bindings.

### Sources of truth

Stack and architectural decisions come from exactly two places: **the user**, or
the repository's **decision records** (e.g. `docs/decisions/*`, ADRs — Bindings
names this repository's). Nothing else — do not infer choices from sibling repos,
prior conventions, or training priors. If the decision records are silent, ask
the user. This block governs *how* you work; the decision records govern *what*
you build.

Working rules change the same way. When a failure suggests a new rule, propose
it to the user and say where it would live: the Bindings, a decision record,
memory, or a lesson for the kit. A "from now on" in a reply binds nothing, and
no later session will see it. A rule changes when the user rules on it, never on
an agent's say-so.

### `ai/` is the kit's

The installer writes `ai/`, and every update replaces it. Never add, edit,
rename or delete a file there, and never edit `ai/.kit-manifest` to make the
check pass: an update may overwrite or delete whatever the kit didn't ship. This
repository's own docs (runbooks, specs, test plans, checklists) go where
`<project-docs>` says, named the way this repository names things rather than
after the kit's numbered modules. See `ai/06`.
<!-- ord-ai-n:core:end -->

## Bindings

| Binding | Here |
|---|---|
| `<gate-command>` | `just check`, which runs `nix flake check -L`: nixfmt formatting of the Nix files, `ai/sync.sh --check .`, the app's Nix package build, and the tests with their coverage floors (`pnpm test`, the `tests` check; `just test` runs them from source). It needs Nix with flakes, runs in the Nix sandbox, and checks only the current system. `nix flake check --all-systems --no-build` evaluates the other two systems in `flake.nix`, aarch64-linux and aarch64-darwin, but neither has ever been built. The app is meant to work on macOS too (the user, 2026-12-04). Intel Macs (x86_64-darwin) aren't listed: nixpkgs at the pin no longer supports them. A flake sees only git-tracked files, so `git add` new files first.<br><br>Gap: only `app/clock-time.js` and `app/clock-store.js` have tests; the rest of `app/` has none, nothing lints or type-checks the JavaScript, and nothing starts the app. Where Nix isn't available, say so and report the work as unverified. |
| `<base>` branch | `master` on `origin`. It changes only through merged pull requests. GitHub enforces it through master's ruleset, `.github/rulesets/master.json` (applied with `just ruleset`): no direct or force pushes, no deletion, and nobody bypasses it, admins included (the user's ruling, 2026-12-05). The file and the live ruleset can drift apart unnoticed: nothing compares them.<br><br>`origin` is `kolchurinvv/hovrly-nix-dms-plugin`, a public GitHub fork of `tarutin/hovrly`. Issues are on (enabled 2026-12-04 at the user's request, for #2), and they are this repository's tracker. `package.json`'s `repository`, `homepage` and `bugs` fields still point upstream. Pass `--repo kolchurinvv/hovrly-nix-dms-plugin` to every `gh` command. |
| Branches and commits | A bare repository with sibling worktrees. Changes reach `master` only through pull requests, the user's decision on 2026-12-04; the two commits before the kit predate it.<br><br>**Layout.** The repository folder holds `.bare/`, `agent-memory/` (see Memory root) and one folder per branch: `master/`, plus one named after each other branch. Never commit straight to `master`, and never switch branches inside a folder (`ai/01`).<br><br>**Starting work.** From the repository folder: `git -C .bare fetch origin`, then `git -C .bare worktree add --no-track -b <branch> ../<branch> origin/master`, or start from another branch when the work builds on it.<br><br>**Names and messages.** A branch is named `<type>-<slug>`: the Conventional Commits type of its main change, then a short kebab-case slug, as in `build-update-deps`. Its folder takes the same name, so the layout stays flat. The user's ruling, 2026-12-05. Commits follow the user's own rules: Conventional Commits (`type(scope): subject`), a body that says what changed and why, one concern per commit.<br><br>**Reaching `master`.** `gh pr create --repo kolchurinvv/hovrly-nix-dms-plugin --base master --head <branch>`. Pull requests always squash-merge, and their remote branches are always kept: the user's ruling on 2026-12-04. `master` gets one commit per pull request, so any change is one revert away, and the kept branch holds its step-by-step history. Merge only once `gate` has succeeded on the pull request's current head, with the pull request up to date with `master`, and pin that head: `gh pr merge <n> --repo kolchurinvv/hovrly-nix-dms-plugin --squash --match-head-commit <head-sha>` (`ai/02` § The merge gate). Never merge with `--delete-branch`, and never delete a remote branch. Inside a pull request, each commit is still one concern with a body that says why. GitHub's "automatically delete head branches" is off. Master's ruleset allows only squash merges, and only once `gate` has passed on a branch that is up to date with `master`. |
| Decision records | `docs/decisions/D<n>-<slug>.md`, from `ai/templates/decision-record.md`. So far: D1, the Nix development environment and the app's move to nixpkgs' current Electron; D2, which amends it: `package.json` declares npm's latest Electron while Nix runs nixpkgs' binary, on the same major; D3, which amends D1 too: pnpm replaces npm. Anything they don't settle, including where the project goes after the port, comes from the user. |
| `<project-docs>` (`ai/06`) | `docs/`: decision records in `docs/decisions/`, runbooks in `docs/runbooks/` once there is one, other specs directly under `docs/`. Never under `ai/`. |
| Status docs (rule 5) | `README.md`'s Development section: the environment, the commands and the app's status. Keep it current in the same pull request as any change to them. Gap: the rest of the README is still upstream Hovrly's (Homebrew install, upstream contacts), and nothing says what the project is for beyond the port. |
| Generated baselines (rule 3) | Change each only when the user asks, in a commit of its own:<br>- `.tack/pins.lock.json`, written only by `tack update` (`just update`);<br>- `.tack/default.nix`, tack's generated resolver, refreshed only by `tack init --resolver`, never edited by hand;<br>- `pnpm-lock.yaml`, relocked by pnpm (D3), in the same commit as the matching `pnpmDeps` hash in `nix/package.nix`.<br><br>There is no `flake.lock`: the flake's inputs are tack pins. No snapshots, fixtures or migrations. |
| `<read-back>` (`ai/10`) | The app persists its clocks and options through `electron-settings`, in `settings.json` under Electron's userData directory, all of it in `app/clock-store.js`. `test/support/electron-store.js` runs the store in a real, headless Electron (`test/support/store-op.js`, found through `ELECTRON`, which the dev shell and the Nix check set). `newStore` gives each test a fresh userData directory, optionally seeded, and `readStore` reads `settings.json` back from disk. Nothing fakes Electron or the store, and `test/quarantine.test.js` fails on a test that uses a mocking API, reaches into Node's module loader, loads Electron outside `store-op.js`, or loads `electron-settings`. It matches source text, so review covers fakes it can't see. The app only reads from MySQL (`app/db.js`). |
| `<floors>` (`ai/11`) | `test/floors.json`, enforced by the `test/support/floors.mjs` reporter in `pnpm test`, so by `nix flake check`. As of 2026-12-05: all files 99% lines, 96% branches, 99% functions; `app/clock-time.js` 99/95/99; `app/clock-store.js` 99/99/99; at least 37 tests that ran. The reporter also fails on a skipped or todo test, a `node:coverage` comment under `app/`, an unknown key in `floors.json`, a missing coverage report, or a floored file missing from it. Gap: only those two modules are measured; the rest of `app/` has no tests yet. |
| `<exemptions>` (`ai/11`) | The formatter skips `.tack/default.nix`, which tack generates (`formatterFor` in `flake.nix`); the user approved it on 2026-12-04. No other gate takes exemptions. Gap: there is no behavior manifest (`ai/10` rule 4) yet; the user left it for later work on 2026-12-05. |
| `<static-checks>` (`ai/12`) | Nix formatting only: the `format` check runs `treefmt --ci` (nixfmt) and fails on any file it would change; `nix fmt` fixes them. Gap: no type checker (the code is plain JavaScript), no linter or format check for the JavaScript, and no guard scripts. |
| Quality gates (rule 4) | The checks in `flake.nix`'s `checks`: `format`, `agent-kit`, `package` and `tests`, with the coverage floors and minimum test count in `test/floors.json`. Each may only get stricter, and every check added later joins them. `test/gate-wiring.test.js` pins this wiring. |
| CI (rule 6) | `.github/workflows/gate.yml`: one job, `gate`, runs `nix flake check -L` (the whole gate) on every pull request into `master`, checking GitHub's merge of the pull request into `master`. `gate` is the umbrella check. Nothing runs on push to `master` or on other branches: the user decided on 2026-12-05 that the squash commit is the tree the pull request checked. That holds only while the pull request is up to date with `master` when it merges, and master's ruleset enforces it: `gate` is a required check in strict mode, so GitHub refuses the merge until the branch contains `master` and `gate` has passed on it. When `master` moves, update the branch and let `gate` run again. Watch a push with `gh pr checks <n> --repo kolchurinvv/hovrly-nix-dms-plugin --watch`, then confirm the run's head SHA is the pull request's head (`ai/02`). Gap: pushes to a branch with no pull request run nothing. |
| Adversarial review (core 10) | One pass by a fresh agent that follows `ai/agents/adversary.md`, given the request and the diff rather than the author's summary, and told what the gate covers and what it doesn't (see `<gate-command>`) and that CI is the `gate` job on the pull request (see CI). The reviewer runs the gate itself rather than trusting the author's run, and never starts the app (see Autonomy). Every finding gets an answer: fixed, rebutted with evidence, or held for the user. Another round happens only when the user asks. No repository-specific review tool. |
| Agent definitions | `ai/agents/*.md`, from the kit, used in any tool by telling an agent to follow the file. The repository has no agents or skills of its own and no tool-specific copies; if a tool needs one, it is a thin loader (`ai/providers.md` § Loading the kit's agents). |
| Memory root | `agent-memory/` in the repository folder, beside `.bare/` (from a worktree: `../agent-memory/`), laid out as `ai/04` describes, with `MEMORY.md` as its index. Every worktree shares it. It sits outside the repository and isn't tracked: the user's decision on 2026-12-04, which overrides core rule 9 for memory. Other tools read and write it directly. Claude Code reaches it through a symlink: its own memory folder for this repository, `~/.claude/projects/<slug>/memory`, where `<slug>` is the path of `.bare/` with every character other than a letter or digit replaced by `-`, links to `agent-memory/`. Both are machine-local, so a new clone recreates them. |
| Autonomy | Autonomous mode (`ai/00` rule 8), the user's ruling on 2026-12-04. It is granted in `.claude/settings.json`, which follows the kit's yolo-but-guarded template (`ai/templates/claude.settings.json`). For this repository it overrides the user's global "commit or push only when asked".<br><br>**Without asking:** edit files in their own branch's folder, commit at each coherent stopping point, push their own branches, and open pull requests on this fork.<br><br>**Condition:** it holds only while rules 1–7 hold. The moment one can't, stop and ask.<br><br>**Never covered:**<br>- merging a pull request (`gh pr merge` asks);<br>- pushing to `master` (asks);<br>- force-pushing (denied);<br>- deleting a remote branch, or merging with `--delete-branch` (denied: branches are always kept);<br>- editing `.tack/pins.lock.json`, `.tack/default.nix` or `pnpm-lock.yaml` (denied, rule 3);<br>- writes outside this repository, other than the memory root;<br>- anything on the upstream `tarutin/hovrly`: pull requests, issues, comments;<br>- changing master's ruleset or the repository's settings: `just ruleset`, any rulesets or branch-protection API call, `gh repo edit`, and edits under `.github/rulesets/` (those ask);<br>- starting the app, by any route: `just start`, `pnpm start`, `nix run .`, `electron .` or the built `bin/hovrly` (those ask). On startup it connects to upstream's MySQL at `db.hovrly.com` and checks `app.hovrly.com` for updates, until #2 makes it fully local. The user's ruling, 2026-12-04;<br>- anything the user's own rules reserve, such as any access to a cluster, Headscale or Tailscale. Every command whose text contains `kube`, `k3s`, `k8s`, `k9s`, `helm`, `headscale` or `tailscale` asks, as does every `ssh` and `scp`.<br><br>**What the settings don't catch.** They match command text, so a lock rewritten through `tack update` or `pnpm install`, a push to `master` that doesn't name it (`git push origin HEAD` from the `master` folder), a force-push spelled another way, a cluster or tailnet reached another way (`curl` to an API server), a branch deleted through `gh api`, or a write outside the repository through the shell gets past them. The rules above hold there all the same. Other tools get no grant: they stay propose-then-act until their own config grants it and this row says so. |
| `Feedback (star-pupil)` | off |
| The kit itself | Vendored from ord-ai-n (version in `ai/.kit-manifest`). Update by re-running the installer; never edit `ai/` or the block above. |
| Amendments reconciled | Through A3. The installer set this. After an update, raise it only once this repository's own text agrees with every newer entry in `ai/AMENDMENTS.md` (§ Update). |
