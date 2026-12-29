---
title: Loops
date: '2026-12-29'
gist: One agent writes, another checks, and a person decides when it’s enough.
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

## How far can you trust a check?

I don’t think there’s a clean line. In November 2026, a proof of the Riemann hypothesis was released in Lean, a language where a computer checks every step. [The Lean community](https://leanprover-community.github.io/blog/posts/riemann-hypothesis/) has full confidence in it. [The Clay Mathematics Institute](https://www.claymath.org/news/millennium-prize-problems-update/), which set the prize for the problem, called it historic, and said the road to human understanding will be hard. For some people, a proof nobody fully understands yet isn’t enough.

If the strictest check we have leaves room for doubt, so does a passing test. So I ask what a check could miss. The more a mistake would cost, the more kinds of checks I want, and the more I want a person to look.

## In this build

This step worked out how to count the numbers on this site. The first check found that the counting rule gave wrong answers on the real files. The second check found more problems. The third passed, and left smaller notes behind.

I didn’t approve this step myself. I had let the build run on its own by then, so the checks decided when it moved on.
