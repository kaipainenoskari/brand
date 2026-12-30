---
title: Choosing an agent workflow
date: '2026-12-29'
gist: Start with the task, not the tool.
sources:
  - label: pstack
    href: https://github.com/cursor/plugins/tree/main/pstack
    note: Lauren Tan
  - label: AI-DLC
    href: https://github.com/awslabs/aidlc-workflows
    note: AWS
draft: false
---

The right workflow depends on the task, so I start there.

- **Can I describe “done”?** If not, the work needs questions and a plan before any code.
- **What happens if it’s wrong?** A throwaway script needs a quick look. Something people rely on needs tests, a review and a person’s decision.
- **How would I know it’s right?** The better an agent can check itself, the longer I can leave it alone.
- **How many kinds of expertise does it need?** One agent is often enough.

Some workflows are small pieces you combine, like [pstack](https://github.com/cursor/plugins/tree/main/pstack). Others cover the whole process, like [AI-DLC](https://github.com/awslabs/aidlc-workflows). I built this site with AI-DLC to see what a holistic framework adds when it covers everything from the first idea to the release. It also keeps every step on record. For a personal site, that’s a lot of process. For a small fix, it would be absurd.

Whatever I choose, it has to make the work easier to check. A workflow that only makes agents faster gives me more to doubt.
