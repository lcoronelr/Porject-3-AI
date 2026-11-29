# LLM model comparison — historical benchmark, 2026-11-29 (recovered record)

Recovered verbatim from the coding-agent session log (Claude Code transcript, 2026-11-29 15:52–16:05 UTC).
Scripts: `memo_test.py` (Opus 5.5) and `model_compare.py` (Haiku 5.5, Sonnet 5.5, Fable 5.2), both run from the repo.
These memos were produced with the **original (benchmark) system prompt** and the **original user-prompt template**
(`rules.py` as committed in `f333e92`/`cc619b2`), through a plain `client.messages.create` call:
`max_tokens=16000`, `output_config={"effort": "low"}`, no server-side fallback, SDK default retries.
Prices used (USD per million input/output tokens, Anthropic pricing page, checked again 2026-11-29):
Haiku 5.5 $0.10/$0.50, Sonnet 5.5 $2/$10, Opus 5.5 $4/$20, Fable 5.2 $8/$40.

**Gap in the record:** the Sonnet 5.5 run was printed through `tail -80`, which cut off the start of its
STOCKOUT memo (subject and summary) and that memo's token/word line. The Sonnet per-memo average
($0.00467, 376 output tokens) survives; its STOCKOUT memo can be checked only from the action bullets onward.

## Exact prompts (reconstructed by running the committed benchmark-era `rules.py`)

Inputs: forecast $37,867.20 from the saved model; four-week average $24,061.14; safety stock 15%; store type "A";
whole-store markdowns $18,342.28 for 2012-11-02; holiday flag False; error band 0.0882729 (then the test-set median).
Only the inventory changes: $24,100 / $50,000 / $120,000.

```text
SYSTEM PROMPT (benchmark):
You are a replenishment analyst at a large retail chain writing to a store department manager. Write a short, practical memo in plain business English. Use only the figures provided; do not invent numbers, products, suppliers or dates. All inventory and sales figures are dollars at retail value. Format: a one-line subject, a two-sentence summary, then 3 to 4 bullet-point actions. End with one sentence on the forecast's uncertainty. Under 180 words.

----- STOCKOUT user prompt (inventory $24,100)
Store 1 (type A), department 1, week of November 02, 2012.

Model forecast of weekly sales: $37,867 (likely range $34,525 to $41,210; the model's typical miss is about 9%)
Average weekly sales, last four weeks: $24,061
Inventory on hand: $24,100 (0.6 weeks of cover)
Stock target (forecast plus 15% safety stock): $43,547
Planned markdowns this week: $18,342
Decision from the rule layer: STOCKOUT RISK
Recommended order: $19,447

Things to mention if relevant:
- Forecast is well above the recent four-week average (demand spike).

Task: The department is likely to run short. Write an urgent reorder memo: state the recommended order amount, ask the manager to place or expedite the order before the week starts, and suggest one fallback if the order cannot arrive in time (for example a transfer from a nearby store).

----- BALANCED user prompt (inventory $50,000)
Store 1 (type A), department 1, week of November 02, 2012.

Model forecast of weekly sales: $37,867 (likely range $34,525 to $41,210; the model's typical miss is about 9%)
Average weekly sales, last four weeks: $24,061
Inventory on hand: $50,000 (1.3 weeks of cover)
Stock target (forecast plus 15% safety stock): $43,547
Planned markdowns this week: $18,342
Decision from the rule layer: BALANCED
Recommended order change: none

Things to mention if relevant:
- Forecast is well above the recent four-week average (demand spike).

Task: Inventory is in line with forecast demand. Write a brief confirmation memo: no order change needed, keep the normal replenishment schedule, and name the one or two things worth watching this week.

----- OVERSTOCK user prompt (inventory $120,000)
Store 1 (type A), department 1, week of November 02, 2012.

Model forecast of weekly sales: $37,867 (likely range $34,525 to $41,210; the model's typical miss is about 9%)
Average weekly sales, last four weeks: $24,061
Inventory on hand: $120,000 (3.2 weeks of cover)
Stock target (forecast plus 15% safety stock): $43,547
Planned markdowns this week: $18,342
Decision from the rule layer: OVERSTOCK RISK
Excess stock above target: $76,453

Things to mention if relevant:
- Forecast is well above the recent four-week average (demand spike).

Task: The department is holding much more stock than it is forecast to sell. Write a memo to reduce excess: state the excess amount, tell the manager to pause or cut incoming orders, and suggest ways to move stock (markdown, promotion, or transfer to another store). Keep the tone calm, not alarmed.
```

