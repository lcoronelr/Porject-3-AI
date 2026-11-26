"""Train the weekly sales forecasting model and save it for the app.

Run once:  python train.py
Outputs:   model/sales_model.joblib, model/metrics.json, model/*.png

Split is by time, never random:
  train       -> earliest weeks
  validation  -> next 13 weeks (used only to choose between models)
  test        -> final 26 weeks (reported metrics; never used for any choice)
"""
import json

import joblib
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
from sklearn.compose import ColumnTransformer, TransformedTargetRegressor
from sklearn.linear_model import LinearRegression
from sklearn.metrics import mean_absolute_error, r2_score
from sklearn.neural_network import MLPRegressor
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler

from features import (CATEGORICAL, DATA_DIR, FEATURES, MODEL_DIR, NUMERIC, TARGET,
                      build_features, load_raw)

TEST_WEEKS = 26
VAL_WEEKS = 13


def make_models():
    def prep():
        return ColumnTransformer([
            ("num", StandardScaler(), NUMERIC),
            ("cat", OneHotEncoder(handle_unknown="ignore"), CATEGORICAL),
        ])

    linear = Pipeline([("prep", prep()), ("model", LinearRegression())])
    neural_net = Pipeline([("prep", prep()), ("model", TransformedTargetRegressor(
        regressor=MLPRegressor(hidden_layer_sizes=(64, 32), early_stopping=True,
                               max_iter=200, random_state=42),
        transformer=StandardScaler()))])
    return {"Linear regression": linear, "Neural network": neural_net}


def score(y_true, y_pred, is_holiday):
    """MAE, R2, and WMAE, the Walmart Kaggle competition metric (holiday weeks weigh 5x)."""
    weights = np.where(is_holiday == 1, 5, 1)
    return {
        "MAE": float(mean_absolute_error(y_true, y_pred)),
        "R2": float(r2_score(y_true, y_pred)),
        "WMAE": float(np.sum(weights * np.abs(y_true - y_pred)) / np.sum(weights)),
    }


def main():
    sales, context, stores = load_raw(DATA_DIR)
    df = build_features(sales, context, stores)
    rows_before = len(df)
    df = df.dropna(subset=["lag_1", "lag_52"] + [c for c in FEATURES if c not in ("lag_1", "lag_52")])
    print(f"Rows: {rows_before:,} raw -> {len(df):,} with a full year of history")

    weeks = np.sort(df["Date"].unique())
    test_start = weeks[-TEST_WEEKS]
    val_start = weeks[-(TEST_WEEKS + VAL_WEEKS)]
    train = df[df["Date"] < val_start]
    val = df[(df["Date"] >= val_start) & (df["Date"] < test_start)]
    test = df[df["Date"] >= test_start]
    print(f"Train {train['Date'].min().date()}..{train['Date'].max().date()} ({len(train):,} rows)")
    print(f"Val   {val['Date'].min().date()}..{val['Date'].max().date()} ({len(val):,} rows)")
    print(f"Test  {test['Date'].min().date()}..{test['Date'].max().date()} ({len(test):,} rows)")

    # 1) Choose the model on the validation weeks.
    val_scores = {}
    for name, model in make_models().items():
        model.fit(train[FEATURES], train[TARGET])
        val_scores[name] = score(val[TARGET].values, model.predict(val[FEATURES]), val["IsHoliday"].values)
        print(f"  validation  {name:18s} {val_scores[name]}")
    best = min(val_scores, key=lambda n: val_scores[n]["MAE"])
    print(f"Chosen on validation MAE: {best}")

    # 2) Refit every model on train+validation, then score once on the test weeks.
    fit_rows = df[df["Date"] < test_start]
    test_scores, fitted = {}, {}
    for name, model in make_models().items():
        model.fit(fit_rows[FEATURES], fit_rows[TARGET])
        fitted[name] = model
        test_scores[name] = score(test[TARGET].values, model.predict(test[FEATURES]), test["IsHoliday"].values)
    # Naive baselines the model has to beat.
    test_scores["Baseline: same as last week"] = score(
        test[TARGET].values, test["lag_1"].values, test["IsHoliday"].values)
    test_scores["Baseline: same week last year"] = score(
        test[TARGET].values, test["lag_52"].values, test["IsHoliday"].values)
    for name, s in test_scores.items():
        print(f"  test        {name:30s} {s}")

    model = fitted[best]
    pred = model.predict(test[FEATURES])
    actual = test[TARGET].values
    # Typical percentage miss, on series big enough for a percentage to mean something.
    big = np.abs(actual) >= 1000
    median_pct_error = float(np.median(np.abs(actual[big] - pred[big]) / np.abs(actual[big])))

    MODEL_DIR.mkdir(exist_ok=True)
    joblib.dump(model, MODEL_DIR / "sales_model.joblib")
    metrics = {
        "chosen_model": best,
        "features": FEATURES,
        "split": {
            "train": [str(fit_rows["Date"].min().date()), str(fit_rows["Date"].max().date())],
            "test": [str(test["Date"].min().date()), str(test["Date"].max().date())],
            "train_rows": int(len(fit_rows)), "test_rows": int(len(test)),
        },
        "validation": val_scores,
        "test": test_scores,
        "median_pct_error": median_pct_error,
        "mean_weekly_sales_test": float(actual.mean()),
    }
    (MODEL_DIR / "metrics.json").write_text(json.dumps(metrics, indent=2))

    # Charts for the slides.
    fig, ax = plt.subplots(figsize=(6, 6))
    ax.scatter(actual, pred, s=3, alpha=0.2)
    lim = [min(actual.min(), pred.min()), max(actual.max(), pred.max())]
    ax.plot(lim, lim, color="black", linewidth=1)
    ax.set_xlabel("Actual weekly sales ($)")
    ax.set_ylabel("Predicted weekly sales ($)")
    ax.set_title(f"{best}: predicted vs. actual, test weeks")
    fig.tight_layout()
    fig.savefig(MODEL_DIR / "predicted_vs_actual.png", dpi=150)

    weekly = test.assign(pred=pred).groupby("Date")[[TARGET, "pred"]].sum() / 1e6
    fig, ax = plt.subplots(figsize=(9, 4))
    ax.plot(weekly.index, weekly[TARGET], label="Actual")
    ax.plot(weekly.index, weekly["pred"], label="Predicted", linestyle="--")
    ax.set_ylabel("Total weekly sales, all stores ($M)")
    ax.set_title("Chain-wide sales, test weeks")
    ax.legend()
    fig.tight_layout()
    fig.savefig(MODEL_DIR / "weekly_total.png", dpi=150)
    print(f"Saved {MODEL_DIR / 'sales_model.joblib'}; typical miss {median_pct_error:.1%}")


if __name__ == "__main__":
    main()
