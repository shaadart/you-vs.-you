# The numbers: You vs. You

_2026-12-10. The CFO's note first; below it, the tool's report, unedited except that the
tool prints "$" and every amount here is in rupees, so "$" was replaced with "₹". Inputs:
`founder/numbers.json`. Sources: `founder/cfo-sources.md`._

## The CFO's note

**Verdict: cheap to start, cheap to stop, and not yet a business.** Each ₹149 pass leaves
₹115.68 after the gateway fee and the expected refunds. Fixed costs are ₹0, so every pass
sold is profit and the most cash at risk is the ₹500 ceiling. What is missing is buyers: the
100-buyer panel bought 0 passes, and the 20-buyer re-test bought 1.

- **The margin:** contribution ₹115.68 a pass (78%). Break-even is 0 passes a day, because
  there are no fixed costs. Profit margin at plan: 78%.
- **The plan volume is a target, not a forecast:** 5 passes a month from January 2027. It
  is 100 new free players a month (marketing's goal is 100 by 2027-01-31; the ramp assumes that
  month repeats) times the re-test's 5% buy rate. Rupee and dollar passes count together
  toward the 5. Simulated buyers lean agreeable, so 5% is an upper bound. At that
  volume year 1 makes **₹6,375** operating profit on ₹8,211 revenue, **₹5,875** after the
  ₹500. The 100-buyer panel's own rate (0%) gives **₹0** revenue and a ₹500 loss, the
  only flagged case.
- **The line to watch: volume.** Price and costs barely move the result; volume moves it
  one for one. Price -10%: ₹5,554. Unit costs +15%: ₹6,100. Volume -20%: ₹5,100. Volume
  at 0: -₹500 (`--volume=0`).
- **Cash:** at most **₹500** before it pays for itself, inside the ceiling. At ₹115.68 a pass,
  5 paid passes earn the ₹500 back (4.3 needed). That is why the founding sale's success
  line in `founder/launch.md` is 5 paid passes.
- **The US$2.99 pass** (Gumroad, 10% + $0.50, same 20% refund estimate; scratch run of the
  same tool): contribution **$1.59 a pass (53%)**; 5 passes a month for 11 months gives **$88**
  operating profit on $165. Fees take far more of a $2.99 pass than of a ₹149 one; this is
  where a higher dollar price ($4.99 in the pricing test) matters.
- **What is not in these numbers:** founder hours (unpriced), electricity, and the owner's
  existing hardware and broadband. Any tax on the sale itself (GST on the ₹149, if the
  founder must register) is not modelled; revenue is shown before tax. Store fees are not
  included because the pass is sold by payment link, not in the Play Store.

### Three ways to improve the margin (each run in the tool)

1. **Cut refund claims from 20% to 10%** (make the first drill free, so people know what they
   pay for): contribution ₹115.68 to ₹130.58 a pass; year 1 ₹6,375 to ₹7,196.
2. **More passes, the only lever that matters:** 30 passes a month instead of 5
   (`--volume=6`) takes year 1 from ₹6,375 to ₹38,251. That needs roughly 600 new free
   players a month at the 5% rate, so this is a marketing problem.
3. **Price:** ₹199 (fees and refunds scaled) takes the contribution to ₹154.50 and year 1 to
   ₹8,514; ₹99 drops them to ₹76.86 and ₹4,236. The rupee price is untested, so pricing.md
   tests ₹99 against ₹149 first and leaves ₹199 alone.

### The board's money conditions

- [x] **A guarantee the CFO can afford.** At a 20% claim rate it costs ₹29.80 a pass and the
  pass still leaves 78%. At a 50% claim rate a pass would still leave about ₹71 (arithmetic
  from the same inputs: 149 - 3.52 - 74.50), so the guarantee cannot sink the business. It
  can only shrink a small number.
- [ ] **Sell the ₹149 pass to real buyers before building checkout.** Not met yet:
  `founder/launch.md` schedules it.
- [ ] **Plus rebuilt around one measurable outcome.** Done on paper in `founder/offer.md`;
  not measured.

An accountant should check registration, GST and invoicing for selling a digital pass from
India (and to buyers abroad) before the first payment is taken. This is not financial, tax
or legal advice.

---

# Unit economics: You vs. You: the 30-day pass, India first paid test. All money in INR.

Every number below comes from the input file. Nothing is looked up or guessed.

## One 30-day pass

| line | per 30-day pass |
| --- | ---: |
| Price | ₹149.00 |
| Payment gateway fee, 2% of ₹149 (illustrative rate from docs/APP_LAUNCH_PLAN.md, not a quote) | -₹2.98 |
| 18% GST on the gateway fee (same source) | -₹0.54 |
| Expected refunds under the money-back promise: 20% claim rate (estimate, no data) x ₹149 | -₹29.80 |
| **Contribution** (what each 30-day pass leaves to pay the fixed costs) | **₹115.68** (78%) |

## The margin that matters

Fixed costs: ₹0 a month (Firebase Spark plan (free tier; target ₹0, idea.md) ₹0, Hosting of releases and the web page (GitHub releases, Firebase Hosting free tier; target ₹0) ₹0).

- **Break-even: 0 30-day passs a day.** Below that you lose money every month.
- **Profit margin at your plan** (0 a day): **78%** of every sale, after every cost.

## Year 1, month by month

| month | 30-day passs a day | revenue | profit | cumulative (after ₹500 startup) |
| ---: | ---: | ---: | ---: | ---: |
| 1 | 0 | ₹0 | ₹0 | -₹500 |
| 2 | 0 | ₹746 | ₹580 | ₹80 |
| 3 | 0 | ₹746 | ₹580 | ₹659 |
| 4 | 0 | ₹746 | ₹580 | ₹1,239 |
| 5 | 0 | ₹746 | ₹580 | ₹1,818 |
| 6 | 0 | ₹746 | ₹580 | ₹2,398 |
| 7 | 0 | ₹746 | ₹580 | ₹2,977 |
| 8 | 0 | ₹746 | ₹580 | ₹3,557 |
| 9 | 0 | ₹746 | ₹580 | ₹4,136 |
| 10 | 0 | ₹746 | ₹580 | ₹4,716 |
| 11 | 0 | ₹746 | ₹580 | ₹5,296 |
| 12 | 0 | ₹746 | ₹580 | ₹5,875 |

- **Year 1 operating profit: ₹6,375** on ₹8,211 of revenue.
- After the ₹500 startup spend: ₹5,875.
- Startup money earned back: month 2.
- Cash you need before it pays for itself: **₹500**.

## What if

| scenario | margin at plan | break-even a day | year 1 profit |
| --- | ---: | ---: | ---: |
| Base plan | 78% | 0 | ₹6,375 |
| Price -10% | 75% | 0 | ₹5,554 |
| Volume -20% | 78% | 0 | ₹5,100 |
| Unit costs +15% | 74% | 0 | ₹6,100 |

No red flags in these numbers. They are only as good as the inputs: check every cost against a real quote.
