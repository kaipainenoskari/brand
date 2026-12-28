# Cross-Unit Traceability

**Verdict: fail.** 51 of 56 requirements are covered. NFR1, NFR2, NFR5, NFR7 and NFR10 are not, each because some of its parts can only be checked outside the code.

Source: `bun .claude/tools/aidlc.ts engine sensor-traceability --stage build-and-test` on 2026-12-28, rerun after loop-back 1 with the same result (exit 0, `pass: false`). It reads each Unit's `code-generation` traceability, which follows its `code-generation-plan.md`, `code-summary.md` and `unit-test-instructions.md`. No entry is listed as handed off, so no hand-off is left without an owner.

## Uncovered

| ID | Parts not built | Why | Who closes it |
|---|---|---|---|
| NFR1 | U5 NFR1.1, NFR1.2; U6 NFR1.1, NFR1.7, NFR1.8 | Page speed must be measured on the Vercel preview. Local figures are in `test-results.md` | Oskari, on the first preview |
| NFR2 | U5 NFR2.5; U6 NFR2.5, NFR2.9, NFR2.10 | By-hand accessibility items, and Lighthouse on the preview. The failures found in the first run are closed | Oskari: A10, A12 and A19 before launch, NFR2.9 on the first preview |
| NFR5 | U7 NFR5.11 | The GitHub token's access is set in GitHub | Oskari |
| NFR7 | U5 NFR7.5; U6 NFR7.8 | Oskari's content review | Oskari, before launch |
| NFR10 | U5 and U6 NFR10.13; U7 NFR10.23 | Run times on GitHub, and four real publish runs | CI Pipeline sets up the runs; Oskari does the publish runs |

Covered means built, not checked: a covered requirement can still have targets that are Unverified. The verdicts are in the Target Verification Matrix in `build-and-test-summary.md`.

## Coverage by requirement

