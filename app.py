"""Retail Demand Planner — Streamlit app.

Run:  streamlit run app.py

Pipeline, all from one button click:
  store data -> saved ML model predicts next week's sales
             -> rule layer compares forecast with inventory
             -> LLM writes the replenishment memo
The model is loaded from disk. It is never retrained here.
"""
import json
from pathlib import Path

import joblib
import pandas as pd
import streamlit as st

import llm
import rules
from features import DATA_DIR, FEATURES, MODEL_DIR, TARGET, build_features, load_raw

st.set_page_config(page_title="Retail Demand Planner", layout="wide")
# Visual styling only (style.css); none of the forecasting or decision logic depends on it.
st.html(f"<style>{(Path(__file__).parent / 'style.css').read_text(encoding='utf-8')}</style>")


@st.cache_resource
def load_model():
    return joblib.load(MODEL_DIR / "sales_model.joblib")


@st.cache_data
def load_metrics():
    return json.loads((MODEL_DIR / "metrics.json").read_text())


@st.cache_data
def load_data():
    return load_raw(DATA_DIR)


if not (MODEL_DIR / "sales_model.joblib").exists():
    st.error("No trained model found. Run `python train.py` once, then reload this page.")
    st.stop()

model, metrics = load_model(), load_metrics()
sales, context, stores = load_data()
# Rule-of-thumb range: median % miss on the validation weeks (set before the test weeks were used).
typical_error = metrics["band_pct_error"]

st.html(
    '<div class="hero">'
    '<div class="eyebrow">Retail operations · AI assistant</div>'
    "<h1>Retail Demand Planner</h1>"
    "<p>Forecast next week's department sales, check it against inventory, "
    "and draft the replenishment memo — in one click.</p>"
    '<div class="steps">'
    '<span class="step"><b>1</b>Store data</span><span class="sep">›</span>'
    '<span class="step"><b>2</b>ML forecast</span><span class="sep">›</span>'
    '<span class="step"><b>3</b>Stock decision</span><span class="sep">›</span>'
    '<span class="step"><b>4</b>AI memo</span>'
    "</div></div>"
)

# ---------------- Inputs ----------------
with st.sidebar:
    st.html('<div class="brand"><i></i>Demand Planner</div>')
    st.header("Department")
    store = st.selectbox("Store", sorted(sales["Store"].unique()))
    dept = st.selectbox("Department", sorted(sales.loc[sales["Store"] == store, "Dept"].unique()))

    series = sales[(sales["Store"] == store) & (sales["Dept"] == dept)].sort_values("Date")
    last_week = sales["Date"].max()
    next_week = last_week + pd.Timedelta(weeks=1)
    # Any week with a year of history behind it; default is the first week after the data ends.
    choices = [next_week] + sorted(
        (d for d in series["Date"] if d >= sales["Date"].min() + pd.Timedelta(weeks=53)), reverse=True)
    week = st.selectbox("Week to forecast", choices, format_func=lambda d: (
        f"{d:%b %d, %Y}" + (" (next week)" if d == next_week else " (past week, actual known)")))

    ctx_store = context[context["Store"] == store]
    ctx_row = ctx_store[ctx_store["Date"] == week]
    ctx_row = ctx_row.iloc[0] if len(ctx_row) else ctx_store[ctx_store["Date"] <= week].iloc[-1]
    recent = series[series["Date"] < week].tail(4)[TARGET]
    recent_avg = float(recent.mean()) if len(recent) else 0.0
    key = f"{store}-{dept}-{week.date()}"   # new defaults whenever the selection changes

    st.header("Conditions that week")
    is_holiday = st.checkbox("Holiday week", bool(ctx_row["IsHoliday"]), key=f"hol-{key}")
    temperature = st.number_input("Expected temperature (°F)", value=float(ctx_row["Temperature"]), step=1.0, format="%.1f", key=f"tmp-{key}")
    fuel = st.number_input("Fuel price ($/gal)", value=float(ctx_row["Fuel_Price"]), step=0.05, format="%.2f", key=f"fuel-{key}")
    markdown = st.number_input("Planned markdowns, whole store ($)", min_value=0.0,
                               value=float(ctx_row["MarkDown_Total"]), step=500.0, format="%.0f", key=f"md-{key}")

    st.header("Inventory")
    on_hand = st.number_input("Inventory on hand ($ at retail)", min_value=0.0,
                              value=float(round(max(recent_avg, 0), -2)), step=500.0, format="%.0f", key=f"inv-{key}")
    safety_pct = st.slider("Safety stock (% above forecast)", 0, 50, 15) / 100

    run = st.button("Run forecast and draft memo", type="primary", use_container_width=True)

