# Intent Capture & Framing — Questions

## Sources

- [desc] Initial description: "Build the personal site and brand repo described in the approved design brief at docs/superpowers/specs/2026-12-13-personal-site-design.md. Use that brief as the request."
- [scope] Workflow-selected scope: `classic`.
- [memory:M1] `aidlc/spaces/default/memory/team.md#Way of Working`: "We are a team of one: Oskari decides and builds. We work trunk-based on `main`."
- [memory:M2] `aidlc/spaces/default/memory/team.md#Deployment`: "Nothing is deployed yet. The app runs on Oskari's own computer; hosting comes later with its own decisions."

---

## Q1. [Product] What your brief already settles

Your brief (`docs/superpowers/specs/2026-12-13-personal-site-design.md`) already states the foundation below. Confirm it so this stage can build on it instead of asking again:

- **Problem:** the old portfolio (oskari-kaipainen.vercel.app, Next.js, 2024) is a generic full-stack resume with Sudoku/Wordle solvers. It does not show what kind of engineer and person you are, and your GitHub and LinkedIn profiles are not fed from one source.
- **Identity line:** "an applied-AI engineer who takes ownership and builds trust, on his way to scaling that to team level" (applied AI, ownership, trust, scaling to team).
- **Primary reader:** someone hiring for applied-AI roles (for example an Applied AI Architect or Forward Deployed Engineer at Anthropic), who should come away thinking "close, and worth a conversation".
- **Core idea:** the site is built with AI-DLC and publishes its own build record as receipts; Chess Coach is the bigger proof; notes show the thinking.
- **One source of truth:** the `brand` repo feeds the website, the GitHub profile, and a LinkedIn paste checklist.
- **Anti-goals:** reading as hype or looking down on other engineers, overclaiming seniority, leaking Smartly-internal or uncleared thesis detail, looking like a template portfolio, numbers a reader cannot trace to a record.

A. All correct
B. Some need changing (say which and how)
C. Not yet defined: I want to rethink this foundation before going further
X. Other (please specify)

[Answer]: A

## Q2. [Product] How you will know it worked (select all that apply)

The brief's success test ("close, and worth a conversation") is a feeling, not something you can check. Which measurable signals should count as success?

A. Conversations: within 3 months of launch, at least one applied-AI hiring conversation (recruiter reach-out, referral or interview) that mentions the site, a receipt or a note
B. Cold-read test: 3-5 people in or near the target roles read the site cold and, within 2 minutes, can restate the identity line and name one piece of proof
C. One-edit upkeep: a career update (new role, new project) reaches the site, the GitHub profile and the LinkedIn checklist from one edit in the `brand` repo, in under 30 minutes
D. Not yet defined
X. Other (please specify)

[Answer]: D

## Q3. [Product] Why now (select all that apply)

What is triggering this work at this moment? It decides how much polish versus speed matters.

A. Job search: you are, or soon will be, actively applying for applied-AI roles
B. Positioning: not searching yet, but you want the public story to match your current work before the next opportunity comes
C. Proof exists now: Chess Coach and its AI-DLC record are finally there to show, and the old site undersells them
D. Not yet defined
X. Other (please specify)

[Answer]: B

## Q4. [Product] When it needs to be live

Is there a date the first version has to be live on your domain?

A. Within about 2-4 weeks
B. Within about 1-2 months
C. No fixed date: quality over speed
D. Not yet defined
X. Other (please specify)

[Answer]: C

## Q5. [Product] Readers besides the hiring reader (select all that apply)

The brief names one primary reader. Who else will read the site, and should the design serve them too?

A. Peers and the applied-AI community, mainly for the notes and receipts
B. Smartly colleagues and your manager: the Smartly section has to read right to them
C. Recruiters and generalist screeners who skim fast and need a 30-second path to the proof
D. None: design only for the primary hiring reader
X. Other (please specify)

[Answer]: B, C

## Q6. [Product] Who decides and who influences

You work as a team of one. Beyond you, does anyone influence what the site says or what goes in first?

A. Nobody: I decide everything; reviewers only clear their own content
B. I decide, and I want feedback from 1-2 trusted readers before launch (they influence, they do not decide)
C. I decide, but my manager's view carries weight beyond just clearing the Smartly section
D. Not identified yet
X. Other (please specify)

[Answer]: A

## Q7. [Product] Communication around the work (select all that apply)

Is anyone owed updates while this is built, or an announcement when it launches?

A. None: the AI-DLC record is the only report
B. My manager: a heads-up before launch, along with the Smartly section to review
C. A launch post on LinkedIn when the site goes live (part of this work)
D. Not applicable yet
X. Other (please specify)

[Answer]: A

## Q8. [Product] What the first version leaves out (select all that apply)

The brief already leaves out a blog CMS, analytics dashboards, comments, a runnable Chess Coach, and "Ask my agent" (v1.1). Should the first version leave out anything else?

A. Chess-coach receipts: v1 shows only this site's own build record; the chess-coach export comes after launch
B. Fewer notes: launch with one note (or none) instead of 2-3, and add more after launch
C. The GitHub and LinkedIn outputs: launch the site first, rebrand the profiles in a follow-up
D. Nothing more: the brief's list is the whole boundary
X. Other (please specify)

[Answer]: D

## Q9. [Compliance] Who must clear content before it goes live (select all that apply)

The brief says your manager reviews the Smartly section before it goes live. Does anyone else need to clear something first?

A. Thesis: your thesis supervisor (and Smartly, if the thesis data is Smartly's) must clear which thesis findings can be published
B. Lauren Tan: ask or notify her before naming her as the source of the static-lint-rules approach
C. Software Project 3: the external client or the course staff must agree before the client is named
D. None beyond your manager's review of the Smartly section
X. Other (please specify)

[Answer]: X. my manager will not review, I'll review

## Q10. [Product] Follow-up: how success gets defined

You left success measures open (Q2) and named positioning as the trigger (Q3): the public story should match your current work before the next opportunity comes. The ideation rules ask for success that can be checked, so how should it be settled?

A. Consistency check: before launch, the site, GitHub profile and LinkedIn tell the same story, and every claim links to proof (checked against a short list)
B. Settle it later: Market Research and Scope Definition propose concrete measures for you to pick from
C. Not yet defined: success stays your own judgment at launch
D. Both A and B: use the consistency check now, and add measures from Market Research and Scope Definition later
X. Other (please specify)

[Answer]: A
