---
title: Static lint rules for agent output
date: '2026-12-29'
gist: When you correct an agent twice, make the correction a check.
sources:
  - label: All Code Is Slop (Except Mine)
    href: https://www.youtube.com/watch?v=O_zcc6Xl12g
    note: talk by Lauren Tan
draft: false
---

An instruction asks an agent to do the right thing. A lint rule doesn’t let the wrong thing through, however well the agent explains it.

Lauren Tan makes this case in [All Code Is Slop (Except Mine)](https://www.youtube.com/watch?v=O_zcc6Xl12g). Agents copy what they find in the codebase, good or bad. So a correction belongs in the code as a check, not as one more line in an instruction file. The error message matters too: it should point the agent to the real cause, so it doesn’t patch around the problem.

This site works that way. The code that draws its diagrams isn’t allowed to read the clock or the network, so the same record always gives the same drawing. A lint rule enforces that, and a test makes sure the rule still works.

Not everything can be a rule. Whether a design is good still takes judgement. But each rule leaves one less thing to look for in a review.