## Opus 5.5 (benchmark prompt) — memo_test.py output

```text
Forecast $37,867; 4-week average $24,061



===== STOCKOUT (inventory $24,100) -> rule decision: STOCKOUT RISK, action $19,447

tokens in/out 458/347  cost $0.0088  3.8s  words 154  stop end_turn

**Subject: URGENT – Reorder $19,447 for Store 1, Dept 1 (Week of November 02, 2012)**



Department 1 is at stockout risk: inventory on hand is $24,100 (0.6 weeks of cover) against a forecast of $37,867 in weekly sales. The forecast is well above the recent four-week average of $24,061, and $18,342 in planned markdowns this week may push demand higher still.



- **Place the recommended order of $19,447 today.** This brings stock up to the $43,547 target, which is the forecast plus 15% safety stock.

- **Request expedited delivery** so the stock arrives before the week starts.

- **Fallback:** If delivery cannot arrive in time, arrange a transfer from a nearby store to cover the gap.

- **Watch sales closely early in the week,** especially on marked-down items, and escalate quickly if sell-through runs ahead of plan.



The forecast typically misses by about 9%, so weekly sales could land anywhere from $34,525 to $41,210. 



===== BALANCED (inventory $50,000) -> rule decision: BALANCED, action $0

tokens in/out 428/496  cost $0.0116  5.0s  words 174  stop end_turn

**Subject: Store 1, Dept 1 – Week of November 02, 2012: Inventory Balanced, No Order Change**



Inventory on hand of $50,000 (1.3 weeks of cover) is in line with the forecast of $37,867 and sits above the $43,547 stock target, so the rule layer rates the department BALANCED. No order change is needed, but this week's forecast is about 57% above the recent four-week average of $24,061, so sell-through needs close monitoring.



- **Keep the normal replenishment schedule.** Do not add or cut orders this week.

- **Watch the demand spike.** If sales track toward the top of the range ($41,210), stock will fall toward the safety buffer faster than usual. Flag it early so the next order can be adjusted.

- **Watch the planned markdowns ($18,342).** Check whether they pull sales above forecast or shift demand from later weeks.

- **Review mid-week.** Compare actual sales to the forecast to confirm the BALANCED rating still holds.



The model's typical miss is about 9%, so actual sales could reasonably land anywhere from $34,525 to $41,210. 



===== OVERSTOCK (inventory $120,000) -> rule decision: OVERSTOCK RISK, action $76,453

tokens in/out 476/336  cost $0.0086  3.7s  words 155  stop end_turn

Subject: Store 1, Dept 1 – Overstock Risk, Week of November 02, 2012



The department holds $120,000 in inventory against a stock target of $43,547, leaving $76,453 in excess stock (3.2 weeks of cover). Forecast sales of $37,867 are well above the recent four-week average of $24,061, so this week's demand spike will help, but it will not clear the surplus on its own.



- **Pause or cut incoming orders.** Hold new orders until stock moves closer to the $43,547 target.

- **Run the planned markdowns.** Apply the $18,342 in markdowns this week and track sell-through to judge whether deeper cuts are needed.

- **Promote during the spike.** Use in-store displays or promotions to turn the higher forecast demand into extra unit sales.

- **Consider transfers.** Check whether other stores could take some of the excess stock.



The forecast typically misses by about 9%, and actual sales are likely to fall between $34,525 and $41,210. 



AVERAGE per memo: 454 in, 393 out, $0.0097
```

## Sonnet 5.5 and Fable 5.2 (benchmark prompt) — model_compare.py output (head cut off by `tail -80`)

