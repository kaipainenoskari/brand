# Phase check: Construction → Operation

**Verdict: PASS, with accepted open points.** No code finding is open. 32 targets are still unverified because they need GitHub runs, a Vercel preview or Oskari. Oskari accepted that by approving Build and Test on 2026-12-28.

| Check | Result |
|---|---|
| All nine Units built and tested | Yes. Each has a code summary and traceability file, and the last code review of each is READY |
| Open findings in the code | None. The failures from Build and Test (F-1 to F-6) are closed |
| Every FR has a Unit and a target file | Yes, FR1.1 to FR10.3 |
| Cross-Unit traceability tool | 51 of 56 covered, so the tool itself reports **fail**. NFR1, NFR2, NFR5, NFR7 and NFR10 each have parts that cannot be checked in code |
| CI enforces the Build and Test commands | Yes. `check.yml` and Vercel both run `bun run check`, the same command Build and Test recorded |

The tool's result is not overridden. It counts parts that no code can satisfy, and `construction/build-and-test/cross-unit-traceability.md` names who closes each one.

## Open points carried into Operation

| Point | Closed by |
|---|---|
| NFR1.1, NFR1.2, NFR1.7, NFR1.8, NFR2.9, P-6, P-7: measured on the Vercel preview | Deployment Execution |
| NFR5.1, NFR10.1, NFR10.13, NFR10.17, NFR10.27, NFR10.44: measured on the first GitHub runs | Deployment Execution, after the first push |
| NFR5.11, NFR5.12, NFR6.8: token, Environment and Vercel settings | Oskari, with Environment Provisioning |
| NFR9.1, NFR10.23: real profile publishes | Oskari, at the first publish |
| NFR2.5, NFR2.10, NFR3.4, NFR10.19, NFR10.31: by-hand accessibility, Safari and network-off checks | Oskari, before launch |
| NFR5.9, NFR7.2, NFR7.4 to NFR7.8, NFR12.1, NFR12.2: reviews of content, public record and look | Oskari, before launch |

Performance Validation is not in this plan, so the page speed targets have no later stage of their own. Deployment Execution takes them.