# ---------------- Pipeline ----------------
if run:
    # Features are built by the same function used in training, from weeks before the target week only.
    history = series[series["Date"] < week]
    target_row = pd.DataFrame({"Store": [store], "Dept": [dept], "Date": [week], TARGET: [float("nan")]})
    ctx = ctx_store[ctx_store["Date"] != week]
    this_week = ctx_row.copy()
    this_week["Date"], this_week["IsHoliday"] = week, is_holiday
    this_week["Temperature"], this_week["Fuel_Price"], this_week["MarkDown_Total"] = temperature, fuel, markdown
    ctx = pd.concat([ctx, this_week.to_frame().T], ignore_index=True)
    ctx["Date"] = pd.to_datetime(ctx["Date"])
    feats = build_features(pd.concat([history, target_row], ignore_index=True), ctx, stores)
    x = feats[feats["Date"] == week][FEATURES]

    if x[["lag_1", "lag_52"]].isna().any(axis=None):
        st.session_state.pop("result", None)
        st.warning("This department is missing sales for the week before or the same week last year, "
                   "so the model cannot forecast it. Pick another department or week.")
    else:
        x = x.astype({c: float for c in FEATURES if c != "Type"})
        forecast = float(model.predict(x)[0])
        decision = rules.decide(forecast, on_hand, safety_pct, recent_avg, is_holiday, typical_error)
        store_type = stores.loc[stores["Store"] == store, "Type"].iloc[0]
        prompt = rules.build_prompt(decision, store, dept, store_type, week, safety_pct, markdown, typical_error)
        try:
            with st.spinner("Drafting the memo..."):
                (memo, memo_model), memo_error = llm.generate_memo(rules.SYSTEM_PROMPT, prompt), None
        except Exception as e:  # show the prediction even if the LLM call fails
            memo, memo_model, memo_error = None, None, str(e)
        actual = series.loc[series["Date"] == week, TARGET]
        st.session_state["result"] = {
            "key": key, "decision": decision, "prompt": prompt, "memo": memo, "memo_model": memo_model, "memo_error": memo_error,
            "actual": float(actual.iloc[0]) if len(actual) else None,
            "history": history.tail(26)[["Date", TARGET]], "week": week,
        }

# ---------------- Output ----------------
result = st.session_state.get("result")
if not result:
    st.html('<div class="empty"><h3>Ready when you are</h3>'
            "<p>Choose a store and department on the left, adjust the inputs, "
            "then click <b>Run forecast and draft memo</b>.</p></div>")