```text
**Actions:**



- **Place or expedite the order now:** Order $19,447 at retail value, and confirm it is placed before the week starts.

- **Fallback if delivery will be late:** Request a transfer from a nearby store with surplus stock in this department to cover the gap.

- **Review planned markdowns:** $18,342 of markdowns are planned this week. With demand running high and stock thin, consider whether they are needed or can be delayed or scaled back.

- **Monitor daily:** Check sales against the $34,525 to $41,210 range and escalate early if sales track toward the top end.



The model's typical miss is about 9%, so actual demand could land anywhere in that range, but even the low end of $34,525 exceeds our current inventory. 



--- BALANCED: 428/355 tokens, 3.6s, 168 words, stop end_turn

**Subject:** Store 1, Dept 1, week of Nov 2, 2012: inventory balanced, no order change



Inventory of $50,000 (1.3 weeks of cover) is in line with the forecast of $37,867 in weekly sales, and sits above the $43,547 stock target. No order change is needed, so please keep the normal replenishment schedule.



**Actions**

- **Keep the normal order.** Do not add or cut quantities this week.

- **Watch the demand spike.** The forecast is well above the recent four-week average of $24,061. If early-week sales run closer to that average, the forecast is too high and you'll carry more stock than needed.

- **Watch the markdowns.** $18,342 of markdowns are planned. Confirm they are executed as planned, since they may affect sell-through and the sales figure.

- **Check the range.** If sales approach the top of the range ($41,210), review cover midweek, since stock would then sit just under that level.



The forecast typically misses by about 9%, so actual sales could land anywhere from $34,525 to $41,210. 



--- OVERSTOCK: 476/406 tokens, 3.5s, 192 words, stop end_turn

**Subject:** Store 1, Dept 1, week of Nov 2: overstock risk, pause incoming orders



Department 1 holds $120,000 in inventory (3.2 weeks of cover) against a stock target of $43,547, leaving $76,453 in excess. Forecast sales of $37,867 are well above the recent four-week average of $24,061, but even with that demand spike, stock remains far above what we expect to sell.



**Actions:**

- **Pause or cut incoming orders** for this department until on-hand stock moves closer to target. Please review open purchase orders and reduce or defer where possible.

- **Execute the planned markdowns** of $18,342 this week, timed to coincide with the forecast demand lift.

- **Consider a promotion** on slower-moving lines to convert more of the excess to sales while traffic is strong.

- **Look at transfers** of surplus stock to another store where demand is stronger. Let me know if you'd like me to identify candidates.



Please track sales against the forecast midweek so we can adjust quickly.



**Uncertainty:** The forecast has a likely range of $34,525 to $41,210 and a typical miss of about 9%, but even the top of that range leaves stock well above target. 



AVERAGE claude-sonnet-5-5: $0.00467 per memo, 376 output tokens, 3.5s



#################### claude-fable-5-2

--- STOCKOUT: 458/393 tokens, 4.9s, 181 words, stop end_turn

**Subject: URGENT – Reorder needed for Dept 1, Store 1, week of November 02, 2012 (stockout risk)**



**Summary:** Forecast sales for the week are $37,867, well above the recent four-week average of $24,061, and inventory on hand is only $24,100 (0.6 weeks of cover). We recommend an order of $19,447 to reach the stock target of $43,547 and avoid running short.



**Actions:**



- **Place the order now:** Submit the recommended order of $19,447 and ask for expedited delivery so stock arrives before the week starts.

- **Arrange a fallback:** If the order cannot arrive in time, request a transfer from a nearby store to cover the gap.

- **Review markdown timing:** Planned markdowns of $18,342 this week are likely to add to demand; if stock is delayed, consider staging them until the order lands.

- **Monitor daily:** Track sales against on-hand stock through the week and flag any shortfall early.



**Uncertainty:** The forecast typically misses by about 9%, with a likely range of $34,525 to $41,210, but even the low end is well above current inventory, so the stockout risk holds. 



--- BALANCED: 428/384 tokens, 5.0s, 189 words, stop end_turn

**Subject: Store 1, Dept 1 – Week of November 02, 2012: Inventory balanced, no order change**



Inventory on hand of $50,000 covers the $43,547 stock target (forecast of $37,867 plus 15% safety stock), so no order change is needed this week. Note that the forecast is well above the recent four-week average of $24,061, so this is a demand spike week and worth monitoring closely.



- **Keep the normal replenishment schedule.** No change to orders is recommended.

- **Watch early-week sales against the forecast.** If sales run toward the top of the likely range ($41,210), cover will tighten from the current 1.3 weeks; flag it so we can review.

- **Track the markdown response.** $18,342 in markdowns is planned this week; if marked-down items sell faster than expected, check shelf availability on those lines first.

- **Report if the spike does not materialize.** If sales stay near the recent $24,061 average, let us know so we can avoid carrying excess stock into next week.



The forecast typically misses by about 9%, with a likely range of $34,525 to $41,210, so treat it as a guide rather than a certainty. 



--- OVERSTOCK: 476/372 tokens, 5.0s, 179 words, stop end_turn

**Subject: Overstock risk, Store 1, Dept 1, week of November 02, 2012**



Department 1 is holding $120,000 of inventory against a stock target of $43,547, leaving $76,453 in excess. This is about 3.2 weeks of cover at the forecast sales rate, so there is room to trim stock without risking availability.



- **Pause or cut incoming orders.** Hold replenishment for this department until on-hand stock moves closer to the $43,547 target.

- **Use the planned markdowns fully.** $18,342 in markdowns is scheduled this week; apply it to the slowest-moving items first.

- **Pair markdowns with a promotion.** This week's forecast of $37,867 is well above the four-week average of $24,061, so better placement and signage can help convert the expected demand into excess sell-through.

- **Consider a transfer.** If stock is still well above target after this week, ask about moving some to another store.



The forecast has a likely range of $34,525 to $41,210 and typically misses by about 9%, and because it depends on a demand spike above recent sales, please review actual results before resuming orders. 



AVERAGE claude-fable-5-2: $0.01895 per memo, 383 output tokens, 4.9s
```

