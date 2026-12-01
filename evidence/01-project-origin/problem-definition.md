# Problem definition

## The problem

AI agents are increasingly given tools: read a document, query a customer database, send an email. In most setups the agent holds the tool credentials directly, and nothing in between decides whether a particular call should happen. That leaves four gaps:

1. **No per-call authorization.** Once an agent has a tool, it can call it with any arguments, at any time, for any reason, including after a prompt injection.
2. **No separation by sensitivity.** Reading a public handbook and emailing confidential customer data to an outside address get the same treatment.
3. **No human checkpoint.** High-risk actions run immediately, with no point where a person can review the exact action first.
4. **No accountable record.** After an incident it is hard to answer "which agent did what, with which arguments, and why was it allowed?"

## Who has it

- **Teams deploying internal AI agents** (support copilots, research assistants) that touch company data.
- **Security and compliance owners** who must show that agent actions are controlled and auditable.
- **Developers** who want one simple integration point instead of building authorization into every tool.

## What a solution must do

| Requirement | Why |
| --- | --- |
| Authenticate every agent call with its own revocable credential | Know exactly which agent is acting, and be able to cut it off |
| Decide each call using explicit, deterministic policy | The same input must always produce the same decision, and the decision must be explainable |
| Deny by default | Forgetting to write a rule must not open access |
| Hold sensitive calls for human approval, tied to the exact arguments | An approval for one email must not authorize a different email |
| Never run a tool unless authorized, and never run it twice for one request | Retries and races must not cause duplicate side effects |
| Keep every decision in a tenant-scoped audit trail | Accountability and incident response |
| Give non-developers a console to manage keys, policies, agents and approvals | Security owners shouldn't need to edit code |

## Out of scope for this version

- Real tool integrations. Adapters are deterministic mocks (see [product-decisions](product-decisions.md)).
- Natural-language or model-based policy evaluation. Policy is deliberately non-AI.
- SSO, invitations by email domain, and billing.
