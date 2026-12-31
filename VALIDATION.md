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
| Save a snapshot and reload | Demo appears first. Load copy restores the saved plan. |
| Export with original comments off | IDs included, raw comment list omitted |

## Measuring customer value

Unit tests check intended behavior. They do not establish real-world model accuracy or time savings. No customer pilot results are claimed.

1. With permission, obtain de-identified records from a product team. Remove contact details. Group near duplicates before separating development and test data by account or time.
2. Have two reviewers label the main theme, intent and whether the text describes a task the customer could not finish. Record agreement and adjudicate differences. Freeze the test set.
3. Report blocker precision, recall and F1. Report macro F1 for intent with abstentions counted as misses, plus prediction coverage. Compare grouping against keyword-only classification using pairwise F1, treating unmatched items as separate singletons.
4. Compare prioritization against a spreadsheet on two similar batches. Alternate tool order across practitioners. Record time to a top-three decision, the number of supporting quotes verified and why reviewers overrode the initial ranking.
5. Choose an experiment before shipping a fix. Track its task-specific outcome and batch size. Keep this separate from model evaluation and the priority score.
