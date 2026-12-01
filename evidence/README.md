# AgentFence — Evidence Pack

This folder records how AgentFence was defined, designed, built, tested and secured, along with release readiness and which AI tools contributed. Every claim points to something checkable: a commit, file, test name, or recorded command and output. A successful Vercel production deployment and demo are not yet confirmed.

**AgentFence** is an authorization gateway for AI agents. Every tool call an agent makes is authenticated with a per-agent API key and checked against the organization's policies (default deny, and a deny always wins). Sensitive calls are held for human approval, and every decision is written to an audit log. Teams manage all of this in a web console.

- Repository: `Chethiya2001/AgentFence-codex` (app in `agentface/`)
- Stack: Next.js 16, React 19, Prisma 7, PostgreSQL (Supabase); Vercel is the deployment target
- Period covered: 2026-11-29 to 2026-12-01

## Contents

| Section | Files | What it answers |
| --- | --- | --- |
| [01 Project origin](01-project-origin/) | [problem-definition](01-project-origin/problem-definition.md), [product-decisions](01-project-origin/product-decisions.md) | What problem, for whom, and what we chose to build |
| [02 Planning & architecture](02-planning-and-architecture/) | [architecture-decisions](02-planning-and-architecture/architecture-decisions.md), [technology-selection](02-planning-and-architecture/technology-selection.md) | How it is structured and why these technologies |
| [03 Implementation](03-codex-implementation/) | [implementation-timeline](03-codex-implementation/implementation-timeline.md), [codex-workflows](03-codex-implementation/codex-workflows.md), [major-code-contributions](03-codex-implementation/major-code-contributions.md) | What was built, when, and by which workflow |
| [04 Testing & debugging](04-testing-and-debugging/) | [test-evidence](04-testing-and-debugging/test-evidence.md), [debugging-history](04-testing-and-debugging/debugging-history.md) | What is tested, and which real problems were found and fixed |
| [05 Security & quality](05-security-and-quality/) | [security-decisions](05-security-and-quality/security-decisions.md), [verification-results](05-security-and-quality/verification-results.md) | Security controls, known risks, quality-gate results |
| [06 Model usage](06-model-usage/) | [model-usage-register](06-model-usage/model-usage-register.md) | Which AI tools and models were used, for what, and how their output was checked |
| [07 Release](07-release/) | [final-verification](07-release/final-verification.md)

## Attachments

| File | Shows |
| --- | --- |
| `agent.png`, `agent.md file make.png` | OpenAI Codex (VS Code extension) generating `AGENTS.md`, cited in sections 03 and 06 |

## Conventions

- **Commits** are short hashes from `git log` (for example `19b24b5`). Times are the author's local time as recorded by git.
- **Status labels:** *Verified* means a command or test was run and its output observed. *Reviewed* means checked by reading the code only. *Pending* means not yet done.
- `[AUTHOR TO CONFIRM]` marks facts that can't be derived from the repository or from the recorded AI sessions, such as deploy results and demo details. Fill these in before submission.
- Section 07 distinguishes checks recorded in earlier evidence from checks that remain pending; it does not claim a successful production deployment.
- This pack replaces the four dated notes previously in `evidence/04-testing/` and `evidence/05-security/` (2026-11-30). Their findings are carried forward into sections 04 and 05.