| ID | Covered | Owning Unit and target file |
|---|---|---|
| FR1.1 | Yes | u2-brand-data: `src/lib/brand/schema.ts` |
| FR1.2 | Yes | u2-brand-data: `src/lib/brand/load.ts`<br>u5-site-pages: `src/pages/index.astro`<br>u7-github-profile: `src/lib/github/readme.ts`<br>u8-linkedin-checklist: `src/lib/linkedin/fields.ts` |
| FR2.1 | Yes | u1-skeleton: `scripts/receipts/count.ts`<br>u3-receipts: `scripts/receipts/run.ts` |
| FR2.2 | Yes | u1-skeleton: `src/lib/receipts/link.ts`<br>u3-receipts: `src/lib/receipts/link.ts`<br>u5-site-pages: `src/components/ShownCount.astro` |
| FR2.3 | Yes | u3-receipts: `src/lib/receipts/proof.ts`<br>u5-site-pages: `src/lib/site/shown.ts`<br>u6-diagrams: `src/lib/site/views/diagrams.ts` |
| FR2.4 | Yes | u3-receipts: `src/lib/receipts/state.ts`<br>u5-site-pages: `src/lib/site/views/home.ts` |
| FR2.5 | Yes | u3-receipts: `src/pages/index.astro`<br>u5-site-pages: `src/components/ReceiptCard.astro` |
| FR2.6 | Yes | u3-receipts: `tests/receipts/run.test.ts` |
| FR3.1 | Yes | u1-skeleton: `src/pages/index.astro`<br>u2-brand-data: `src/data/brand.yaml`<br>u5-site-pages: `src/pages/work.astro` |
| FR3.2 | Yes | u2-brand-data: `src/data/brand.yaml`<br>u5-site-pages: `src/components/ReceiptCard.astro` |
| FR3.3 | Yes | u4-writing: `src/lib/writing/order.ts`<br>u5-site-pages: `src/components/NoteListItem.astro` |
| FR3.4 | Yes | u3-receipts: `src/lib/receipts/proof.ts`<br>u5-site-pages: `src/lib/receipts/proof.ts` |
| FR4.1 | Yes | u3-receipts: `src/lib/receipts/timeline.ts`<br>u5-site-pages: `src/components/TimelineStep.astro` |
| FR4.2 | Yes | u2-brand-data: `src/data/brand.yaml`<br>u5-site-pages: `src/pages/work.astro` |
| FR5.1 | Yes | u4-writing: `src/content/guides/agent-graphs.md`<br>u5-site-pages: `src/pages/guides/index.astro` |
| FR5.2 | Yes | u4-writing: `src/lib/writing/schema.ts`<br>u5-site-pages: `src/pages/guides/[slug].astro` |
| FR5.3 | Yes | u4-writing: `src/lib/writing/order.ts`<br>u5-site-pages: `src/components/GuideCard.astro` |
| FR6.1 | Yes | u2-brand-data: `src/data/brand.yaml`<br>u5-site-pages: `src/pages/about.astro` |
| FR6.2 | Yes | u2-brand-data: `src/data/brand.yaml`<br>u5-site-pages: `src/pages/about.astro` |
| FR6.3 | Yes | u2-brand-data: `scripts/verify-built.ts`<br>u5-site-pages: `src/components/ContactLine.astro` |
| FR6.4 | Yes | u2-brand-data: `src/lib/brand/photo-metadata.ts`<br>u5-site-pages: `src/lib/site/views/profile.ts` |
| FR7.1 | Yes | u7-github-profile: `src/lib/github/readme.ts` |
| FR7.2 | Yes | u7-github-profile: `src/lib/github/fields.ts` |
| FR7.3 | Yes | u7-github-profile: `.github/workflows/profile.yml` |
| FR7.4 | Yes | u7-github-profile: `src/lib/github/publish.ts` |
| FR8.1 | Yes | u8-linkedin-checklist: `scripts/linkedin/render.ts` |
| FR8.2 | Yes | u8-linkedin-checklist: `src/lib/linkedin/problems.ts` |
| FR8.3 | Yes | u8-linkedin-checklist: `src/lib/linkedin/changes.ts` |
| FR8.4 | Yes | u8-linkedin-checklist: `scripts/linkedin/published.ts` |
| FR9.1 | Yes | u9-consistency-check: `src/lib/launch/items/index.ts` |
| FR9.2 | Yes | u9-consistency-check: `scripts/launch/run.ts` |
| FR10.1 | Yes | u5-site-pages: `src/components/SiteHeader.astro` |
| FR10.2 | Yes | u5-site-pages: `src/styles/site.css` |
| FR10.3 | Yes | u5-site-pages: `src/pages/404.astro` |
| NFR1 | **No** | through u5-site-pages (NFR1.1, NFR1.2, NFR1.3, NFR1.4, NFR1.5, NFR1.6)<br>u6-diagrams (NFR1.1, NFR1.6, NFR1.7, NFR1.8, NFR1.12, NFR1.9, NFR1.10, NFR1.11, NFR1.13) |
| NFR2 | **No** | through u2-brand-data (NFR2.1)<br>u4-writing (NFR2.2)<br>u5-site-pages (NFR2.3, NFR2.4, NFR2.5)<br>u6-diagrams (NFR2.9, NFR2.6, NFR2.8, NFR2.10, NFR2.3, NFR2.5, NFR2.7)<br>u9-consistency-check (NFR2.10, NFR2.11) |
| NFR3 | Yes | through u5-site-pages (NFR3.1)<br>u6-diagrams (NFR3.5, NFR3.2, NFR3.1, NFR3.3, NFR3.4) |
| NFR4 | Yes | through u5-site-pages (NFR4.1, NFR4.2)<br>u6-diagrams (NFR4.3, NFR4.1) |
| NFR5 | **No** | through u1-skeleton (NFR5.1, NFR5.2, NFR5.3, NFR5.4, NFR5.5, NFR5.6, NFR5.7, NFR5.8, NFR5.9)<br>u2-brand-data (NFR5.1, NFR5.9, NFR5.7)<br>u3-receipts (NFR5.1, NFR5.9, NFR5.10, NFR5.8)<br>u4-writing (NFR5.1, NFR5.10)<br>u5-site-pages (NFR5.1, NFR5.9)<br>u6-diagrams (NFR5.1, NFR5.9, NFR5.28)<br>u7-github-profile (NFR5.1, NFR5.9, NFR5.10, NFR5.11, NFR5.12, NFR5.13, NFR5.14, NFR5.15, NFR5.2, NFR5.16, NFR5.17, NFR5.4, NFR5.18, NFR5.5, NFR5.19, NFR5.20, NFR5.21, NFR5.22, NFR5.23, NFR5.24, NFR5.6)<br>u8-linkedin-checklist (NFR5.1, NFR5.9, NFR5.11, NFR5.24, NFR5.25, NFR5.26, NFR5.27)<br>u9-consistency-check (NFR5.28, NFR5.31, NFR5.29, NFR5.30, NFR5.25, NFR5.27) |
| NFR6 | Yes | through u2-brand-data (NFR6.1, NFR6.2, NFR6.3)<br>u3-receipts (NFR6.1, NFR6.3, NFR6.4, NFR6.5)<br>u4-writing (NFR6.6)<br>u5-site-pages (NFR6.1, NFR6.3, NFR6.4, NFR6.5, NFR6.6, NFR6.7, NFR6.8, NFR6.9, NFR6.10)<br>u6-diagrams (NFR6.7, NFR6.10, NFR6.18, NFR6.19, NFR6.9)<br>u7-github-profile (NFR6.11, NFR6.12, NFR6.13, NFR6.14)<br>u8-linkedin-checklist (NFR6.14, NFR6.15, NFR6.16, NFR6.17)<br>u9-consistency-check (NFR6.19, NFR6.20, NFR6.21) |
| NFR7 | **No** | through u2-brand-data (NFR7.1, NFR7.2)<br>u4-writing (NFR7.3, NFR7.4)<br>u5-site-pages (NFR7.3, NFR7.5)<br>u6-diagrams (NFR7.8)<br>u7-github-profile (NFR7.6)<br>u8-linkedin-checklist (NFR7.6, NFR7.7)<br>u9-consistency-check (NFR7.8, NFR7.9) |
| NFR8 | Yes | through u2-brand-data (NFR8.1)<br>u3-receipts (NFR8.2, NFR8.3, NFR8.4)<br>u4-writing (NFR8.5)<br>u5-site-pages (NFR8.2, NFR8.4, NFR8.6)<br>u6-diagrams (NFR8.2, NFR8.4, NFR8.6, NFR8.9)<br>u7-github-profile (NFR8.7)<br>u8-linkedin-checklist (NFR8.7, NFR8.8)<br>u9-consistency-check (NFR8.9, NFR8.10) |
| NFR9 | Yes | through u7-github-profile (NFR9.1)<br>u8-linkedin-checklist (NFR9.1, NFR9.2)<br>u9-consistency-check (NFR9.2, NFR9.3) |
| NFR10 | **No** | through u1-skeleton (NFR10.1, NFR10.2, NFR10.3, NFR10.4)<br>u2-brand-data (NFR10.1, NFR10.4, NFR10.5)<br>u3-receipts (NFR10.1, NFR10.4, NFR10.5, NFR10.6, NFR10.3, NFR10.9, NFR10.7, NFR10.8, NFR10.10)<br>u4-writing (NFR10.1, NFR10.9, NFR10.12, NFR10.11, NFR10.10)<br>u5-site-pages (NFR10.1, NFR10.4, NFR10.2, NFR10.13, NFR10.14, NFR10.15, NFR10.16)<br>u6-diagrams (NFR10.13, NFR10.33, NFR10.1, NFR10.4, NFR10.14, NFR10.16, NFR10.34, NFR10.35, NFR10.36, NFR10.37, NFR10.15)<br>u7-github-profile (NFR10.1, NFR10.4, NFR10.13, NFR10.17, NFR10.18, NFR10.19, NFR10.20, NFR10.21, NFR10.22, NFR10.23)<br>u8-linkedin-checklist (NFR10.1, NFR10.4, NFR10.13, NFR10.17, NFR10.23, NFR10.27, NFR10.24, NFR10.25, NFR10.26, NFR10.28, NFR10.29, NFR10.30, NFR10.31, NFR10.32)<br>u9-consistency-check (NFR10.37, NFR10.38, NFR10.39, NFR10.40, NFR10.41, NFR10.42, NFR10.43, NFR10.25, NFR10.44, NFR10.13, NFR10.45, NFR10.46, NFR10.47, NFR10.48) |
| NFR11 | Yes | through u2-brand-data (NFR11.1)<br>u3-receipts (NFR11.2, NFR11.3)<br>u4-writing (NFR11.4, NFR11.2)<br>u5-site-pages (NFR11.5)<br>u6-diagrams (NFR11.19)<br>u7-github-profile (NFR11.6, NFR11.7, NFR11.8, NFR11.9, NFR11.10)<br>u8-linkedin-checklist (NFR11.10, NFR11.11, NFR11.12, NFR11.13, NFR11.14, NFR11.15, NFR11.16, NFR11.17, NFR11.18)<br>u9-consistency-check (NFR11.19, NFR11.20, NFR11.21, NFR11.22) |
| NFR12 | Yes | through u5-site-pages (NFR12.1)<br>u6-diagrams (NFR12.2) |
| FR2.7 | Yes | u3-receipts: `src/lib/receipts/totals.ts`<br>u6-diagrams: `src/lib/diagrams/loop-model.ts` |
| FR2.8 | Yes | u3-receipts: `src/lib/receipts/facts/agents.ts`<br>u6-diagrams: `src/components/diagrams/AgentGraph.astro` |
| FR3.5 | Yes | u6-diagrams: `src/components/diagrams/GeneralDiagram.astro` |
| FR4.3 | Yes | u3-receipts: `src/lib/receipts/facts/agents.ts`<br>u6-diagrams: `src/lib/diagrams/layout-agent-graph.ts` |
| FR4.4 | Yes | u3-receipts: `src/lib/receipts/totals.ts`<br>u6-diagrams: `src/components/diagrams/LoopChart.astro` |
| FR4.5 | Yes | u6-diagrams: `src/lib/diagrams/labels.ts` |
| FR5.4 | Yes | u4-writing: `src/lib/writing/split.ts`<br>u5-site-pages: `src/components/InThisBuildBlock.astro`<br>u9-consistency-check: `src/lib/launch/items/guides.ts` |
| FR5.5 | Yes | u5-site-pages: `src/layouts/GuideLayout.astro`<br>u9-consistency-check: `src/lib/launch/items/guides.ts` |
| NFR13 | Yes | through u4-writing (NFR13.1, NFR13.2)<br>u5-site-pages (NFR13.1, NFR13.2, NFR13.3)<br>u6-diagrams (NFR13.3, NFR13.6, NFR13.7)<br>u7-github-profile (NFR13.4)<br>u8-linkedin-checklist (NFR13.5)<br>u9-consistency-check (NFR13.7, NFR13.8, NFR13.9, NFR13.10, NFR13.11) |
| FR4.6 | Yes | u3-receipts: `src/lib/receipts/loop.ts`<br>u6-diagrams: `src/lib/diagrams/replay-css.ts` |
