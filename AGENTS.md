## Planning and tracking

| Role | Place | Route |
|---|---|---|
| Backlog | Open GitHub milestones, in priority order | `gh` |
| Milestone | A GitHub milestone | `gh` |
| Slice | One GitHub issue for each pull request | `gh` |
| Status note | The body of the pinned issue "Progress" (#1), edited in place | `gh` |
| Reports | Comments on the "Progress" issue | `gh` |
| Handover | The pull request description, with `## Decisions` and `## Review` | `gh` |
| Decision | The pull request; significant decisions in `docs/decisions/` | `gh` |
| Bug | GitHub issue with the label `bug` | `gh` |

Agents may make these tracker changes without asking: create and edit milestones, slices and bugs, comment, close a slice when its pull request merges, and edit the status note.

The owner allows agents to create branches, commit, push, and open and update pull requests for approved tasks, without asking. Each kickoff repeats this. It includes no gate, for example the release.

### Delivery settings

Control level: autonomous.

| Gate | Who decides |
|---|---|
| Brief and milestone goal | Producer |
| Design | Producer |
| Demo | Producer, with recorded proof |
| Merge, and spending within the budget | Producer |
| Release to GitHub Pages of this repository | Producer |
| More budget, paid services, secrets, personal data, deletion, a new public place | Owner |

The owner requires these models and efforts. Set them explicitly for each session and subagent.

| Role | Model | Effort |
|---|---|---|
| Planner, once for each milestone | GPT-6.2 Sol (`gpt-6.2-sol`) | high |
| Producer | Claude Sonnet 5.6 (`claude-sonnet-5.6`) | low |
| Builder | Claude Sonnet 5.6 (`claude-sonnet-5.6`) | low; medium for fixes and user interfaces |
| Reviewer of each pull request, in a subagent, from another vendor than the builder | GPT-6.2 Sol (`gpt-6.2-sol`) | high |
| Rescue after one build and one fix | Claude Opus 5.6 (`claude-opus-5.6`) | medium |

- Budget: 1500 AI credits for milestone 1, counted from 2026-12-30T21:53:12Z.
- Cost source: `session_store_sql`, source `local` (list prices): `SELECT ROUND(SUM(u.total_nano_aiu)/1e9,1) AS ai_credits FROM assistant_usage_events u JOIN sessions s ON s.id=u.session_id WHERE (s.repository='denis-a-evdokimov/bounce-and-break' OR s.id IN (<IDs in the status note>)) AND julianday(u.created_at)>=julianday('2026-12-30T21:53:12Z')`. Work that this source does not count, for example cloud agents, needs the owner's approval.
- Milestone 2 budget (owner, 2026-12-31): at most 800 AI credits from the unused part of the 1500, counted from 2026-12-31T22:18:26Z. Use the cost source above with this start time. 80% is 640.
- Milestone 2 roles (owner): the Architect is the planner (GPT-6.2 Sol, `gpt-6.2-sol`, high). The Designer is Claude Sonnet 5.6 (`claude-sonnet-5.6`), medium. All other settings stay.
- Brake: before each new worker, add the spend, the unused reservations of all unfinished tasks, and the estimate of the new worker with its review and one fix. Start it only if the sum stays below 80% of the budget. A reservation stays with its task until the task ends. The review and the fix use it, so do not add them again. Measure again when a worker returns. At 80% start nothing new; a review or a fix with reserved credits can finish. At 90% write handovers only. At 100% stop and ask the owner.
- When money is short, save in this order: fewer tasks, fewer workers, less effort, a cheaper model. Never save on automatic checks, the independent review, hard-to-reverse design or the owner's gates.
- Parallel workers: at most 3, for independent tasks. Heavy checks on the owner's PC: at most 1 at a time. Checks on GitHub need no slot.
- Heavy checks run on: GitHub.
- Reviewers in each review round: 1, counted in total. A skill says how to review. Its own reviewers count in this number, and it adds no reviewer and no review round. The same reviewer's check of the fixes, also called a challenge round, belongs to its round.
- Skills of the owner: design: `impeccable`; review: `at-code-review`; tests: `at-boundaries-and-scenarios`; records: `at-project-records`; planning and release: none. A kickoff names the ones that its task needs; for another job, the plugin's rules apply. These settings win over a skill for gates, models, budget and the number of reviewers. A task's reservation counts all agents that a skill starts.
- Merge only after the review accepts and the checks pass, both on the exact head commit. The reviewer is not the model that wrote the change. Use a merge commit. Merge rules on GitHub: none.
- Approved place: GitHub Pages of this repository, with its first activation. Release only from the reviewed default branch. Paid services: none.
