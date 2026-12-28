# Requirement to Unit map

Builds on: `inception/requirements-analysis/requirements.md` (requirements revisions 1 to 5; no user stories in this plan, so rows are keyed by requirement IDs), `unit-of-work.md` (revision 2). Each Unit named on a row implements part of that requirement and traces its pass condition in Functional Design.

| ID | Units | Directories |
|---|---|---|
| FR1.1 | U1; U2 | u1-skeleton; u2-brand-data |
| FR1.2 | U2; U5; U7; U8 | u2-brand-data; u5-site-pages; u7-github-profile; u8-linkedin-checklist |
| FR2.1 | U1; U3 | u1-skeleton; u3-receipts |
| FR2.2 | U1; U3; U5 | u1-skeleton; u3-receipts; u5-site-pages |
| FR2.3 | U3; U5; U6 | u3-receipts; u5-site-pages; u6-diagrams |
| FR2.4 | U3; U5 | u3-receipts; u5-site-pages |
| FR2.5 | U3; U5 | u3-receipts; u5-site-pages |
| FR2.6 | U3 | u3-receipts |
| FR3.1 | U1; U5 | u1-skeleton; u5-site-pages |
| FR3.2 | U2; U5 | u2-brand-data; u5-site-pages |
| FR3.3 | U4; U5 | u4-writing; u5-site-pages |
| FR3.4 | U3; U5 | u3-receipts; u5-site-pages |
| FR4.1 | U3; U5 | u3-receipts; u5-site-pages |
| FR4.2 | U2; U5 | u2-brand-data; u5-site-pages |
| FR5.1 | U4; U5 | u4-writing; u5-site-pages |
| FR5.2 | U4; U5 | u4-writing; u5-site-pages |
| FR5.3 | U4; U5 | u4-writing; u5-site-pages |
| FR6.1 | U2; U5 | u2-brand-data; u5-site-pages |
| FR6.2 | U2; U5 | u2-brand-data; u5-site-pages |
| FR6.3 | U2; U5 | u2-brand-data; u5-site-pages |
| FR6.4 | U2; U5 | u2-brand-data; u5-site-pages |
| FR7.1 | U7 | u7-github-profile |
| FR7.2 | U7 | u7-github-profile |
| FR7.3 | U7 | u7-github-profile |
| FR7.4 | U7 | u7-github-profile |
| FR8.1 | U8 | u8-linkedin-checklist |
| FR8.2 | U8 | u8-linkedin-checklist |
| FR8.3 | U8 | u8-linkedin-checklist |
| FR8.4 | U8 | u8-linkedin-checklist |
| FR9.1 | U9 | u9-consistency-check |
| FR9.2 | U9 | u9-consistency-check |
| FR10.1 | U5 | u5-site-pages |
| FR10.2 | U5 | u5-site-pages |
| FR10.3 | U5 | u5-site-pages |
| FR2.7 | U3; U6 | u3-receipts; u6-diagrams |
| FR2.8 | U3; U6 | u3-receipts; u6-diagrams |
| FR3.5 | U6 | u6-diagrams |
| FR4.3 | U3; U6 | u3-receipts; u6-diagrams |
| FR4.4 | U3; U6 | u3-receipts; u6-diagrams |
| FR4.5 | U6 | u6-diagrams |
| FR4.6 | U3; U6 | u3-receipts; u6-diagrams |
| FR5.4 | U4; U5; U9 | u4-writing; u5-site-pages; u9-consistency-check |
| FR5.5 | U5; U9 | u5-site-pages; u9-consistency-check |
| NFR13 | U4; U9 | u4-writing; u9-consistency-check |

Non-functional requirements not listed here (NFR1 to NFR12) are cross-cutting: each Unit's NFR Requirements stage picks up the ones that apply. NFR1 and NFR3 also gate U6, as stated in `unit-of-work.md`.
