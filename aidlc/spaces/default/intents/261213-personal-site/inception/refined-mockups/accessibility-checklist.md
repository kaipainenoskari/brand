# Accessibility checklist

Level (Q6 A): the basic good practice agreed in Rough Mockups (Q6) and NFR2, plus WCAG 2.1 AA contrast in both colour modes. This is not a full WCAG audit. Each item has a pass check that Build and Test can run or that Oskari can do by hand.

| # | Item | Where | Pass check | How checked |
|---|---|---|---|---|
| A1 | One h1 per page | All pages | Exactly one `h1` | Automatic, page scan |
| A2 | Heading levels do not skip | All pages | No h2 followed directly by h4 | Automatic |
| A3 | Landmarks | All pages | `header`, `nav` (labelled "Main"), `main#main`, `footer` present once each | Automatic |
| A4 | Skip link | All pages | First Tab shows "Skip to content"; Enter moves focus to `main` | By hand, keyboard |
| A5 | Visible focus | All links and disclosure summaries | Focus ring visible in both colour modes | By hand, keyboard |
| A6 | Keyboard reach | All pages | Every link and timeline step reachable and usable with Tab, Enter and Space only | By hand |
| A7 | Current page marked | Header | `aria-current="page"` on the current link | Automatic |
| A8 | Text contrast | All text in both modes | 4.5:1 or more | Automatic contrast check on the colour tokens |
| A9 | Control contrast | Focus ring, card borders that carry meaning | 3:1 or more | Automatic on tokens |
| A10 | Not colour alone | Finding outcomes, current link | Outcome shown as a word; current link underlined | By hand review |
| A11 | Image alt text | About photo | Non-empty `alt` | Automatic |
| A12 | Link text names its destination | Receipts, "See ..." links | No bare "click here" or "more" | By hand review |
| A13 | Count links make sense alone | ReceiptCard | Accessible name includes the count and "source record" | Automatic |
| A14 | Reduced motion | All pages | Nothing animates; disclosure toggles instantly | By hand, with the system setting on |
| A15 | Zoom and reflow | All pages | At 200% zoom and at 320 px width, no sideways scroll and no lost content | By hand |
| A16 | Touch targets | Header links, footer links | At least 44 by 44 px on phone | By hand at 375 px |
| A17 | Language set | All pages | `lang="en"` on `html` | Automatic |
| A18 | Dates readable | Notes, timeline | Dates in `time` elements with `datetime` | Automatic |
| A19 | Email reads clearly | Footer, About | Screen reader reads "at" in the parenthesis form | By hand, one screen reader pass |
| A20 | Code blocks scroll inside | Notes | A 120-character code line causes no page-level sideways scroll at 320 px; the block takes keyboard focus and is labelled "Code example" | Automatic width check plus by hand, keyboard |
| A21 | Findings section visible | Work | `#findings` exists and is visible without opening anything | Automatic |
| A22 (rev 2) | Diagrams have a text version | Home, Guides, Work | Every diagram `figure` is followed by a table or list with the same values | Automatic, values compared with the receipts |
| A23 (rev 2) | Diagrams described | All diagrams | Each SVG is `aria-hidden="true"` with no links inside; its `figure` has a `figcaption`; the text version follows | Automatic |
| A24 (rev 2) | Chart lines not by colour alone | LoopChart | The three lines differ by dash pattern and are labelled at their ends | By hand review |
| A25 (rev 2) | Diagram contrast | Diagrams | `--line` 3:1 or more on `--bg` in both modes | Automatic on tokens |
| A27 (rev 3) | Pause within 5 s | Live graph | Pause control visible and working with and without the script; the animation stops when checked | By hand, script on and off |
| A28 (rev 3) | Reduced motion still graph | Live graph | With reduced motion set, nothing moves and all nodes show lit | By hand, system setting on |
| A29 (rev 3) | Scrubber named | Live graph | Range input has a label and `aria-valuetext` with the step name | Automatic |
| A30 (rev 4) | Loop list equals graph | Live loop graph | The "Every loop" list holds one item per ring, with the same order, pass counts and links | Automatic, compared with the receipts |
| A33 (rev 5) | Laps match the record | Live loop graph | For each lap, the pass or fail, the cause (first, fix, Oskari's changes, reworked), the reviewer and the findings count equal the record; every dashed exit matches a failed last review; every "fix not recorded" matches a missing fix source | Automatic, compared with the receipts |
| A34 (rev 5) | Legend loop is understood | LoopLegend | With reduced motion, all labels and the full caption are visible. A first-time reader shown the homepage for 30 s can say what "problem found" and the gold pulse mean; this is checked with at least two people at Build and Test | Manual, with reduced motion on, plus a short check with readers |
| A32 (rev 5) | Gold only for a recorded decision by Oskari | Live loop graph | A gold approval only on rings marked done in the state file; a gold "Oskari's changes" lap only where the audit record holds his Request Changes for that step | Automatic, compared with the receipts |
| A31 (rev 3) | Works without script | Home, Work | With scripts off, replay, Pause and every link work | By hand |
| A26 (rev 2) | Diagrams reflow | Home, Work | No sideways scroll at 320 px; the agent graph stacks | By hand at 320 and 375 px |

The automatic items run in the single check command, as part of the smoke check decided in Build and Test. The by-hand items are done once before launch and again when a page's layout changes.
