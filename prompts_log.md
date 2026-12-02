# Prompt log — BUS 3015 Project 3

The prompts to the AI coding agent (Claude Code) that shaped the application, the analysis, the slides or the notes, in order, verbatim.
Routine ones (starting the app, setting up the API key, committing and pushing, short confirmations) are left out, and the numbers count only the prompts shown here. The same prompts are in the presentation notes, section 3a.

We used Claude to help make the slides and notes. We then went through both ourselves, and revised and edited them.

## 2026-11-23

**Prompt 1** (with the handoff brief `project-3-brief.md` attached)

> please help me continue working on this project

*What the agent did:* read the brief, saw that no idea had been chosen, and asked which idea, which prediction target, and which LLM API to use.

**Prompt 2** (with a screenshot of idea 4, "Retail demand planner", from the planning chat)

> this is our problem and this is our datasetthis is our problem and this is our dataset: 
>
> https://www.kaggle.com/c/walmart-recruiting-store-sales-forecasting

*What the agent did:* set up a Python environment, wrote the training script (`train.py`), the shared feature code (`features.py`), the decision rules (`rules.py`) and the Streamlit app (`app.py`).

**Prompt 3** (answering "Which LLM API should the app call?")

> Claude (Anthropic)

*What the agent did:* wrote `llm.py`, which sends the rule layer's prompt to Claude (model `claude-opus-5-5`) and returns the memo, with the API key read from a local `.env` file.

## 2026-11-26

**Prompt 4** (with the Canvas assignment page attached as a PDF)

> here is the assignment. what do we actually need to do?

*What the agent did:* summarized the deliverables, requirements and rubric, and mapped each to what was already built.

**Prompt 5** (with a screenshot of the team GitHub repository and the file `Features data set.csv`)

> i have a GitHub repository in the screenshot below. this is where we should commit the code because i have two teammates on this project.
>
> I have included the new dataset here and uploaded the relevant file.
>
> https://www.kaggle.com/datasets/manjeetsingh/retaildataset

*What the agent did:* cloned the team repository, moved the code into it, changed the data loader for the new dataset's file names and day/month/year dates, added a README with setup steps for teammates, and committed to `main`.

**Prompt 6** (with the three dataset files attached)

> here are the files

*What the agent did:* moved the sales and stores files into `data/`, checked they load, trained the model on the real data, checked the results (bias, a suspicious forecast, the baselines), ran the app on the real model, pinned package versions, and committed the trained model.

**Prompt 7** (answering "Shall I start on the slides and presentation notes?")

> Start the slides

*What the agent did:* drafted a 15-slide deck with speaker notes. It computed two extra checks for the slides (errors by store type, Labor Day week error), checked the chart colors with a color-blindness validator, and flagged the IHL Group statistic as unverified because the source page could not be opened.

**Prompt 8** (answering "Shall I write the Word presentation notes next?")

> Write the notes

*What the agent did:* wrote `presentation/Presentation_Notes.docx`: talking points for each slide, a technical appendix, every prompt (to the agent and from the app to the LLM), the dataset link, and references. It checked the file by exporting it to PDF through Word.

## 2026-11-27

**Prompt 9**

> explain to me what the code actually does

*What the agent did:* walked through each file and followed one button click from input to memo.

**Prompt 10**

> does he specify which model API key we are to use (OpenAI vs. Anthropic vs. DeepSeek vs. another model)? could i get away with using DeepSeek or a free, open-source model?

*What the agent did:* confirmed the assignment names no provider and compared the alternatives on cost, privacy and effort to switch.

## 2026-11-29

**Prompt 11** (sent while the agent was working)

> when you finish with that, can you help me decide what model to run this on? I would use a new model for this, so it's Haiku 5.5, Sonnet 5.5, Opus 5.5, or Fable 5.2.
>
> I want your input on this, as I know we need to consider API credits too

*What the agent did:* ran the same three memo prompts on all four models, compared accuracy, length, speed and cost, and recommended one.

**Prompt 12**

> is there a meaningful difference in output quality or no?

*What the agent did:* compared the twelve memos side by side for accuracy, judgment, tone and format slips.

**Prompt 13**