## Haiku 5.5 (benchmark prompt) — model_compare.py output

```text
#################### claude-haiku-5-5

--- STOCKOUT: 458/845 tokens, 4.1s, 158 words, stop end_turn

**Subject: URGENT: Reorder needed for Store 1 (Type A), Dept 1, week of November 2, 2012**



Forecast sales of $37,867 are well above the $24,061 four-week average, and on-hand inventory of $24,100 covers only 0.6 weeks. The rule layer flags STOCKOUT RISK and recommends a $19,447 order to reach the $43,547 stock target.



- Place the $19,447 order before the week starts, or expedite it if it is already in process.

- Confirm the expected arrival date. If the order cannot arrive in time, request a transfer from a nearby store to cover the gap.

- Review the $18,342 in planned markdowns against current stock so we do not discount items we may not be able to replace.

- Track daily sales against the likely range of $34,525 to $41,210 and flag any shortfall right away.



The forecast carries real uncertainty, since the model's typical miss is about 9%, so actual demand could land outside the likely range. 



--- BALANCED: 428/912 tokens, 4.6s, 132 words, stop end_turn

**Subject:** Store 1, Dept 1, week of Nov 2, 2012: no order change



Inventory of $50,000 covers the $37,867 forecast and sits above the $43,547 stock target. No order change is needed, so keep the normal replenishment schedule.



- **Watch the demand spike.** The forecast is about 57% above the four-week average of $24,061. If sales stay near that average, stock will build up.

- **Check the planned markdowns.** The $18,342 in markdowns is large against forecast sales. Confirm they are intended and timed correctly.

- **No need to expedite.** Stock is $6,453 above target, so no rush orders are required.



The forecast range is $34,525 to $41,210, and the model's typical miss is about 9%. Because the forecast departs sharply from recent sales, treat it cautiously and review actual sales mid-week. 



--- OVERSTOCK: 476/871 tokens, 4.0s, 147 words, stop end_turn

**Subject:** Store 1, Dept 1: $76,453 excess stock for week of November 2, 2012



Inventory on hand is $120,000, against a stock target of $43,547, which leaves $76,453 above target. The forecast of $37,867 is well above the four-week average of $24,061, so demand may be picking up, but current stock still exceeds what we expect to sell.



**Recommended actions:**

- Pause incoming orders for this department until on-hand stock moves toward the target.

- Confirm the $18,342 of planned markdowns this week and assess whether they will clear enough of the excess.

- Run a targeted promotion on the slowest-moving lines to convert stock to sales.

- Identify a store with room in its stock target and request a transfer this week.



The forecast's likely range is $34,525 to $41,210, with a typical miss of about 9%, so actual sales could land above or below plan. 



AVERAGE claude-haiku-5-5: $0.00048 per memo, 876 output tokens, 4.2s
```

