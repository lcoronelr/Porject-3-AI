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
    *Check added 2026-11-29:* a row count alone can't show the dates are right, so we ran a check that tells the two readings apart: 05/02/2010 parses as Friday 5 February 2010, and every date in both files is a Friday exactly 7 days after the previous one (sales: 143 weeks to 26 Oct 2012; store conditions: 182 weeks to 26 Jul 2013). Read month-first, 253,414 of the 421,570 sales dates fail to parse and the rest fall on mixed weekdays.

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
    *Resolution:* the presentation leads with MAE against the baselines, not R². The median miss on the test weeks is 8.8% of a department's weekly sales (median of |actual − forecast| / |actual| over test rows with |actual| ≥ $1,000), on an average of $16,376 per department-week. See entry 23 for why the app no longer uses this test figure for its range.

15. **The model leans low.**
    It under-forecast 63% of department-weeks in the test period; the chain total came in under actual in 20 of 26 weeks and 2.0% short overall. Under-forecasting means under-ordering and stockouts.
    *Resolution:* stated as a limitation. The safety-stock slider in the app (default 15%) is the business control that absorbs this bias.

16. **Holidays the data doesn't flag are missed.**
    The week of July 4, 2012 had $51.2M in chain sales against a $47.8M forecast. The dataset only flags Super Bowl, Labor Day, Thanksgiving and Christmas weeks.
    *Resolution:* stated as a limitation; adding July 4 and other events as features is a possible improvement.

17. **A forecast that looked wrong was checked against history.**
    The app's first run (Store 1, Dept 1, week of Nov 2, 2012) forecast $37,867, 57% above the recent four-week average, which looked like an error.
    *Resolution:* the department's history showed the same week in 2011 jumped to $39,886 before falling back, and 2012 sales had been climbing toward it. The app flags it as a demand spike for the manager.
    *Correction 2026-11-29:* this check showed the forecast is plausible, not that it was right. The +57% compares the forecast with the previous four weeks' average ($24,061). The comparable 2011 figure is the week of 4 Nov 2011 at 61% above its own previous four-week average ($24,702); week over week it was +26% ($31,580 → $39,886). That week is also the forecast's "same week last year" input. Sales data end 26 Oct 2012, so the accuracy of the 2 Nov 2012 forecast is unknown.

18. **Teammates' installs could break the saved model.**
    A model saved with one scikit-learn version may not load, or may behave differently, under another.
    *Resolution:* `requirements.txt` pins the exact versions used for training.

## 2026-11-29

19. **The cost estimate on the slides was a guess until the first real call.**
    Before an API key existed, the slides said a memo cost "under a cent".
    *Resolution:* real calls measured about 1¢ and 4 seconds per memo on Opus 5.5 (about 450 input and 390 output tokens). The slides and notes now use the measured figure.
    *Detail 2026-11-29:* "4 seconds" is the mean of the three benchmark calls (3.8, 5.0, 3.7 s); the cost is $0.009676 per memo unrounded (1,362 input and 1,179 output tokens over three memos at $4/$20 per million).

20. **Which LLM to use was tested, not assumed.**
    The same three prompts went to Haiku 5.5, Sonnet 5.5, Opus 5.5 and Fable 5.2. Every memo's numbers were checked against the rules' output: every model reproduced every figure it was given, and cost per memo ranged from $0.0005 (Haiku) to $0.019 (Fable).
    *Precision added 2026-11-29:* "fully accurate" overstated it. Figures were reproduced correctly, but some memos added their own interpretations (Opus and Fable said the store-wide markdowns would raise this department's demand; Sonnet offered to find transfer stores), Sonnet ran over 180 words once and Fable twice, and the start of one Sonnet memo was lost from the log. Full record: evidence/llm_benchmark_2026-11-29.md.
    *Resolution:* Opus 5.5 for the demo (most polished); Haiku 5.5 noted as the cost-effective choice at chain scale (about $74 a year vs. $1,487). Caveat: three memos per model is a small sample.

21. **Test memos leaked internal jargon.**
    Two test memos (Haiku and Opus) told the manager what "the rule layer" decided, which means nothing to a store manager.
    *Resolution:* one line added to the system prompt ("Do not mention internal systems such as the model or the rule layer"). A re-test of all three decisions on Opus 5.5 showed no jargon, correct numbers, and 161–176 words each.

22. **A refusal would have left the manager with no memo.**
    *Resolution:* the API call now sets a server-side fallback, so if Claude's safety checks ever decline a request, it is retried on a suitable fallback model in the same call. The app already showed the forecast and decision even if the memo failed.

23. **The app's "likely range" was built from the test set and read like a probability.**
    The ±8.8% band came from the final model's median miss on the test weeks, then was used for future-facing ranges and called "likely".
    *Resolution:* train.py now sets the band from the chosen model fit on training weeks only, measured on the validation weeks: 10.25%. The test figure (8.8%) stays as a retrospective result. The app, prompt and memo call it a rule of thumb, not a probability; on the test weeks about half of actuals (55%) fell inside it. Retraining reproduced every earlier metric and prediction exactly.

24. **A memo can get every number right and still add a claim.**
    The markdown figure is a whole-store total, but test memos said it would lift this department's demand.
    *Resolution:* the prompt now labels markdowns as a whole-store total and asks the memo to have the manager check whether the promotion covers the department. A live run on 2026-11-29 did exactly that (evidence/live_run_2026-11-29.md). A second run on 2026-11-30, after the interface update, did the same (evidence/live_run_2026-11-30.md); that run is the one on slide 11.

25. **Some inputs are known only in hindsight.**
    Training and testing used each target week's recorded temperature, fuel price, CPI and unemployment; a live forecast would have forecasts or last-published values. The early-stopping holdout inside the neural network is a random 10% of training rows, separate from the chronological validation weeks.
    *Resolution:* audited and disclosed (notes appendix 2.4). No target leakage was found: lags are date-matched within store and department, the target week never enters its own features, and scalers are fit on training rows only.

26. **The prompt record needed reconciling with the session log.**
    *Resolution:* all 30 coding-agent prompts were checked word for word against the Claude Code session log (typos kept), the review prompt given to GPT Astra 6.2 and the submission instruction were added, and the benchmark and production versions of the app's prompts are now told apart. The November 17–23 planning chat is not in our files, so its prompts are not reproduced.

27. **The headline statistic was unverified.**
    The $1.73 trillion inventory-distortion figure came from a Chain Store Age link that automated tools could not open (HTTP 403), so the slide carried "[verify figure]" and a "[year]" placeholder.
    *Resolution (2026-11-30):* checked against IHL Group's own release (Greg Buzek, September 10, 2025): "$1.73 trillion annually due to inventory distortion (the cost of out-of-stocks and overstocks)", "6.5% of global retail sales", described as IHL's 2025 research. Slide 2, the notes and both reference lists now cite that release (Buzek, 2025). It is one firm's estimate, which the notes say.