> can we do the following:
>
> * use Opus 5.5 for the class demo to show off the polished version
> * if necessary, show a breakdown in the slides of the cost of this under different models (Fable 5.2 vs. Opus 5.5 vs. Sonnet 5.5 vs. Haiku 5.5) on a per week and per year basis (the same breakdown you showed me above)

*What the agent did:* kept Opus 5.5, added a no-jargon line to the system prompt and a server-side refusal fallback, re-tested all three decisions, added a "Choosing the LLM" slide with per-memo, weekly and yearly costs, corrected the slide's cost line to the measured ~1¢, and updated the notes.

**Prompt 14** (with a screenshot of the app before a run)

> 1. screenshot included
> 2. i can update the slides
> 3. why did you build an actual app though? was that a requirement or a decision you made?

*What the agent did:* noted the screenshot shows the app before clicking Run, and explained that an interactive app is a stated requirement while Streamlit was a design choice among the allowed formats.

**Prompt 15**

> once that's done, open the locally hosted application in Chrome and output the slides as a .PDF and the notes as a .PDF.
>
> I will then have GPT Astra 6.2 check over everything and output changes that remain on any front.
>
> then I'll come back to you with next steps and action items for this.

*What the agent did:* opened the running app in Chrome, rendered the current slides to a PDF, and exported the Word notes to PDF, saving both in `presentation/`.

**Prompt 16** (pasted into the agent)

> The submission-revision instruction beginning "Prepare our BUS 3015 Project 3, “Retail Demand Planner,” for submission." Full verbatim text: `evidence/prompt_31_submission_instruction.txt`.

*What the agent did:* moved the app's range to a validation-based ±10% rule of thumb, scoped markdowns to the whole store in the prompt, rebuilt the model-selection slide, recovered every prompt and the benchmark memos from the session log, recorded a new live run for slide 11, added tests, and regenerated the slides PDF and Word notes.

## 2026-11-30

**Prompt 17** (with a screenshot of a group text from a teammate about his interface changes)

> Luis said he went through and made some changes. Please handle whatever i need to do on my end to make sure everything is good

*What the agent did:* pulled the teammate's interface commit (`6be7180`), re-ran all checks, restarted the app, and confirmed the slides and notes still matched.

**Prompt 18** (sent while working)

> can you make the following changes to the slides and notes: 
>
> Changes to ask claude for on the slides:  
>
> 1. Add names to slide 1 –– Dakota Gordon, Matthew Steuerman, Luis Coronel  
>
> 2. Verify the $1.73T figure and verify the source on the year & update on the sources slide 
>
> 3. Delete optional from the AI model comparison slide 
>
>  
> Changes to ask for on Notes:  
>
> 1. Update presentation notes to include names and updated figures 
>
> 2.

*What the agent did:* added the names to slide 1 and the notes; verified $1.73 trillion and 6.5% of global retail sales against IHL Group's own September 10, 2025 release and cited it (Buzek, 2025) in place of the unverifiable Chain Store Age placeholder; removed "optional" from slide 10.

## 2026-12-01

**Prompt 19**

> can you generate scripts for the presentation?

*What the agent did:* wrote `presentation/Presentation_Script.docx`, a timed script for the three speakers with demo directions and likely questions (`abfad58`).

Not reproduced: the November 17–23 planning chat (claude.ai), whose transcript we don't have; its decisions are in the handoff brief `project-3-brief.md` attached to Prompt 1.

---

## Prompts the app sends to the LLM

These are built in `rules.py`. The system prompt is fixed; the user prompt is filled in from the model's forecast and the rule-layer decision, and its final "Task" line changes with the tier (stockout risk / overstock risk / balanced). The app shows the exact prompt sent under "What was sent to the LLM".

Versions: (1) benchmark, commits `f333e92`–`cc619b2`, used for the 12 comparison memos; (2) 2026-11-29 16:04 UTC, adds the "internal systems" line, used for the Opus re-test and the earlier demo screenshot; (3) the submission version, which labels markdowns as a whole-store total and the range as a rule of thumb, used for the slide-11 run in `evidence/live_run_2026-11-29.md`. The presentation notes (section 3c) print all three.
