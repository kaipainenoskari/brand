# User Flow

Builds on: `ideation/intent-capture/intent-statement.md` (readers and what they need), `ideation/scope-definition/scope-document.md` and `ideation/scope-definition/intent-backlog.md` (value stream). Pages: `wireframes.md`. Answers: `rough-mockups-questions.md` (Q1: readers arrive from LinkedIn or a CV).

## Core flow: the hiring reader (happy path)

```
LinkedIn / CV link
      |
      v
   Home: reads identity line
      |
      v
   Scans 3-4 receipts ----------------------+
      |                                     |
      v                                     v
   Opens one receipt's record         Opens a note
   (Ownership/Trust -> Work timeline;       |
    Applied AI -> Notes;                    |
    Scaling to team -> About)               |
      |                                     |
      +----------------+--------------------+
                       v
              About: Smartly, experience
                       |
                       v
              Contact: email or LinkedIn
```

Goal: "close, and worth a conversation" (intent statement).

## Fast path: the recruiter (30 seconds)

```
LinkedIn / CV link -> Home: identity line + receipt claims -> About: experience -> done
```
Everything a recruiter needs is reachable in two pages without scrolling past the first receipts.

## Side flow: Smartly colleagues

```
Link from a colleague -> Home -> About: "At Smartly" -> checks it reads right
```

## Owner flow: Oskari keeps it current

```
Edits brand data once -> site, GitHub profile and LinkedIn checklist update -> consistency check -> publish
                                                                                 |
                                       pastes each ticked LinkedIn field <-------+
```
(GitHub profile and LinkedIn checklist sketches: `wireframes.md`.)
(Backlog items 1, 8, 9, 10.)

## Decision points and recovery

| Point | Choice | Recovery |
|---|---|---|
| A receipt's record | Reader wants more | "See the record" goes deeper; back link returns to Home |
| Unknown address | Mistyped or old link | "Page not found" with links to Home and Notes |
| Old site found first | Reader lands on the old site (kept as is, scope Q5) | No path to the new site; accepted risk from Scope Definition |
