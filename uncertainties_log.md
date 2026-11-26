# Uncertainties and design decisions — for the reflection section

Moments where the coding agent's code or advice needed checking, and how each was resolved.

## 2026-11-23

1. **Random train/test split would leak the future.**
   Sales are a time series. A random split lets the model train on weeks that come after the weeks it is tested on.
   *Resolution:* the test set is the final 26 weeks of the data; training uses only earlier weeks.

2. **Lag features can leak the answer.**
   "Last week's sales" is the strongest predictor, but it must come only from weeks before the one being predicted.
   *Resolution:* all lags are built with a shift within each store-department series, so the target week is never included. The app builds the same features from history only.

3. **Is the model actually better than a naive guess?**
   A high R² is easy on this data because big departments are always big.
   *Resolution:* `train.py` reports two naive baselines (same as last week; same week last year) next to the models. The model only counts if it beats them.

4. **MarkDown columns are mostly missing.**
   Walmart only recorded markdowns from November 2011.
   *Resolution:* missing markdowns are treated as 0 (no promotion recorded), and this is stated as an assumption.

5. **The dataset has sales in dollars but no inventory.**
   The business problem is out-of-stocks and overstocks, but there is no stock data.
   *Resolution:* the app asks the user to type in the current inventory value; the rule layer compares it to the forecast. This is a stated limitation.

6. **The LLM could invent numbers.**
   *Resolution:* the rule layer (plain Python) makes the decision and computes every figure. The LLM only writes the memo from the figures it is given.

8. **The agent's first environment setup failed.**
   Creating the Python virtual environment inside the project folder broke because the folder path was longer than Windows allows.
   *Resolution:* the agent read the error, recreated the environment at a short path (`%USERPROFILE%\.venvs\bus3015-p3`), and confirmed the packages import.

9. **Series have missing weeks.**
   Some store-departments skip weeks, so "the previous row" is not always "the previous week".
   *Resolution:* lags are matched by calendar date, not by row position; rows without last week's or last year's sales are left out of training, and the app refuses to forecast them instead of guessing.

## 2026-11-26

10. **The dataset changed to a Kaggle re-upload with different conventions.**
    The team switched to "Retail Data Analytics" (manjeetsingh/retaildataset), the same Walmart data with different file names, dates written day/month/year (05/02/2010 = 5 February 2010), and blanks written as `NA`.
    If the dates were read month-first, about half of them would silently become wrong dates or fail, and every lag feature would be off.
    *Resolution:* the loader reads dates with an explicit day/month/year format, which errors on anything else, and was checked on the real features file: 45 stores, weekly from 5 Feb 2010 to 26 Jul 2013, 8,190 rows. The app shows a clear message naming any missing file.

11. **Data files are kept out of the repository.**
    *Resolution:* each teammate downloads the CSVs from Kaggle (README step 2). This keeps the dataset's source and license with Kaggle and keeps the repo small.

7. **Code was first tested on made-up stand-in data** because the Kaggle files need a login to download.
   *Resolution:* no metric from stand-in data is reported anywhere; all reported metrics come from a run on the real files.
