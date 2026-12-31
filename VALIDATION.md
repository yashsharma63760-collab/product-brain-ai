# Evaluation and release checks

## Checks anyone can reproduce

Run npm test for parser, deduplication, ranking, decision sensitivity, label correction, timeline, snapshot, intent and export cases. Run npm run build and open the resulting HTML.

| Manual case | Expected result |
| --- | --- |
| Compare Volume / Balanced / Blockers first | Dark mode / Dashboard speed / Export issues |
| Import a CSV with missing headers | Useful error and no replacement of the current dataset |
| Paste two failed refunds and one dark theme request | Billing scores six when both failures are flagged |
| Move Billing to Now and set effort to eight | Billing remains in Now, dark mode leads by 0.25 |
| Remove a blocker flag | Updated score and unchanged original quote |
| Save a snapshot and reload | The home page appears first. Load copy restores the saved plan. |
| Export with original comments off | IDs included, raw comment list omitted |

## Measuring customer value

Unit tests check intended behavior. They do not establish real-world model accuracy or time savings. No customer pilot results are claimed.

1. With permission, obtain de-identified records from a product team. Remove contact details. Group near duplicates before separating development and test data by account or time.
2. Have two reviewers label the main theme, intent and whether the text describes a task the customer could not finish. Record agreement and adjudicate differences. Freeze the test set.
3. Report blocker precision, recall and F1. Report macro F1 for intent with abstentions counted as misses, plus prediction coverage. Compare grouping against keyword-only classification using pairwise F1, treating unmatched items as separate singletons.
4. Compare prioritization against a spreadsheet on two similar batches. Alternate tool order across practitioners. Record time to a top-three decision, the number of supporting quotes verified and why reviewers overrode the initial ranking.
5. Choose an experiment before shipping a fix. Track its task-specific outcome and batch size. Keep this separate from model evaluation and the priority score.

## Additional release checks

- On the landing page switch from Volume to Balanced before opening the sample. Preview a 2× dashboard estimate. Export issues should take the lead with 12 points. Discard and confirm Dashboard speed remains at 13.
- Ask “Show Enterprise blockers”. Check that all displayed source rows have the Enterprise segment. A query for a topic absent from the comments should return no evidence.
- Import a file containing only praise. The feedback inbox retains every distinct comment and the open ranking is empty.
- Choose an open theme in Reports. Check that a PRD contains source IDs and a measurable proposal. Use print preview to inspect page breaks on the target browser.
- If the browser already supports a downloaded local language model, try the optional summary. Check each assertion against its cited comment. Core retrieval must continue to work when the local model is unavailable.