## Cost projection as computed on the day (rounded per-memo means × 421,570/143 memos a week × 52)

```text
memos/week 2948

Haiku 5.5   per memo $0.0005  week $1.42  year $74  memos per $100: 208,333

Sonnet 5.5  per memo $0.0047  week $13.77  year $716  memos per $100: 21,413

Opus 5.5    per memo $0.0097  week $28.60  year $1,487  memos per $100: 10,309

Fable 5.2   per memo $0.0190  week $55.87  year $2,905  memos per $100: 5,277
```

## Opus 5.5 re-test after the prompt revision (16:05 UTC) — `llm.generate_memo`, revised prompt, fallback on

Not part of the cost benchmark (token counts were not printed). Used to confirm the "internal systems" line removed the jargon.

```text
--- STOCKOUT: 4.3s, 176 words, jargon found: none

**Subject: Urgent reorder needed – Store 1, Dept 1, week of November 02, 2012**



Forecast sales of $37,867 are well above the recent four-week average of $24,061, and current inventory of $24,100 covers only about 0.6 weeks. Without a reorder, the department is likely to run short this week, especially with $18,342 in planned markdowns driving extra traffic.



- **Place the recommended order of $19,447 today.** This brings stock up to the $43,547 target, which covers the forecast plus 15% safety stock.

- **Expedite delivery so it arrives before the week starts.** The current stock will not last the full week at forecast demand.

- **Fallback:** If the order cannot arrive in time, request a stock transfer from a nearby store to bridge the gap until the delivery lands.

- **Watch sell-through early in the week,** particularly on marked-down lines, and flag any shortfall to me immediately.



The forecast is likely to land between $34,525 and $41,210, and typical forecast error is about 9%. Even at the low end, current stock falls well short of demand. 



--- BALANCED: 6.0s, 173 words, jargon found: none

**Subject: Store 1, Dept 1: Inventory on track for week of November 02, 2012, no order change**



Inventory on hand of $50,000 covers forecast sales of $37,867 and sits above our stock target of $43,547, giving about 1.3 weeks of cover. No order change is needed this week, and you should keep the normal replenishment schedule.



**Actions:**

- **Keep the standard replenishment schedule.** Do not place extra or reduced orders this week.

- **Watch the sales lift.** Forecast sales are well above the recent four-week average of $24,061. Check daily sell-through early in the week to confirm demand is materialising.

- **Track the markdowns.** Planned markdowns of $18,342 are likely driving much of the expected lift. Watch how fast discounted lines move and flag any that sell out early.

- **Report back if sales trend toward the top of the range.** If sales approach $41,210, let me know so we can review the next order.



Forecast uncertainty: sales could reasonably land between $34,525 and $41,210, as our forecasts typically miss by about 9%. 



--- OVERSTOCK: 3.9s, 161 words, jargon found: none

Subject: Store 1, Dept 1 – Reduce Excess Stock, Week of November 02, 2012



Department 1 is holding $120,000 in inventory, about 3.2 weeks of cover, against a stock target of $43,547, leaving $76,453 above target. Forecast sales of $37,867 are well above the recent four-week average of $24,061, so demand should pick up, but not enough to clear the excess on its own.



- **Pause or cut incoming orders** until inventory moves closer to the $43,547 target. Release only replenishment needed for clear gaps.

- **Run the planned $18,342 in markdowns** this week, focusing on the slowest-moving lines first.

- **Feature excess lines in promotion** to make the most of the expected demand lift this week.

- **Offer surplus to nearby stores** that are running short, and arrange transfers where it makes sense.



The likely sales range is $34,525 to $41,210, and the forecast typically misses by about 9%. Please review stock levels again after this week's results before reordering.
```
