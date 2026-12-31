# Product Brain AI · First five teams

**Which customer problem should get the next engineering slot?** Start with small SaaS teams that review roughly 50–200 support comments every week, have one person owning the roadmap and already export a spreadsheet. A weekly review gives us a quick way to learn whether the product earns a repeat visit.

## A demo people can check

Use the [live demo](https://product-brain-ai.lastbrink2048.chatgpt.site/). All 30 comments are synthetic. This is a reproducible example, not a customer result.

| Time | Show | What the audience learns |
| --- | --- | --- |
| 0–10s | Choose Volume | Nine requests put dark mode first. |
| 10–20s | Switch to Balanced and enter the sample | Three possible blockers bring dashboard speed to 13 points. |
| 20–30s | Ask “Show Enterprise blockers” | Read one original report and inspect its source ID. |
| 30–45s | Set dashboard effort to 2× in Test a decision | Export issues now leads. Discard to keep the original ranking. |
| 45–60s | Open Reports and select a PRD | Show the proposed test, success metric and source IDs a teammate can check. |

**Invitation draft**

> How do you choose between a popular feature and a bug that blocks fewer customers? I built Product Brain AI to test that trade-off. Would you try a 20-minute comparison with your usual spreadsheet? You can use a de-identified export in your own browser. I only need your timing and feedback on the decision.

## Four-week pilot

1. **Week 1 · Recruit and learn.** Invite five founders or product managers from SaaS communities, college alumni and startup networks. Follow each community's posting rules. Ask each person to walk through the last decision they made, the evidence they used and what changed their mind. Get permission before recording any observation. Keep raw customer data with the participant.
2. **Week 2 · Compare two workflows.** Prepare two similar, de-identified batches per team. Alternate which tool goes first. Have each participant choose three problems, check a quote per problem and name the next experiment. Ask a second person to review the two outputs without knowing which tool produced them. Record missing critical issues and incorrect quotes. Use the [validation protocol](VALIDATION.md) to evaluate labels separately.
3. **Week 3 · Measure repeat use.** Ask teams to try a fresh export during their next planning meeting. Record voluntary return, overrides, time to a decision and what they actually put on their roadmap. Ask what work still happens outside the product. Watch for repeated problems in the same step.
4. **Week 4 · Publish evidence.** With permission, share a short case study, sample sizes, median paired time change, disagreements and one example where a human corrected the tool. Post the synthetic walkthrough on the project README and share the case study in one relevant product community. Use one call to action, “Try your last week of feedback.”

## Decide what to build next

These are proposed pilot targets. No results have been collected.

| Signal | Target for the first five teams | Action if missed |
| --- | --- | --- |
| Activation | Four teams import and verify one quote in under five minutes without help | Fix CSV mapping and first-run instructions |
| Decision quality | Every selected priority has a traceable quote, with no missed confirmed critical blocker | Inspect missed examples and improve review cues before growing distribution |
| Time saved | Median paired reduction of at least 30% with comparable reviewer ratings | Observe the slowest step and simplify it |
| Repeat use | Three teams voluntarily use a second batch within 14 days | Investigate how decisions enter the team's planning meeting |
| Paid interest | Two teams ask for the same recurring workflow and agree to discuss a paid pilot | Keep the local tool free and continue interviewing |

Collect only consented, anonymous measurements. For each participant record the two batch sizes, minutes with each tool, verified quotes, missed blockers, reviewer preference and second use date. Compute time reduction for each pair as (spreadsheet minutes − app minutes) / spreadsheet minutes, then take the median. Report individual counts alongside the median. Five teams can identify usability problems but cannot establish a market-wide effect.

**Investment rule.** If teams regularly need the same import, prototype that connector first. If shared review is the bottleneck, scope permissions, deletion and retention controls before storing feedback on a server. Validate willingness to pay with a concrete offer for that recurring task. Keep the single-user analysis accessible without sign-up.
