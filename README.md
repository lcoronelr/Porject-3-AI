# Retail Demand Planner — BUS 3015 Project 3

An AI-powered app that forecasts next week's sales for a store department, checks the forecast against inventory, and has an LLM draft the replenishment memo for the department manager.

```
Business data  ->  ML prediction           ->  Decision / LLM processing           ->  Business output
store history      next week's sales ($)       rules: stockout / overstock /           memo to the
+ conditions       from a trained model        balanced, each with its own prompt      department manager
```

## Files

| File | What it does |
|---|---|
| `train.py` | Trains the model once and saves it to `model/`. Run only when the data or features change. |
| `features.py` | Loads the data and builds the model's inputs. Used by both training and the app, so they match. |
| `rules.py` | The decision layer: compares forecast with inventory, picks a tier, builds the LLM prompt. |
| `llm.py` | The single Claude API call that writes the memo. |
| `app.py` | The Streamlit app. Loads the saved model; never retrains. |
| `prompts_log.md` | The main prompts given to the AI coding agent (also in the presentation notes). |
| `uncertainties_log.md` | Design decisions and moments where the agent's work needed checking (for the reflection). |
| `tests/test_pipeline.py` | Checks: decision tiers, model loads without retraining, forecast and decision survive an LLM failure (mocked; no paid calls). |
| `evidence/` | Recorded runs: the Nov 29 LLM benchmark (recovered), the slide-11 live run, and verbatim prompt texts. |
| `presentation/` | Submitted slides PDF and Word notes, the slide sources (`slides_src/`) and the builders (`build/`). |

## Setup (each teammate, once)

1. **Python 3.12**, then install the packages:
   ```powershell
   py -3.12 -m venv .venv
   .\.venv\Scripts\python.exe -m pip install -r requirements.txt
   ```
2. **Data.** Download all three CSV files from Kaggle's [Retail Data Analytics](https://www.kaggle.com/datasets/manjeetsingh/retaildataset) dataset into `data/`:
   - `Features data set.csv`
   - `sales data-set.csv`
   - `stores data-set.csv`

   The CSVs are not committed to the repo.
3. **API key.** Copy `.env.example` to `.env` and paste an Anthropic API key after the `=`. Never commit `.env`.

## Run

```powershell
.\.venv\Scripts\python.exe train.py          # only if model/ is missing or out of date
.\.venv\Scripts\streamlit.exe run app.py     # opens the app in your browser
.\.venv\Scripts\python.exe -m unittest -v    # checks (needs data/ and model/)
```

The app's "rough range" is the forecast ± the chosen model's median percentage miss on the validation weeks (`band_pct_error` in `model/metrics.json`, 10.25%). It is a rule of thumb, not a confidence interval. The test-week median miss (8.8%) is reported but not used by the app.

## Dataset

Retail Data Analytics, uploaded to Kaggle by Manjeet Singh: https://www.kaggle.com/datasets/manjeetsingh/retaildataset. Weekly sales for 45 stores of an anonymized US retail chain by department, February 2010 to October 2012, with store size and type, holidays, temperature, fuel price, markdowns, CPI and unemployment. It is a re-upload of the data from Walmart's Kaggle forecasting competition: https://www.kaggle.com/c/walmart-recruiting-store-sales-forecasting.
