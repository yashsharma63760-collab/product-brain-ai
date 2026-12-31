# Product Brain AI

[Open the live workspace](https://product-brain-ai.lastbrink2048.chatgpt.site/) · [Try the sample CSV](sample.csv) · [Read the evaluation plan](VALIDATION.md)

**Which problem should we investigate first, and what would change our decision?** Product Brain helps a product manager compare feature requests with reports of blocked work. Every score links back to the comments that produced it. Review the evidence, test assumptions about effort and decide what goes on the roadmap.

React · JavaScript · TF-IDF · Multinomial naïve Bayes · Local processing

## A one-minute walkthrough

The initial session uses 30 synthetic comments across three customer segments and an illustrative roadmap.

| Ranking policy | First theme | Calculation |
| --- | --- | --- |
| Volume | Dark mode | 9 comments |
| Balanced | Dashboard speed | 7 comments + 2 × 3 flags = 13 |
| Blockers first | Export issues | 4 comments + 5 × 4 flags = 24 |

1. On **Overview**, compare the three policies, then go back to Balanced.
2. Open **Review evidence**. Edit F-104 and remove its blocker flag as a hypothetical review disagreement. The dashboard score drops to 11. Export issues takes the lead with 12.
3. Open a theme and choose **Plan & effort**. Record an experiment, a success metric and relative effort. Changing the ranking never moves a roadmap card automatically.
4. Choose **Import CSV** to test your own data. Open **Feedback** to search, filter and correct uncertain assignments. **Export brief** creates a text report with source IDs. Including verbatim comments is optional.

## Development

Use Node.js 24 and npm. A clean checkout needs no API keys, model downloads or database setup.

```sh
npm ci
npm test
npm run build
npm start
```

The local server listens at http://127.0.0.1:4173. The build produces a self-contained dist/index.html for static hosting. Open that file directly for an offline demo. A Vercel configuration is included for independent deployments.

## Input

Use UTF-8, comma separators, a header, and quotes around fields containing commas or line breaks. Maximum 2,000 comments and 3 MB per batch.

| Column | Use |
| --- | --- |
| feedback_text | Required. Also accepts text, review, comment or feedback. Up to 2,500 characters. |
| feedback_id | Optional stable ID. Defaults to a row number. |
| segment | Optional group, such as Pro or Enterprise. Defaults to Unspecified. |
| date | Optional ISO calendar date (YYYY-MM-DD). Undated comments count in scores but do not appear on the timeline. |

## Decision model

- **Deduplication.** The first match for normalized comment text, segment and date is kept. Identical comments from different people can collapse. Counts represent retained comments, not unique customers.
- **Themes.** The first matching English keyword rule assigns one theme. Other comments use normalized TF-IDF vectors and greedy cosine clustering around the first document in each group. Two shared terms and similarity of at least 0.27 are required. Singletons wait for human review. Grouping is order-sensitive.
- **Intent.** A multinomial naïve Bayes classifier uses 72 synthetic examples, equal class priors and Laplace smoothing. It abstains on unknown vocabulary or a log-score margin under 0.48. These labels support filtering only. Reviewing a label does not retrain the model.
- **Blockers.** A separate English phrase heuristic flags possible blockers. Negation, sarcasm, praise and multi-issue comments require review. The score counts every assigned comment, including praise, as a mention. Assign off-topic records to Needs review to exclude them.
- **Priority.** Points equal (mentions + bonus × flagged mentions) / relative effort. Bonus is 0, 2 or 5. Effort defaults to 1. Ties use mention count then alphabetical order. A counterfactual checks whether changing one flag can reverse a strict lead between the top two. Rankings include all roadmap stages.
- **Roadmap.** Plans and effort apply to a theme across all segments. Initial experiments and metrics are editable templates. Scores express a prioritization policy. They do not estimate revenue or causality.

## Architecture

| Module | Responsibility |
| --- | --- |
| src/analysis.js | CSV validation, grouping, ranking and sensitivity |
| src/intent.js | Local intent training and inference |
| src/decisions.js | Experiment templates, dated aggregation and decision briefs |
| src/workspace.js | Review edits and snapshot validation |
| src/main.jsx | Session state and navigation |
| src/Overview.jsx, src/Review.jsx, src/Import.jsx, src/ui.jsx | Presentation and interaction |
| tests/ | Deterministic analysis and workspace tests |

## Data handling

The app processes CSV content in the browser and makes no application requests to an external AI service. By default a refresh starts a new sample session. Save a snapshot through the drive icon if you need to return later, then use **Load copy** in the same browser on the same origin. There is one unencrypted local snapshot per origin. Avoid shared devices and remove identifying data before importing or sharing. No account sync or multi-user backend is included.

Third-party notices are included in the generated HTML.
