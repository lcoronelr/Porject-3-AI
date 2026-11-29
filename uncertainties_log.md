# Uncertainties and design decisions — for the reflection section

Moments where the coding agent's code or advice needed checking, and how each was resolved.

## 2026-11-23

1. **Random train/test split would leak the future.**
   Sales are a time series. A random split lets the model train on weeks that come after the weeks it is tested on.
   *Resolution:* the test set is the final 26 weeks of the data; training uses only earlier weeks.

2. **Lag features can leak the answer.**
   "Last week's sales" is the strongest predictor, but it must come only from weeks before the one being predicted.
   *Resolution:* each lag is looked up by date within the same store and department (sales from 1, 2, 3, 4 and 52 weeks earlier), so the target week is never included. The app builds the same features from history only.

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

7. **Code was first tested on made-up stand-in data** because the Kaggle files need a login to download.
   *Resolution:* no metric from stand-in data is reported anywhere; all reported metrics come from a run on the real files.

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

12. **Some weekly sales are negative.**
    1,285 of 421,570 rows (0.3%) have negative weekly sales, most likely weeks where returns exceeded sales in a small department.
    *Resolution:* kept in training and testing, since they are real outcomes and dropping them would flatter the metrics. The rule layer floors any negative forecast at $0 before comparing it with inventory.

13. **The model chosen on validation was not the best on the test set.**
    The neural network won on the validation weeks (MAE $1,876 vs. $1,925), so it was chosen. On the test weeks, linear regression was slightly better (MAE $1,445 vs. $1,477).
    *Resolution:* the neural network was kept. Switching after seeing test results would use the test set to choose the model, and the test score would no longer be an honest estimate. The two models are close, which suggests the extra complexity of the neural network adds little here.

14. **The model beats naive guesses, but only modestly.**
    Test MAE: neural network $1,477; "same as last week" $1,595 (7.4% worse); "same week last year" $1,751. R² is 0.984, but the baselines also reach 0.975, because big departments are always big.
    *Resolution:* the presentation leads with MAE against the baselines, not R². The typical (median) miss is 8.8% of a department's weekly sales, on an average of $16,376 per department-week.

15. **The model leans low.**
    It under-forecast 63% of department-weeks in the test period; the chain total came in under actual in 20 of 26 weeks and 2.0% short overall. Under-forecasting means under-ordering and stockouts.
    *Resolution:* stated as a limitation. The safety-stock slider in the app (default 15%) is the business control that absorbs this bias.

16. **Holidays the data doesn't flag are missed.**
    The week of July 4, 2012 had $51.2M in chain sales against a $47.8M forecast. The dataset only flags Super Bowl, Labor Day, Thanksgiving and Christmas weeks.
    *Resolution:* stated as a limitation; adding July 4 and other events as features is a possible improvement.

17. **A forecast that looked wrong was checked against history.**
    The app's first run (Store 1, Dept 1, week of Nov 2, 2012) forecast $37,867, 57% above the recent four-week average, which looked like an error.
    *Resolution:* the department's history showed the same week in 2011 jumped to $39,886 before falling back, and 2012 sales had been climbing toward it. The model had learned a real early-November spike, and the app flags it as a demand spike for the manager.

18. **Teammates' installs could break the saved model.**
    A model saved with one scikit-learn version may not load, or may behave differently, under another.
    *Resolution:* `requirements.txt` pins the exact versions used for training.

## 2026-11-29

19. **The cost estimate on the slides was a guess until the first real call.**
    Before an API key existed, the slides said a memo cost "under a cent".
    *Resolution:* real calls measured about 1¢ and 4 seconds per memo on Opus 5.5 (about 450 input and 390 output tokens). The slides and notes now use the measured figure.

20. **Which LLM to use was tested, not assumed.**
    The same three prompts went to Haiku 5.5, Sonnet 5.5, Opus 5.5 and Fable 5.2. Every memo's numbers were checked against the rules' output: all four models were fully accurate, and cost per memo ranged from $0.0005 (Haiku) to $0.019 (Fable).
    *Resolution:* Opus 5.5 for the demo (most polished); Haiku 5.5 noted as the cost-effective choice at chain scale (about $74 a year vs. $1,487). Caveat: three memos per model is a small sample.

21. **Test memos leaked internal jargon.**
    Two test memos (Haiku and Opus) told the manager what "the rule layer" decided, which means nothing to a store manager.
    *Resolution:* one line added to the system prompt ("Do not mention internal systems such as the model or the rule layer"). A re-test of all three decisions on Opus 5.5 showed no jargon, correct numbers, and 161–176 words each.

22. **A refusal would have left the manager with no memo.**
    *Resolution:* the API call now sets a server-side fallback, so if Claude's safety checks ever decline a request, it is retried on a suitable fallback model in the same call. The app already showed the forecast and decision even if the memo failed.
