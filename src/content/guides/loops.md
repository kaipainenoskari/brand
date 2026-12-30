---
title: Loops
date: '2026-12-29'
gist: One agent writes, another checks, and a person decides how far they can go alone.
sources:
  - label: Lean verification of the Riemann Hypothesis
    href: https://leanprover-community.github.io/blog/posts/riemann-hypothesis/
    note: Lean FRO and Mathlib Initiative
  - label: Millennium Prize Problems Update
    href: https://www.claymath.org/news/millennium-prize-problems-update/
    note: Clay Mathematics Institute
draft: false
workAnchor: '#loop'
workedStep: construction/u3-receipts/functional-design#1
---

A loop is simple. One agent writes and another checks. Problems go back to be fixed, and the fixed work is checked again.

Agents write more than I could ever read. So the loop does the first rounds, and I spend my time on the decisions that need a person.

## When should it stop?

A loop without an end is just an expensive habit. I want to know how it ends before it starts: it’s done when a check finds nothing that has to be fixed first. Small notes don’t count, or it would never end.

It also needs a limit. When the same problem keeps coming back, one more round won’t help. The task was unclear or the approach is wrong, and that’s when a person should step in.

## How far can you trust a check?

I don’t think there’s a clean line. In November 2026, a proof of the Riemann hypothesis was released in Lean, a language where a computer checks every step. [The Lean community](https://leanprover-community.github.io/blog/posts/riemann-hypothesis/) has full confidence in it. [The Clay Mathematics Institute](https://www.claymath.org/news/millennium-prize-problems-update/), which set the prize for the problem, called it historic, and said the road to human understanding will be hard. For some people, a proof nobody fully understands yet isn’t enough.

If the strictest check we have leaves room for doubt, so does a passing test. A reviewer agent has a gap of its own: it’s often the same kind of model as the writer, so what one misses, the other can miss too. Two agents agreeing is nice. It isn’t proof.

So I ask what a check could miss. The more a mistake would cost, the more kinds of checks I want, and the more I want a person to look.

## A prompt to start with

Give this to a fresh agent, not to the one that wrote the work.

```text
Review this change. You didn't write it, so don't assume it works.

1. Run what you can: the tests, the type check, the feature itself.
2. List only problems you can point to. For each one, say where it is, what goes wrong and what has to change.
3. Mark each one "must fix" or "note".
4. Don't fix anything yourself.

End with one line: PASSED if nothing must be fixed, otherwise NOT PASSED.
```

## In this build

This step worked out how the site counts its own numbers. The first check found that “unresolved” problems would have been counted as solved, because the word has “resolved” in it. The second check found more problems. The third passed, and still left notes behind.

I didn’t approve this step myself. I had let the build run on its own by then, so the checks decided when it moved on.
