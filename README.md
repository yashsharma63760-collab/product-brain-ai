# Product Brain AI

[Open the live workspace](https://product-brain-ai.lastbrink2048.chatgpt.site/) · [Try the sample CSV](sample.csv) · [Evaluation plan](VALIDATION.md) · [Pilot and launch plan](MARKET.md)

**Which problem should we investigate first, and what would change our decision?** Product Brain helps a product manager compare feature requests with reports of blocked work. Every score links back to the comments that produced it. Review the evidence, test assumptions about effort and decide what goes on the roadmap.

React · JavaScript · TF-IDF · Multinomial naïve Bayes · BM25 · In-browser processing

## A one-minute walkthrough

Try the three ranking policies on the home page and choose **Explore sample data**. The demo uses 30 synthetic comments across three customer segments and an illustrative roadmap.

| Ranking policy | First theme | Calculation |
| --- | --- | --- |
| Volume | Dark mode | 9 comments |
| Balanced | Dashboard speed | 7 comments + 2 × 3 flags = 13 |
| Blockers first | Export issues | 4 comments + 5 × 4 flags = 24 |

1. On **Overview**, select Balanced and open **Ask Product Brain**. Try “Show Enterprise blockers”. Select Review beside a quote to inspect its original row.
2. Open **Test a decision**. Set Dashboard speed to 2× effort. Its score drops to 6.5 and export issues leads with 12. Discard to keep the original assumptions.
3. Open **Review evidence** and choose **Plan & effort**. Record an experiment, a success metric and relative effort. Moving a card to Done removes it from open priorities. Return to the roadmap to reopen it.
4. Open **Reports**. Choose a PRD or the executive brief, edit the draft, and download text or use the browser print dialog to save a PDF.
5. Import a team's CSV. Use **Feedback** to correct the suggested labels and **Overview** to compare segments. Open weekly trends when two recent periods contain dated feedback and a potential blocker.

## Plan a sprint

Open **Ask Product Brain** and enter “Mere paas 3 developers aur 15 din hain” or choose **Plan a sprint**. The planner reads numbers and common English, Hindi and Hinglish time and team phrases. Confirm the working days and reserve. The initial 20% reserve leaves 36 developer-days. The synthetic demo uses 34 across dashboard speed, exports, dark mode and onboarding.

Edit the provisional estimates before using a proposal. An exact 0/1 knapsack algorithm maximizes scored comments plus the active blocker bonus for each flag. Each theme consumes its estimated developer-days once. The model assumes divisible team capacity and independent themes. Check dependencies, skills, previous commitments and sequencing yourself. The optional on-device model can critique a small sample of the proposal on compatible browsers. Its output never changes the plan.

**Add to Now** moves chosen themes across segments and leaves other cards in place. Save a snapshot for the roadmap. Sprint inputs last only in this session. Export the brief with source IDs or map the ticket CSV columns manually in Jira. There is no direct Jira connection.

Choose **Import feedback → Business demo** for synthetic INR examples. In your own CSV, an optional pseudonymous account_id identifies distinct accounts. Use one consistent nonnegative mrr amount per account and currency per dataset. The business panel sums monthly revenue once per represented account, counts supplied competitor labels and surfaces possible cancellation phrases for review. It cannot predict churn or recovered revenue. Exported plans can contain business totals and IDs.

## Cloud and team review

The public demo works without an account. The hosted version offers optional ChatGPT sign-in via the hosting gateway. Save a device copy before sign-in because navigation resets in-memory work. Open **Team** to back up one workspace privately or start a 24-hour vote. A team review shares up to five editable labels and counts. Check for confidential text before sharing. A signed-in reviewer with the code can choose one option, change or withdraw their vote, and view totals refreshed every ten seconds. Only the owner can close a room. Closing deletes its votes. Expired rooms become inaccessible and are removed on replacement.

**Feedback → edit a comment → Related feedback** uses 738 English words from wink-embeddings-sg-100d 1.1.0 (Stanford GloVe). The subset in src/vectors.json includes license and attribution. Each vector is quantized using its absolute maximum and stored as 100 offset bytes. The app centers and normalizes these vectors, averages known terms and shows up to three suggestions with cosine similarity of at least 0.38. This exploratory threshold is uncalibrated. Opposite intents may be close, and unfamiliar words may have no match. Theme changes require an explicit save.

## Development

Use Node.js 24 and npm. A clean checkout needs no API keys, model downloads or database setup.

```sh
npm ci
npm test
npm run build
npm start
```

The local server listens at http://127.0.0.1:4173. The build produces a self-contained dist/index.html for static hosting. Open that file directly for an offline demo. Static Vercel and standalone builds support the local workflow only. For the hosted edition the build reads the site-specific .openai/hosting.json with a DB binding, bundles src/worker.js, and uses the SQL migration in drizzle. The gateway must enforce authenticated identity headers and strip client-supplied identity. Never expose this Worker behind a gateway that trusts user-supplied IDs.

## Input

Use UTF-8, comma separators, a header, and quotes around fields containing commas or line breaks. Maximum 2,000 comments and 3 MB per batch.

| Column | Use |
| --- | --- |
| feedback_text | Required. Also accepts text, review, comment or feedback. Up to 2,500 characters. |
| feedback_id | Optional stable ID. Defaults to a row number. |
| segment | Optional group, such as Pro or Enterprise. Defaults to Unspecified. |
| date | Optional ISO calendar date (YYYY-MM-DD). Undated comments count in scores but do not appear on the timeline. |

## Decision model

- **Deduplication.** The first match for normalized comment text, segment, date, account and competitor is kept. Identical comments from different people can collapse. Counts represent retained comments, not unique customers.
- **Themes.** English keyword rules and selected Hindi and Hinglish phrases assign one theme. A failure after “but” can take precedence over earlier praise. Other comments use normalized TF-IDF vectors and greedy cosine clustering around the first document in each group. Two shared terms and similarity of at least 0.27 are required. Singletons wait for human review. Grouping is order-sensitive.
- **Intent.** Specific request, recovery, praise and failure cues run first. The fallback multinomial naïve Bayes classifier uses 72 synthetic examples, equal class priors and Laplace smoothing. It abstains on unknown vocabulary or a log-score margin under 0.48. The inbox retains praise and resolved reports but they contribute zero points. Unclear intent counts when the row has a theme. Manual edits apply only to the current data.
- **Blockers.** Rules flag possible blocked tasks, including duplicate charges and some lost-order reports. Review flags for sarcasm, negation and mixed requests. Unmatched comments stay in Needs review until assigned to a theme.
- **Priority.** Points equal (scored comments + bonus × possible blockers) / relative effort. Bonus is 0, 2 or 5. Effort defaults to 1. Ties use comment count then alphabetical order. The scenario tool previews changes to the leading estimate and blocker bonus. Applying changes affects every segment.
- **Questions.** The query engine handles intent and segment filters, expands a small set of synonyms and ranks lexical matches with BM25. Counts use the matched set. Up to five original quotes accompany the answer. Priority questions use the actual scoring engine. Queries without evidence return an empty result. This tool cannot infer a root cause, unique customer count or revenue impact.
- **Optional summaries.** An on-device draft is offered only if the browser reports an available LanguageModel. The model gets the question and up to 500 characters per retrieved quote. Citation indices are checked for range. Read the sources to verify meaning. No cloud model or API key is required.
- **Trends.** Two seven-day windows end at the latest dated comment in the selected scope. The change is in percentage points of all dated comments in each window flagged for the theme. Small samples and incomplete weeks can mislead.
- **Roadmap.** Plans and effort apply to a theme across all segments. Initial experiments and metrics are editable templates. Scores express a prioritization policy. They do not estimate revenue or causality.

## Architecture

| Module | Responsibility |
| --- | --- |
| src/analysis.js | CSV validation, grouping, ranking and sensitivity |
| src/intent.js, src/signals.js | Intent training, classification and phrase rules |
| src/intelligence.js, src/Studio.jsx | Retrieval, scenarios, change detection, editable PRDs and home page |
| src/decisions.js | Experiment templates, dated aggregation and decision briefs |
| src/workspace.js | Review edits and snapshot validation |
| src/main.jsx | Session state and navigation |
| src/Overview.jsx, src/Review.jsx, src/Import.jsx, src/ui.jsx | Presentation and interaction |
| tests/ | Deterministic analysis and workspace tests |

## Data handling

The app processes CSV content in the browser and makes no application requests to an external AI service. Reloading returns to the home page. Unsaved changes and unexported report edits are temporary. Save a snapshot through the drive icon if you need to return later, then use **Load copy** in the same browser on the same origin. There is one unencrypted local snapshot per origin. Avoid shared devices and remove identifying data before importing or sharing. Cloud backup is a separate opt-in action on the hosted version. The private slot stores up to 1 MB of workspace data, including all segments and account fields, until deleted or replaced. Revisions guard against stale saves. Cloud backup and review rooms are independent.

Third-party notices are included in the generated HTML.