else:
    d = result["decision"]
    if result["key"] != key:
        st.caption("Showing the last run. Inputs have changed; click the button to update.")

    st.html('<div class="label">Forecast</div>')
    c1, c2, c3 = st.columns(3)
    change = (d["forecast"] / d["recent_avg"] - 1) if d["recent_avg"] > 0 else 0
    c1.metric("Forecast sales, week of " + f"{result['week']:%b %d}", f"${d['forecast']:,.0f}",
              f"{change:+.0%} vs. 4-week average")
    c2.metric(f"Rough range (±{typical_error:.0%} rule of thumb)", f"${d['range_low']:,.0f} – ${d['range_high']:,.0f}",
              help="The forecast plus or minus the model's median miss on validation weeks (Feb–Apr 2012). "
                   "Not a confidence interval: about half of past misses were larger.")
    c3.metric("Inventory cover", f"{d['weeks_of_cover']:.1f} weeks", f"${d['on_hand']:,.0f} on hand", delta_color="off")

    st.html('<div class="label">Decision</div>')
    if d["tier"] == "STOCKOUT RISK":
        st.error(f"**Stockout risk.** Inventory is below the stock target of ${d['target_stock']:,.0f}. "
                 f"Suggested order: **${d['action_amount']:,.0f}** at retail value. Check open orders, "
                 f"lead time and which items (SKUs/units) before ordering.")
    elif d["tier"] == "OVERSTOCK RISK":
        st.warning(f"**Overstock risk.** Inventory is ${d['action_amount']:,.0f} above the stock target "
                   f"of ${d['target_stock']:,.0f}. Pause incoming orders and move excess stock.")
    else:
        st.success(f"**Balanced.** Inventory covers the stock target of ${d['target_stock']:,.0f}. No order change needed.")
    for flag in d["flags"]:
        st.caption("⚠ " + flag)
    if result["actual"] is not None:
        miss = d["forecast"] - result["actual"]
        st.caption(f"Back-test: actual sales that week were ${result['actual']:,.0f}; the forecast missed by ${miss:+,.0f}.")

    left, right = st.columns(2, gap="medium")
    with left, st.container(key="chart_card"):
        st.subheader("Sales history and forecast")
        hist = result["history"].set_index("Date").rename(columns={TARGET: "Actual sales"})
        chart = hist.copy()
        chart["Forecast"] = float("nan")
        if len(chart):
            chart.iloc[-1, chart.columns.get_loc("Forecast")] = chart["Actual sales"].iloc[-1]
        chart.loc[result["week"]] = [float("nan"), d["forecast"]]
        st.line_chart(chart, color=["#0a84ff", "#ff9f0a"])
    with right, st.container(key="memo_card"):
        st.subheader("Memo to the manager · drafted by the LLM")
        if result["memo"]:
            st.markdown(result["memo"])
            st.caption(f"Drafted by {result.get('memo_model') or 'Claude'}. Check every figure against the numbers above.")
        else:
            st.warning(f"The memo could not be generated: {result['memo_error']}")

    st.html('<div class="label">Behind the numbers</div>')
    with st.expander("What was sent to the LLM"):
        st.markdown("**System prompt**")
        st.code(rules.SYSTEM_PROMPT, language=None, wrap_lines=True)
        st.markdown("**Prompt built from the prediction and the rule layer**")
        st.code(result["prompt"], language=None, wrap_lines=True)
    with st.expander("About the model"):
        st.write(f"**{metrics['chosen_model']}**, trained on weeks {metrics['split']['train'][0]} to "
                 f"{metrics['split']['train'][1]} and tested on {metrics['split']['test'][0]} to "
                 f"{metrics['split']['test'][1]} ({metrics['split']['test_rows']:,} store-department weeks).")
        st.dataframe(pd.DataFrame(metrics["test"]).T.style.format({"MAE": "${:,.0f}", "WMAE": "${:,.0f}", "R2": "{:.3f}"}))
        st.caption("MAE = average miss in dollars (lower is better). WMAE = the metric from Walmart's Kaggle forecasting "
                   "competition, which counts holiday weeks five times. Test weeks are a one-time retrospective check.")
        st.markdown(f"**Validation weeks {metrics['split']['validation'][0]} to {metrics['split']['validation'][1]}** "
                    "(train-only fit; used to choose the model and set the range)")
        st.dataframe(pd.DataFrame(metrics["validation"]).T.style.format({"MAE": "${:,.0f}", "WMAE": "${:,.0f}", "R2": "{:.3f}"}))
        st.caption(f"Rough range in the app: ±{metrics['band_pct_error']:.1%} (median miss on validation weeks). "
                   f"Retrospective median miss on test weeks: {metrics['test_median_pct_error']:.1%}. "
                   "Both leave out weeks with sales under $1,000 in absolute value.")
