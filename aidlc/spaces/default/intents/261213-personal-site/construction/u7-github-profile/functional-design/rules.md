Builds on: `functional-design-questions.md` (Q1-Q8, all A), `inception/units-generation/unit-of-work.md` (U7), `inception/requirements-analysis/requirements.md` (FR1.2, FR7.1 rev 2 to FR7.4, NFR5, NFR6), `inception/domain-design/components.md` (GitHubProfile, run order) and `decisions.md` (ADR-005, ADR-007), `ideation/rough-mockups/wireframes.md` ("GitHub profile"), U2's brand data code, U4's `src/lib/writing/order.ts`, U5's Home view (`src/lib/site/views/home.ts`, `profile.ts`).

# Rules: u7-github-profile

"Render" means the pure function that turns brand data and the writing into a RenderResult. "Publish" means the run in the `profile.yml` workflow that changes GitHub. "Stops" means the run exits 1 having changed nothing on GitHub. Every pass/fail criterion below is checkable with fixtures and the fake GitHubClient, with no network and no token, unless it says otherwise.

```yaml
rules:
  # BR1: README content and order (FR7.1 rev 2, Q3 A, Q4 A, Q5 A)
  - id: BR1.1
    statement: >-
      The README is a pure, deterministic render of the brand data and the writing, and holds no date, time, commit or receipt count
    category: constraint
    applies_to: [ProfileReadme]
    trigger: >-
      render
    logic: >-
      IF the same brand data and writing are rendered twice, at different times, on different commits THEN the two README texts are byte-identical. The renderer takes the loaded brand data and writing as input and reads no file, clock, environment variable or receipts export itself
    violation: >-
      a unit test renders one fixture twice with a different clock and commit and fails on any byte difference
    source: FR7.1, FR1.2
  - id: BR1.2
    statement: >-
      The README has these blocks in this order, separated by one blank line - generated-file comment, h1 name, identity line, "The method", "The proof", "Now", "Latest guides and notes", "Contact"
    category: constraint
    applies_to: [ProfileReadme]
    trigger: >-
      render
    logic: >-
      line 1 is the fixed comment "<!-- Generated from brand data by bun run profile in kaipainenoskari/brand. Edits here are overwritten. -->"; then "# <profile.name>"; then profile.identityLine as a paragraph; then the h2 blocks of BR1.3 to BR1.7 in that order, using the exact headings above (the Home headings, so U9 can compare)
    violation: >-
      a golden-file test on a full fixture fails on any difference in block order, heading text or blank lines
    source: FR7.1
  - id: BR1.3
    statement: >-
      Under "The method", one line each for agent graphs and loops, taken from the two guides - the method title (BR1.12), the guide title linked to its site page, then its gist
    category: calculation
    applies_to: [ProfileReadme, Guide]
    trigger: >-
      render
    logic: >-
      take the guide whose workAnchor is '#agent-graph', then the guide whose workAnchor is '#loop' (Home's order, U5 BR5.2). Each line is "- **<method title>**: [<guide title>](<site>/guides/<slug>/) · <gist>". IF a guide is missing THEN its line is left out and a missing-guide problem is raised (BR3.1)
    violation: >-
      a fixture test with both guides fails unless exactly these two lines appear, agent graphs first; a fixture with the loop guide removed fails unless one line remains and one problem names '#loop'
    source: FR7.1
  - id: BR1.4
    statement: >-
      Under "The proof", the four claims in brand data order, one line each - bold label, claim statement, and the claim link text linked to the claim's page on the site; no numbers
    category: calculation
    applies_to: [ProfileReadme, Claim]
    trigger: >-
      render
    logic: >-
      for each claim in file order (ownership, trust, applied-ai, scaling-to-team) write "- **<label>**: <statement> [<link.text>](<site><link.href>)". The href is the same one Home's ReceiptCard links to. The claim summary and the receipts are not used, so no count can appear
    violation: >-
      a fixture test fails unless there are exactly four claim lines in that order; a test renders with two different receipts exports and fails if the README differs, and a test fails if the visible text of any claim line (the line with every link target, the site origin included, removed) holds a digit not present in its label, statement or link text, so digits in an href or a domain never fail it
    source: FR7.1
  - id: BR1.5
    statement: >-
      Under "Now", the current role from brand data, then the now line, as two paragraphs (Oskari's decision on review finding 1)
    category: calculation
    applies_to: [ProfileReadme]
    trigger: >-
      render
    logic: >-
      write profile.currentRole as the first paragraph of the "Now" block and profile.nowLine as the second, each one line (BR1.10)
    violation: >-
      FR1.2's own test - a fixture test changes currentRole once and fails unless the README's first Now paragraph changes to the new role and nothing else in the README changes; a second test does the same for nowLine and the second paragraph
    source: FR7.1, FR1.2
  - id: BR1.6
    statement: >-
      Under "Latest guides and notes", the same three pieces Home lists, in Home's order, each title linked to its site page, then its gist
    category: calculation
    applies_to: [ProfileReadme, Guide, Note]
    trigger: >-
      render
    logic: >-
      call U4's latest(guides + notes, 3), the call Home's latestItems makes (U4 BR3.3, U5 BR5.3), and write "- [<title>](<site>/guides/<slug>/): <gist>" for each. Draft pieces are listed exactly as Home lists them, and each one is a piece-draft problem (BR3.1), so publish refuses rather than publishing a draft. IF there are no pieces THEN the block holds the line "No guides or notes yet."
    violation: >-
      a fixture test with five dated pieces fails unless the three lines match Home's latestItems for the same fixture, slug for slug; a fixture with a draft among the three fails unless it is listed and a piece-draft problem names its file
    source: FR7.1
  - id: BR1.7
    statement: >-
      Under "Contact", the email exactly as stored in the parenthesis form, then LinkedIn, then the site, separated by " · "; the email is never a link
    category: constraint
    applies_to: [ProfileReadme]
    trigger: >-
      render
    logic: >-
      write "<displayEmail> · [LinkedIn](<links.linkedin>) · [Site](<links.site>)", where displayEmail is the stored name(at)domain form from the brand loader. The plain address (with @) and the text 'mailto:' never appear anywhere in the README or fields.json
    violation: >-
      a test fails if the rendered README or fields.json contains the loader's plainEmail value, an '@' anywhere in the contact block, or 'mailto:'
    source: FR7.1, NFR6
  - id: BR1.8
    statement: >-
      Every README link is absolute, built from links.site plus the site path; links.site must be the site's origin only
    category: validation
    applies_to: [ProfileReadme]
    trigger: >-
      render
    logic: >-
      IF links.site is an https URL whose path is empty or '/', with no query and no fragment THEN each site link is that origin (no trailing '/') followed by the path ('/guides/loops/', '/work#timeline'). IF links.site has any other path, a query or a fragment THEN it is a site-address problem (BR3.1) and site links are drawn as plain text as in BR1.9
    violation: >-
      a test with 'https://example.test/' fails unless the loops link is 'https://example.test/guides/loops/'; a test with 'https://example.test/blog' fails unless a site-address problem is raised and no site link is drawn
    source: FR7.1
  - id: BR1.9
    statement: >-
      A link whose target is still a draft ('TODO:') is drawn as its plain label text, never as a link (as U5 BR1.5 does on the site)
    category: policy
    applies_to: [ProfileReadme]
    trigger: >-
      render
    logic: >-
      IF links.site is a draft or not a valid site origin THEN every site link (method, proof, latest, Site) is drawn as its label text only, for example "- **Loop**: Loops · <gist>" and "Site". IF links.linkedin is a draft THEN "LinkedIn" is plain text. The matching problem is raised by BR3.1
    violation: >-
      a test with today's brand data (site and LinkedIn both drafts) fails if the README contains any '](' link
    source: FR7.1
  - id: BR1.10
    statement: >-
      Text from brand data and the writing is written as one line of literal Markdown text
    category: validation
    applies_to: [ProfileReadme]
    trigger: >-
      render
    logic: >-
      in every value written into the README, line breaks become one space and leading and trailing spaces are dropped. The characters \ ` * _ [ ] < > & ~ | are escaped with a backslash anywhere in the value. When a value starts a line (the identity line, the role and now paragraphs), a leading '#', '-', '+' or '>' is escaped, and a leading number followed by '.' or ')' has that '.' or ')' escaped, so it cannot become a heading, list or quote. A bare URL in text is kept from becoming an autolink by escaping the ':' after its scheme ('https\://') and the '.' after a leading 'www' ('www\.'). Link targets are written as the URL's serialised form with '(' and ')' percent-encoded
    violation: >-
      a test with a statement containing '*', '[x](y)', '<b>', '&amp;', '~~x~~' and 'https://example.test' fails unless the rendered line shows them as literal text and holds no link; a test with an identity line of '# Hi', '- Hi', '+ Hi', '> Hi' and '1. Hi' fails unless each renders as a plain paragraph; the line count is unchanged in every case
    source: FR7.1
  - id: BR1.11
    statement: >-
      The README file format is fixed - UTF-8 without BOM, LF line ends, exactly one trailing newline, no trailing spaces
    category: constraint
    applies_to: [ProfileReadme]
    trigger: >-
      render
    logic: >-
      the renderer joins lines with LF and ends with exactly one LF
    violation: >-
      a test fails on a CR, a BOM, trailing spaces or a final line count other than one trailing newline
    source: FR7.1
  - id: BR1.12
    statement: >-
      The method line titles are the same fixed titles Home's method cards use, from one shared constant
    category: constraint
    applies_to: [ProfileReadme]
    trigger: >-
      render
    logic: >-
      the method title for '#agent-graph' is 'Agent graph' and for '#loop' is 'Loop', read from one METHOD_TITLES constant that Home's method cards (U5, today in src/lib/site/copy.ts) and the README both import. The constant moves to the writing library (next to WORK_ANCHORS), with Home importing it from there, so src/lib/github never imports the site library. U9 compares the README's method titles with Home's through this constant
    violation: >-
      a test fails unless the two README method lines start with '**Agent graph**' and '**Loop**' taken from METHOD_TITLES; a lint rule fails if src/lib/github imports src/lib/site
    source: FR7.1

  # BR2: profile fields (FR7.2)
  - id: BR2.1
    statement: >-
      The fields are exactly name from profile.name, bio from profile.shortBio, and website from profile.links.site
    category: calculation
    applies_to: [ProfileFields]
    trigger: >-
      render
    logic: >-
      fields = { name: profile.name, bio: profile.shortBio, website: profile.links.site }, values copied as stored with no trimming or shortening. bio is at most 160 characters because U2's schema refuses a longer shortBio; the renderer does not cut it
    violation: >-
      a fixture test fails unless fields.json holds exactly these three keys, in this order, with these values
    source: FR7.2
  - id: BR2.2
    statement: >-
      Location is never set, read for comparison, written to fields.json or sent to GitHub
    category: constraint
    applies_to: [ProfileFields, GitHubClient]
    trigger: >-
      render and publish
    logic: >-
      the profile update accepts only name, bio and website (sent as GitHub's 'blog'); its request body is built from those keys only, so a location value cannot be passed. Preflight's same-values probe also sends only those three
    violation: >-
      a fake-client test records every profile update body across a full publish (preflight probe included) and fails if any body has a key other than name, bio, blog
    source: FR7.2, NFR6
  - id: BR2.3
    statement: >-
      The fields keep the values GitHub stores; after a write, the stored values must equal the rendered ones
    category: validation
    applies_to: [ProfileFields]
    trigger: >-
      publish
    logic: >-
      IF the profile update succeeds THEN compare the values GitHub returns with the rendered ones; IF any differs THEN that field is reported as failed with "GitHub stored a different <field>"
    violation: >-
      a fake-client test whose update answers with a changed bio fails unless the run reports the bio as failed and exits 1
    source: FR7.2, FR7.4

  # BR3: drafts and problems (Q5 A)
  - id: BR3.1
    statement: >-
      A problem is raised for each draft the README or the fields use, for a site address that is not an origin, for a missing method guide, and for each draft piece the README lists
    category: validation
    applies_to: [ProfileProblem]
    trigger: >-
      render
    logic: >-
      brand-draft for each path in the loader's drafts list that the profile uses - profile.name, profile.identityLine, profile.currentRole, profile.nowLine, profile.shortBio, profile.links.linkedin, profile.links.site, claims.<n>.label, claims.<n>.statement, claims.<n>.link.text. site-address for BR1.8. missing-guide for a workAnchor with no guide. piece-draft for each of the two method guides and the latest three that has draft true (each file once). Drafts in fields the profile does not use (longBio, atSmartly, claims.<n>.summary, experience, education, projects, links.github) raise no problem here
    violation: >-
      a test with today's brand data and writing fails unless the problem list names every used TODO path (profile.currentRole included) and every draft piece and names none of the unused fields
    source: FR7.1, FR7.2
  - id: BR3.2
    statement: >-
      The render-only command prints every problem as a warning and still writes both files
    category: policy
    applies_to: [ProfileProblem]
    trigger: >-
      render
    logic: >-
      for each problem print "profile: <message>" on standard error, write out/github/README.md and out/github/fields.json, print "profile: wrote out/github/README.md and out/github/fields.json (<n> warning(s))" and exit 0
    violation: >-
      a test runs the command on today's data and fails unless it exits 0, writes both files and prints one "profile:" line per problem
    source: FR7.1
  - id: BR3.3
    statement: >-
      The publish run refuses to start while there is any problem, naming each one, before it reads the token or calls GitHub
    category: policy
    applies_to: [PublishReport]
    trigger: >-
      publish
    logic: >-
      IF the render has one or more problems THEN print "profile: refusing to publish: <n> problem(s)" and one line per problem, write the same to the summary page with "Nothing changed.", and exit 1. The token is not read and the GitHubClient is not called
    violation: >-
      a fake-client test with one draft fails unless the run exits 1, names the draft, and the fake recorded zero calls
    source: FR7.4, FR7.1
  - id: BR3.4
    statement: >-
      A loader failure stops render and publish with the loader's own message
    category: validation
    applies_to: [RenderResult]
    trigger: >-
      render and publish
    logic: >-
      IF the brand data loader throws (invalid YAML, schema, email form, photo) or the writing loader throws a WritingError THEN print "profile: " followed by that message, write nothing, call nothing, exit 1
    violation: >-
      a test with an invalid brand fixture fails unless the command exits 1, out/github is unchanged and the message names the brand data field
    source: FR7.4

  # BR4: token preflight, before any change (FR7.4, NFR5, Q1 A)
  - id: BR4.1
    statement: >-
      Publish runs only inside GitHub Actions on main; anywhere else it stops before reading the token
    category: authorization
    applies_to: [PreflightResult]
    trigger: >-
      publish
    logic: >-
      IF GITHUB_ACTIONS is not 'true' THEN stop with "Stopped before any change: publish runs only in the profile workflow on GitHub Actions; use bun run profile to preview". IF GITHUB_REF is not 'refs/heads/main' THEN stop with "Stopped before any change: publish runs only on main (this run is on <ref>)"
    violation: >-
      a test with GITHUB_ACTIONS unset, and one with GITHUB_REF 'refs/heads/x', each fail unless the run exits 1 with that message and the fake recorded zero calls
    source: FR7.3, NFR5
  - id: BR4.2
    statement: >-
      The token is read only from the PROFILE_TOKEN environment variable of the publish step, which comes from the 'profile' Environment's secret (BR8.4); a missing or empty token stops the run naming the secret
    category: authorization
    applies_to: [PreflightResult]
    trigger: >-
      publish
    logic: >-
      IF PROFILE_TOKEN is unset or blank THEN stop with "Stopped before any change: PROFILE_TOKEN is not set. Add it as a secret of the 'profile' environment in <GITHUB_REPOSITORY>'s settings"
    violation: >-
      a test with no PROFILE_TOKEN fails unless the run exits 1 with that message and the fake recorded zero calls
    source: FR7.4, NFR5
  - id: BR4.3
    statement: >-
      The token must belong to the profile's own account
    category: authorization
    applies_to: [PreflightResult]
    trigger: >-
      publish
    logic: >-
      read the authenticated user. IF GitHub answers 401 THEN stop with "PROFILE_TOKEN was refused by GitHub (401): it is wrong or has expired". IF the login is not profile.handle (compared case-insensitively) THEN stop with "PROFILE_TOKEN belongs to <login>, not <handle>"
    violation: >-
      fake-client tests answering 401, and answering login 'someone-else', each fail unless the run stops with that message and no write was recorded
    source: FR7.4
  - id: BR4.4
    statement: >-
      The token must be able to read and push to the profile repository, proven without writing
    category: authorization
    applies_to: [PreflightResult]
    trigger: >-
      publish
    logic: >-
      the repository name is always built as '<handle>/<handle>' from profile.handle, never typed. Read that repository. IF it is not found or not readable THEN stop with "PROFILE_TOKEN cannot read <handle>/<handle>: give it access to that repository with Contents set to Read and write". THEN run the push check (canPush). It asks GitHub's git service for the push advertisement, the first request 'git push' makes before it sends anything - GET https://github.com/<handle>/<handle>.git/info/refs?service=git-receive-pack, with HTTP Basic authentication whose user name is 'x-access-token' and whose password is the token, sending no body. GitHub authorises it against the token's own Contents permission, not the account's role. Status 200 means yes. Status 401, 403 or 404 means no, and the run stops with "PROFILE_TOKEN cannot push to <handle>/<handle>: set its Contents permission to Read and write". Any other status, a network error or a timeout is github-unavailable (BR4.7). The check changes nothing
    violation: >-
      fake-client tests answering the repository as not found, and canPush as false, each fail unless the run stops with the matching message and no write was recorded; adapter tests with a stubbed fetch fail unless the push check requests exactly that URL with that Basic authentication and maps 200 to yes, 401, 403 and 404 to no, and 500 and a network error to github-unavailable; a test with handle 'some-one' fails unless every repository request names 'some-one/some-one'. Build and Test must also run publish once against real GitHub with a token that has Contents read only, and that run is required: it passes only when the run stops at the push check with nothing changed
    source: FR7.4, NFR5
  - id: BR4.5
    statement: >-
      The token must be able to update the profile, proven by sending the current values back unchanged
    category: authorization
    applies_to: [PreflightResult]
    trigger: >-
      publish
    logic: >-
      read the current name, bio and website. Send back, in one profile update, only those of the three that are not null, with exactly the values read. IF all three are null THEN send name as empty text, which GitHub stores as no name, the state it already had. IF GitHub refuses (403 or 404) THEN stop with "PROFILE_TOKEN cannot update the profile: set its account permission Profile to Read and write". IF GitHub answers with values different from those read, null and empty text counting as equal, THEN stop with "the profile probe changed a value; check the profile by hand"
    violation: >-
      a fake-client test refusing the update fails unless the run stops with that message and no README write was recorded; a test where the fake user has bio null fails unless the probe body holds name and blog only, with the values the fake returned; a test where all three are null fails unless the probe body is exactly name set to empty text; a test whose fake answers the probe with a changed bio fails unless the run stops with the probe message. Build and Test must also run publish once against real GitHub with a token lacking Profile write; it passes only when the run stops at the probe with nothing changed
    source: FR7.4
  - id: BR4.6
    statement: >-
      The checks run in this order, and the first failure stops the run with nothing changed - environment and branch, token present, account, repository, push, profile probe
    category: policy
    applies_to: [PreflightResult]
    trigger: >-
      publish
    logic: >-
      run BR4.1, BR4.2, BR4.3, BR4.4, BR4.5 in that order; on the first failure print "Stopped before any change: <message>", write it to the summary page and exit 1. Only when all pass does the compare start
    violation: >-
      a fake-client test failing each check in turn fails if any later check, any README write or any field change is recorded after the failure
    source: FR7.4
  - id: BR4.7
    statement: >-
      A GitHub outage or network error during preflight stops the run as "GitHub did not answer"; nothing retries automatically, because re-running is safe
    category: policy
    applies_to: [PreflightResult]
    trigger: >-
      publish
    logic: >-
      IF a preflight call fails with a network error, a timeout or a 5xx status THEN stop with "Stopped before any change: GitHub did not answer (<status or error>); run the workflow again". Every call has a time limit of 30 seconds
    violation: >-
      a fake-client test answering 503 to the repository read fails unless the run stops with that message and recorded no write
    source: FR7.4

  # BR5: compare, then write (FR7.4, Q2 A)
  - id: BR5.1
    statement: >-
      The README is compared byte for byte with the root README.md of the profile repository, and written only when it differs
    category: calculation
    applies_to: [PublishPlan, ProfileReadme]
    trigger: >-
      publish
    logic: >-
      read README.md from the default branch and decode it to text. IF it is absent THEN plan create. IF its bytes differ from the rendered README THEN plan update. IF equal THEN plan same and write nothing
    violation: >-
      fake-client tests with an equal README, a README differing by one character, and no README fail unless the plan is same, update and create, and only update and create record a write
    source: FR7.4
  - id: BR5.2
    statement: >-
      A README write is one commit on the profile repository's default branch, with the message "Update profile from brand@<short commit>", tied to the blob it compared against
    category: constraint
    applies_to: [ProfileReadme]
    trigger: >-
      publish
    logic: >-
      write README.md in one commit on defaultBranch with that message, sending readmeSha when the file existed, so GitHub refuses the write if the file changed after the compare. The commit's author and committer are both set explicitly to the profile's login as name and the GitHub noreply address built from the user id and login read in preflight (the form '<id>+<login>' at 'users.noreply.github.com', as GitHub documents it). The email in brand data is never sent to GitHub, in any form
    violation: >-
      a fake-client test fails unless exactly one write is recorded, on the default branch, with the exact message, the sha the fake returned, and author and committer both equal to the login and its noreply address; a test fails if any recorded request holds the brand data email in either form
    source: FR7.4
  - id: BR5.3
    statement: >-
      Each field is compared with GitHub's current value and only the differing fields are sent, in one update
    category: calculation
    applies_to: [PublishPlan, ProfileFields]
    trigger: >-
      publish
    logic: >-
      compare name, bio and website exactly (GitHub's null read as empty text). IF one or more differ THEN send one profile update with only those fields. IF none differ THEN send nothing
    violation: >-
      a fake-client test where only bio differs fails unless one update is recorded holding only bio; a test with no difference fails if any update after the preflight probe is recorded
    source: FR7.2, FR7.4
  - id: BR5.4
    statement: >-
      The short commit is the first seven characters of the build commit of the checkout being published
    category: calculation
    applies_to: [ProfileReadme]
    trigger: >-
      publish
    logic: >-
      shortCommit = the first 7 characters of resolveBuildCommit(environment) (GITHUB_SHA in Actions, U1's resolver). It is used only in the commit message (BR1.1)
    violation: >-
      a test with GITHUB_SHA 'abcdef1234...' fails unless the message is "Update profile from brand@abcdef1"
    source: FR7.4
  - id: BR5.5
    statement: >-
      When neither the README nor any field differs, the run changes nothing and reports "Nothing changed"
    category: policy
    applies_to: [PublishReport]
    trigger: >-
      publish
    logic: >-
      IF the plan is readme same AND no field changes THEN make no write, print and summarise "Nothing changed: README unchanged, name unchanged, bio unchanged, website unchanged", exit 0
    violation: >-
      a fake-client test where GitHub already matches fails unless the only update recorded is the preflight probe, no README write is recorded, and the report starts "Nothing changed"
    source: FR7.4

  # BR6: order of writes and reports (FR7.4, Q7 A, Q8 A)
  - id: BR6.1
    statement: >-
      The README is written first, then the fields
    category: policy
    applies_to: [PublishReport]
    trigger: >-
      publish
    logic: >-
      after a passing preflight, run the README compare and write, then the fields compare and write
    violation: >-
      a fake-client test where both differ fails unless the README write is recorded before the field update
    source: FR7.4
  - id: BR6.2
    statement: >-
      If the README write fails, the run reads the README again to find out what happened; the fields are not tried, and it reports nothing changed only when it can tell
    category: policy
    applies_to: [PublishReport]
    trigger: >-
      publish
    logic: >-
      IF the README write fails (any error, a 409 for a changed file included, a timeout or a lost connection) THEN read README.md once more. IF it equals the rendered README THEN the write did land - the README counts as changed and the run goes on to the fields as normal. IF its blob id is still the one compared (or it is still absent) THEN report "Nothing changed: README update failed: <error>. Fields not tried." IF it holds something else, or the re-read itself fails THEN report "Outcome unknown: README update failed: <error>, and GitHub did not confirm the file. Check README.md in <handle>/<handle> by hand, then run the workflow again. Fields not tried." In both failure cases do not compare or send the fields, and exit 1
    violation: >-
      fake-client tests where the write fails and the re-read returns the old blob, the rendered text, a third text, and an error fail unless the outcomes are nothing changed, changed (fields then compared), outcome unknown and outcome unknown; in the failure cases no field update after the probe may be recorded
    source: FR7.4
  - id: BR6.3
    statement: >-
      If the fields fail, the run reports which part succeeded and fails
    category: policy
    applies_to: [PublishReport]
    trigger: >-
      publish
    logic: >-
      IF the field update fails after the README was changed THEN report "README updated, fields not updated: <error>. Run the workflow again to finish." IF it fails after the README was unchanged THEN report "Nothing changed: README unchanged, fields not updated: <error>". Exit 1 in both cases
    violation: >-
      fake-client tests failing the field update with the README changed, and with it unchanged, each fail unless the report holds the matching line and the exit code is 1
    source: FR7.4
  - id: BR6.4
    statement: >-
      A successful run reports each part as changed or unchanged
    category: policy
    applies_to: [PublishReport]
    trigger: >-
      publish
    logic: >-
      IF at least one part changed and nothing failed THEN report "Profile updated: README <changed|unchanged>, name <changed|unchanged>, bio <changed|unchanged>, website <changed|unchanged>", plus the commit line "README commit: Update profile from brand@<short>" when the README changed, and exit 0
    violation: >-
      a fake-client test where the README and the bio differ fails unless the report reads "Profile updated: README changed, name unchanged, bio changed, website unchanged"
    source: FR7.4
  - id: BR6.5
    statement: >-
      Every outcome is written to the run's summary page as well as the log
    category: policy
    applies_to: [PublishReport]
    trigger: >-
      publish
    logic: >-
      the report lines (refused, stopped, nothing changed, updated, partial failure) are appended to the file named by GITHUB_STEP_SUMMARY under the heading "GitHub profile publish", in the same words as the log
    violation: >-
      a test with GITHUB_STEP_SUMMARY set to a temporary file fails unless the file holds the heading and the same report lines, for a refused, a stopped and an updated run
    source: FR7.4
  - id: BR6.6
    statement: >-
      An error message names the operation, GitHub's status and GitHub's message, and nothing else from the request
    category: constraint
    applies_to: [PublishReport, GitHubClient]
    trigger: >-
      publish
    logic: >-
      an error reads "<operation>: GitHub answered <status> <message>", for example "README write: GitHub answered 409 README.md does not match <sha>". Request headers, the Authorization value and request bodies are never included
    violation: >-
      a fake-client test whose fake error carries the token in its headers fails if the token text appears in any printed line or in the summary file
    source: FR7.4, NFR5

  # BR7: render-only command and staleness (Q6 A, ADR-007)
  - id: BR7.1
    statement: >-
      bun run profile renders the README and the fields to out/github/README.md and out/github/fields.json, with no token and no network
    category: constraint
    applies_to: [RenderResult]
    trigger: >-
      render
    logic: >-
      the command loads brand data and writing, renders, and writes both files (creating out/github when missing). It does not read PROFILE_TOKEN or any other secret, and its modules may not import a network module or use fetch (the same lint ban as the receipts command). src/lib/github may import only src/lib/brand, src/lib/writing and, from the receipts library, src/lib/receipts/commit.ts (for resolveBuildCommit, BR5.4); the import lint allows exactly that one receipts module and refuses the rest of src/lib/receipts and all of src/lib/site
    violation: >-
      a test runs it with PROFILE_TOKEN unset and fails unless both files are written; the lint configuration fails on a network import in the render modules, and on an import of any receipts module other than commit.ts or of any site module from src/lib/github
    source: FR7.1, NFR5
  - id: BR7.2
    statement: >-
      fields.json is the three fields as pretty JSON - two-space indent, keys name, bio, website in that order, one trailing newline
    category: constraint
    applies_to: [ProfileFields]
    trigger: >-
      render
    logic: >-
      write JSON of { name, bio, website } with two-space indent and a final LF; draft values are written as stored, so the file shows what would be sent
    violation: >-
      a golden-file test fails on any difference in keys, order, indent or newline
    source: FR7.2
  - id: BR7.3
    statement: >-
      bun run check fails while the committed out/github files differ from a fresh render
    category: validation
    applies_to: [ProfileReadme, ProfileFields]
    trigger: >-
      check
    logic: >-
      a profile:check step in bun run check renders in memory and compares with the two committed files, after reading CR LF as LF. IF a file is missing or differs THEN print "profile: out/github/<file> is out of date; run bun run profile and commit it" and exit 1. Problems are printed as warnings and do not fail the check
    violation: >-
      a test with a stale committed README, and one with a missing fields.json, each fail unless profile:check exits 1 naming the file; a test with matching files and drafts fails unless it exits 0
    source: FR1.2, FR7.1
  - id: BR7.4
    statement: >-
      Publish sends the render of the same checkout that bun run check has just passed
    category: policy
    applies_to: [RenderResult]
    trigger: >-
      publish
    logic: >-
      the workflow runs bun run check and then publish in the same job and checkout; publish renders again in memory from those files. Because profile:check passed, that render equals the committed out/github files
    violation: >-
      the workflow test (BR8.3) fails if publish runs in a different job, before check, or after a new checkout
    source: FR7.3, FR1.2

  # BR8: the profile workflow and the secret (FR7.3, NFR5, Q7 A)
  - id: BR8.1
    statement: >-
      profile.yml starts only when Oskari starts it by hand, with no inputs
    category: authorization
    applies_to: [profile.yml]
    trigger: >-
      workflow
    logic: >-
      its only trigger is workflow_dispatch with no inputs; it has no push, pull_request, schedule or workflow_run trigger. No other workflow calls publish
    violation: >-
      a test parses .github/workflows/*.yml and fails unless profile.yml's triggers are exactly workflow_dispatch with no inputs and no other workflow mentions the publish script or PROFILE_TOKEN
    source: FR7.3
  - id: BR8.2
    statement: >-
      The workflow refuses to run on any branch but main
    category: authorization
    applies_to: [profile.yml]
    trigger: >-
      workflow
    logic: >-
      the job uses the GitHub Environment 'profile', whose deployment branches are limited to main, so GitHub itself refuses to start the job on another branch and never hands it the secret there. The first step also fails with "profile: runs only on main (this run is on <ref>)" unless github.ref is refs/heads/main, and publish checks the same again (BR4.1)
    violation: >-
      the workflow test fails unless the job names environment 'profile' and the guard is the first step; BR4.1's test covers the script side; the Environment's branch limit is set by hand (functional-spec "Setting up the token") and confirmed in Build and Test by starting the workflow on a branch other than main, which must not run the publish step
    source: FR7.3
  - id: BR8.3
    statement: >-
      The job runs in this order - main guard, checkout, set up Node and Bun, install with the frozen lockfile, bun run check, publish
    category: constraint
    applies_to: [profile.yml]
    trigger: >-
      workflow
    logic: >-
      one job; checkout with persist-credentials false; the same pinned action versions as check.yml; publish is the last step and runs only when bun run check passed
    violation: >-
      the workflow test fails on any other step order, a second job, or a checkout that keeps credentials
    source: FR7.3
  - id: BR8.4
    statement: >-
      Only the publish step can read PROFILE_TOKEN, and the workflow has the least permissions
    category: authorization
    applies_to: [profile.yml]
    trigger: >-
      workflow
    logic: >-
      PROFILE_TOKEN is a secret of the 'profile' Environment only, never a repository secret, so no other workflow or job can read it. Inside the job it is passed as an environment variable on the publish step only, never at workflow or job level and never to the check step. The workflow's GITHUB_TOKEN permissions are contents read and nothing else. The job has a concurrency group 'profile' that never cancels a run in progress, and a timeout of 15 minutes
    violation: >-
      the workflow test fails if PROFILE_TOKEN appears anywhere but the publish step's env, if the job does not use environment 'profile', if permissions grant anything beyond contents read, or if the concurrency group is missing or cancels in progress
    source: NFR5, FR7.3
  - id: BR8.5
    statement: >-
      No secret is ever logged, written to a file or committed
    category: constraint
    applies_to: [GitHubClient, PublishReport, out/github]
    trigger: >-
      render, check and publish
    logic: >-
      the token is held only in memory by the GitHubClient adapter; it is never printed, never put in an error, the summary page, out/github or any other file. out/github holds only rendered content. The project rule "NEVER commit the GitHub token or any other secret" applies to every file this Unit writes
    violation: >-
      BR6.6's test covers printed lines and the summary; a test scans the rendered files of every fixture and fails if they contain the fake token or a token-shaped string ('github_pat_', 'ghp_')
    source: NFR5
```

## Rules summary

| ID | Rule | On violation |
|---|---|---|
| BR1.1 | README is a pure, deterministic render; no date, commit or count | test fails |
| BR1.2 | Block order and Home headings | golden test fails |
| BR1.3 | Method lines from the two guides: method title, guide title link, gist | missing guide is a problem |
| BR1.4 | Four claims: label, statement, link; no numbers in the visible text | test fails |
| BR1.5 | Current role, then now line, from brand data | test fails |
| BR1.6 | Latest three in Home's order; drafts listed but are problems | test fails |
| BR1.7 | Email only in the (at) form, never a link | test fails |
| BR1.8 | Absolute links from links.site, which must be an origin | site-address problem |
| BR1.9 | Draft link targets drawn as plain text | test fails |
| BR1.10 | Values escaped (inline, line-start and bare URLs), one line each | test fails |
| BR1.11 | UTF-8, LF, one trailing newline | test fails |
| BR1.12 | Method titles from the METHOD_TITLES constant Home uses | test or lint fails |
| BR2.1 | name, bio, website from brand data | test fails |
| BR2.2 | Location never read, sent or written | test fails |
| BR2.3 | Stored field values must equal the rendered ones | field reported failed |
| BR3.1 | Problems: used drafts, site address, missing guide, draft pieces | listed |
| BR3.2 | Render warns and still writes | exit 0 |
| BR3.3 | Publish refuses on any problem, before the token or GitHub | exit 1, nothing changed |
| BR3.4 | Loader failure stops render and publish | exit 1 |
| BR4.1 | Publish only in Actions on main | stopped |
| BR4.2 | PROFILE_TOKEN present | stopped, names the secret |
| BR4.3 | Token valid and owned by the profile's account | stopped |
| BR4.4 | Repository <handle>/<handle> readable and pushable, by the push advertisement | stopped, names Contents |
| BR4.5 | Same-values profile probe, non-null keys only | stopped, names Profile |
| BR4.6 | Fixed check order; first failure stops with nothing changed | stopped |
| BR4.7 | Outage stops; no automatic retry | stopped |
| BR5.1 | README compared byte for byte; written only on a difference | skip when same |
| BR5.2 | One commit, fixed message, tied to the compared blob, noreply author | write refused on change |
| BR5.3 | Only differing fields sent, in one update | skip when same |
| BR5.4 | Short commit is 7 characters of the build commit | test fails |
| BR5.5 | No difference: "Nothing changed" | exit 0 |
| BR6.1 | README first, then fields | test fails |
| BR6.2 | README failure: re-read; nothing changed or outcome unknown; fields not tried | exit 1 |
| BR6.3 | Field failure: says which part succeeded | exit 1 |
| BR6.4 | Success: each part changed or unchanged | exit 0 |
| BR6.5 | Report also on the run's summary page | test fails |
| BR6.6 | Errors name operation, status, message only | test fails |
| BR7.1 | bun run profile writes two files, no token, no network | test or lint fails |
| BR7.2 | fields.json format | golden test fails |
| BR7.3 | bun run check fails on stale out/github files | check fails |
| BR7.4 | Publish sends the render of the checked checkout | workflow test fails |
| BR8.1 | profile.yml: workflow_dispatch only, no inputs | workflow test fails |
| BR8.2 | main only, through the profile Environment | run fails at the guard |
| BR8.3 | Fixed step order, one job | workflow test fails |
| BR8.4 | PROFILE_TOKEN is a profile Environment secret, only the publish step gets it; contents read | workflow test fails |
| BR8.5 | No secret logged, written or committed | test fails |
