"""Rule layer: turns the sales forecast into a stocking decision and an LLM prompt.

Plain Python makes the decision and computes every number. The LLM only
writes the memo from the figures it is handed, so it cannot change the maths.
"""

OVERSTOCK_MULTIPLE = 1.5   # inventory above 1.5x the stock target counts as overstock
SWING = 0.25               # forecast 25% above/below the recent average gets flagged

SYSTEM_PROMPT = (
    "You are a replenishment analyst at a large retail chain writing to a store "
    "department manager. Write a short, practical memo in plain business English. "
    "Use only the figures provided; do not invent numbers, products, suppliers or dates. "
    "Do not mention internal systems such as the model or the rule layer; write as the analyst. "
    "All inventory and sales figures are dollars at retail value. "
    "The planned markdowns are a whole-store total, not this department's: do not assume they "
    "will lift this department's demand; ask the manager to check whether the promotion covers it. "
    "The sales range is a rule of thumb from the size of past misses, not a probability: never say "
    "sales are likely or expected to fall inside it. "
    "Format: a one-line subject, a two-sentence summary, then 3 to 4 bullet-point actions. "
    "End with one sentence on the forecast's uncertainty. Under 180 words."
)

TIER_INSTRUCTIONS = {
    "STOCKOUT RISK": (
        "The department is likely to run short. Write an urgent reorder memo: state the "
        "recommended order amount, ask the manager to place or expedite the order before "
        "the week starts, and suggest one fallback if the order cannot arrive in time "
        "(for example a transfer from a nearby store)."
    ),
    "OVERSTOCK RISK": (
        "The department is holding much more stock than it is forecast to sell. Write a "
        "memo to reduce excess: state the excess amount, tell the manager to pause or cut "
        "incoming orders, and suggest ways to move stock (markdown, promotion, or transfer "
        "to another store). Keep the tone calm, not alarmed."
    ),
    "BALANCED": (
        "Inventory is in line with forecast demand. Write a brief confirmation memo: no "
        "order change needed, keep the normal replenishment schedule, and name the one or "
        "two things worth watching this week."
    ),
}


def decide(forecast, on_hand, safety_pct, recent_avg, is_holiday, typical_error):
    """Compare forecast demand with inventory and pick a tier.

    The 15% default buffer and the 1.5x overstock line are policy choices, not learned values.
    Inventory below target is a warning, not an observed stockout. `typical_error` is the
    validation median % miss; the range it gives is a rule of thumb, not a confidence interval.
    """
    forecast = max(forecast, 0.0)
    target_stock = forecast * (1 + safety_pct)
    if on_hand < target_stock:
        tier, action_amount = "STOCKOUT RISK", target_stock - on_hand
    elif on_hand > OVERSTOCK_MULTIPLE * target_stock:
        tier, action_amount = "OVERSTOCK RISK", on_hand - target_stock
    else:
        tier, action_amount = "BALANCED", 0.0

    flags = []
    if is_holiday:
        flags.append("Holiday week: demand is harder to predict than usual.")
    if recent_avg > 0 and forecast > (1 + SWING) * recent_avg:
        flags.append("Forecast is well above the recent four-week average (demand spike).")
    if recent_avg > 0 and forecast < (1 - SWING) * recent_avg:
        flags.append("Forecast is well below the recent four-week average (demand drop).")

    return {
        "tier": tier,
        "forecast": forecast,
        "range_low": forecast * (1 - typical_error),
        "range_high": forecast * (1 + typical_error),
        "on_hand": on_hand,
        "target_stock": target_stock,
        "action_amount": action_amount,
        "weeks_of_cover": on_hand / forecast if forecast > 0 else float("inf"),
        "recent_avg": recent_avg,
        "flags": flags,
    }


def build_prompt(d, store, dept, store_type, week, safety_pct, markdown, typical_error):
    """The user message sent to the LLM. Chosen instructions depend on the tier."""
    action_line = {
        "STOCKOUT RISK": f"Recommended order: ${d['action_amount']:,.0f}",
        "OVERSTOCK RISK": f"Excess stock above target: ${d['action_amount']:,.0f}",
        "BALANCED": "Recommended order change: none",
    }[d["tier"]]
    flags = "\n".join(f"- {f}" for f in d["flags"]) or "- None"
    return (
        f"Store {store} (type {store_type}), department {dept}, week of {week:%B %d, %Y}.\n\n"
        f"Model forecast of weekly sales: ${d['forecast']:,.0f} "
        f"(rule-of-thumb range ${d['range_low']:,.0f} to ${d['range_high']:,.0f}: the forecast "
        f"plus or minus {typical_error:.0%}, the median miss on past weeks held out for checking; "
        f"not a probability)\n"
        f"Average weekly sales, last four weeks: ${d['recent_avg']:,.0f}\n"
        f"Inventory on hand: ${d['on_hand']:,.0f} ({d['weeks_of_cover']:.1f} weeks of cover)\n"
        f"Stock target (forecast plus {safety_pct:.0%} safety stock): ${d['target_stock']:,.0f}\n"
        f"Planned markdowns this week, whole store (not broken out by department): ${markdown:,.0f}\n"
        f"Decision from the rule layer: {d['tier']}\n"
        f"{action_line}\n\n"
        f"Things to mention if relevant:\n{flags}\n\n"
        f"Task: {TIER_INSTRUCTIONS[d['tier']]}"
    )
