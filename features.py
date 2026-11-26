"""Feature building shared by train.py and app.py.

Both training and the app call build_features(), so the model always sees
features made the same way it was trained on.
"""
import os
from pathlib import Path

import pandas as pd

DATA_DIR = Path(os.environ.get("DEMAND_DATA_DIR", "data"))
MODEL_DIR = Path(os.environ.get("DEMAND_MODEL_DIR", "model"))

TARGET = "Weekly_Sales"
NUMERIC = [
    "lag_1",          # sales one week before
    "lag_2",          # sales two weeks before
    "roll_4",         # average of the four weeks before
    "lag_52",         # sales in the same week last year
    "IsHoliday",
    "Temperature",
    "Fuel_Price",
    "MarkDown_Total",
    "CPI",
    "Unemployment",
    "Size",
    "week_of_year",
]
CATEGORICAL = ["Type"]
FEATURES = NUMERIC + CATEGORICAL
MARKDOWNS = [f"MarkDown{i}" for i in range(1, 6)]


# Kaggle "Retail Data Analytics" (manjeetsingh/retaildataset) file names.
SALES_FILE = "sales data-set.csv"
CONTEXT_FILE = "Features data set.csv"
STORES_FILE = "stores data-set.csv"


def _read(path):
    """Dates in this dataset are day/month/year (05/02/2010 = 5 Feb 2010); blanks are 'NA'."""
    df = pd.read_csv(path, na_values=["NA"])
    if "Date" in df.columns:
        df["Date"] = pd.to_datetime(df["Date"], format="%d/%m/%Y")
    return df


def load_raw(data_dir=DATA_DIR):
    """Read the three files: weekly sales, store-week context, store info."""
    data_dir = Path(data_dir)
    missing = [f for f in (SALES_FILE, CONTEXT_FILE, STORES_FILE) if not (data_dir / f).exists()]
    if missing:
        raise FileNotFoundError(
            f"Missing in {data_dir}/: {', '.join(missing)}. Download all three files from "
            "https://www.kaggle.com/datasets/manjeetsingh/retaildataset into that folder.")
    sales = _read(data_dir / SALES_FILE)
    context = _read(data_dir / CONTEXT_FILE)
    stores = _read(data_dir / STORES_FILE)
    sales["IsHoliday"] = sales["IsHoliday"].astype(bool)
    context["IsHoliday"] = context["IsHoliday"].astype(bool)

    # Markdowns were only recorded from Nov 2011; missing means none recorded.
    context[MARKDOWNS] = context[MARKDOWNS].fillna(0).clip(lower=0)
    context["MarkDown_Total"] = context[MARKDOWNS].sum(axis=1)
    # CPI and unemployment are blank for the latest weeks; carry the last value forward.
    context = context.sort_values(["Store", "Date"])
    context[["CPI", "Unemployment"]] = context.groupby("Store")[["CPI", "Unemployment"]].ffill()
    return sales, context, stores


def _lag(sales, weeks, name):
    """Sales from `weeks` weeks earlier, matched by date (series have gaps)."""
    past = sales[["Store", "Dept", "Date", TARGET]].copy()
    past["Date"] = past["Date"] + pd.Timedelta(weeks=weeks)
    return past.rename(columns={TARGET: name})


def build_features(sales, context, stores):
    """One row per store-department-week with lag features and context.

    Every lag uses only weeks before the row's own week, so the week being
    predicted never leaks into its own features.
    """
    df = sales[["Store", "Dept", "Date", TARGET]].copy()
    for weeks in (1, 2, 3, 4, 52):
        df = df.merge(_lag(sales, weeks, f"lag_{weeks}"), on=["Store", "Dept", "Date"], how="left")
    df["roll_4"] = df[["lag_1", "lag_2", "lag_3", "lag_4"]].mean(axis=1)
    df["lag_2"] = df["lag_2"].fillna(df["lag_1"])

    ctx_cols = ["Store", "Date", "IsHoliday", "Temperature", "Fuel_Price",
                "MarkDown_Total", "CPI", "Unemployment"]
    df = df.merge(context[ctx_cols], on=["Store", "Date"], how="left")
    df = df.merge(stores, on="Store", how="left")
    df["IsHoliday"] = df["IsHoliday"].astype(int)
    df["week_of_year"] = df["Date"].dt.isocalendar().week.astype(int)
    return df
