# Where each number in `founder/numbers.json` comes from

_2026-12-10. Three kinds: the owner's own documents, public pages already cited in the repo,
and estimates (marked)._

| number | value | source | kind |
| --- | --- | --- | --- |
| Price | ₹149 a 30-day pass | `founder/idea.md` and `docs/APP_LAUNCH_PLAN.md` ("a clearly labeled, fixed 30-day ₹149 pass with manual renewal"); kept by `founder/pricing.md` | owner's plan |
| Gateway fee | 2% of the price = ₹2.98 | `docs/APP_LAUNCH_PLAN.md`: "an illustrative domestic gateway rate of 2% plus 18% GST on the processing fee", citing [Razorpay pricing](https://razorpay.com/pricing/). Not re-checked today; confirm on that page before selling | public page, not re-verified |
| GST on the gateway fee | 18% of ₹2.98 = ₹0.54 | same | same |
| Expected refunds | 20% x ₹149 = ₹29.80 | **estimate**: no refund data exists. Replace it with the first cohort's real refund rate | estimate |
| Firebase | ₹0 a month | Spark (free) plan, `docs/ACCOUNTS_AND_MARKET.md` and `AI_CONTEXTS/HANDOFF.md` (project on Spark). That doc says to re-read Firebase's pricing page before launch because quotas change | owner's setup |
| Hosting | ₹0 a month | GitHub releases for the desktop app (`e3c84a1` bundles releases) and Firebase Hosting free tier | owner's setup |
| Startup | ₹500 | the first-month discretionary cash ceiling in `founder/idea.md`. Nothing is committed against it yet | owner's budget |
| Volume | 5 passes a month from month 2 (0.167 a day) | **estimate**: a target of 100 new free players a month x the 5% buy rate of the 20-buyer re-test (`founder/panel-offer/results.md`). The 100-buyer panel gave 0% | estimate tied to the panel |
| Month 1 = December 2026 | 0 passes | the volunteer gate runs first; nothing is sold before it (board condition) | plan |

Not included, and why:

- **US$2.99 sales:** no payment route for buyers outside India is chosen yet (an open
  question in `founder/ops.md`), so there is no fee to model. The CFO numbers cover the India
  pass only.
- **Google Play fees:** the pass is sold by payment link, not in the app store.
- **Founder time, electricity, hardware:** the owner's existing resources; unpriced.
