---
title: Agent graphs
date: '2026-12-29'
gist: Split the work when it needs more than one kind of expertise.
sources:
  - label: AI-DLC
    href: https://github.com/awslabs/aidlc-workflows
    note: the development process this site was built with
draft: false
workAnchor: '#agent-graph'
---

One agent is enough when the work needs one kind of expertise. A small fix rarely needs a team. That goes for people too.

I split the work when it needs several: someone to design it, someone to build it, someone to review it. Each agent gets one role. They all work from the same record, but each reads it with its own job in mind. A reviewer that didn’t write the code has no reason to defend it.

One agent, the orchestrator, hands out the work and keeps the shared record: what was decided, what was built, and what’s still open. The next agent starts from the record instead of from nothing.

Splitting has a cost. Every handover can lose something, so the record has to be good enough for a newcomer to pick up the work.

## In this build

The orchestrator led each step of this site. A developer agent built the first version of each part, and the orchestrator made the later redesigns. Two reviewers read the results: one asked whether it was the right thing for the reader, the other whether the design would hold up. The list below comes from the record.
