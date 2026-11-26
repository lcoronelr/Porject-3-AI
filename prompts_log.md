# Prompt log — BUS 3015 Project 3

Every prompt given to the AI coding agent (Claude Code), in order, verbatim.
These go into the presentation notes.

## 2026-11-23

**Prompt 1** (with the handoff brief `project-3-brief.md` attached)

> please help me continue working on this project

*What the agent did:* read the brief, saw that no idea had been chosen, and asked which idea, which prediction target, and which LLM API to use.

**Prompt 2** (with a screenshot of idea 4, "Retail demand planner", from the planning chat)

> this is our problem and this is our dataset:
> https://www.kaggle.com/c/walmart-recruiting-store-sales-forecasting

*What the agent did:* set up a Python environment, wrote the training script (`train.py`), the shared feature code (`features.py`), the decision rules (`rules.py`) and the Streamlit app (`app.py`).

**Prompt 3** (answering "Which LLM API should the app call?")

> Claude (Anthropic)

*What the agent did:* wrote `llm.py`, which sends the rule layer's prompt to Claude (model `claude-opus-5-5`) and returns the memo, with the API key read from a local `.env` file.

**Prompt 4** (after switching the coding agent's model)

> continue working in Opus 5.5

*What the agent did:* resumed the same step.

## 2026-11-26

**Prompt 5** (with the Canvas assignment page attached as a PDF)

> here is the assignment. what do we actually need to do?

*What the agent did:* summarized the deliverables, requirements and rubric, and mapped each to what was already built.

**Prompt 6** (with a screenshot of the team GitHub repository and the file `Features data set.csv`)

> i have a GitHub repository in the screenshot below. this is where we should commit the code because i have two teammates on this project.
>
> I have included the new dataset here and uploaded the relevant file.
>
> https://www.kaggle.com/datasets/manjeetsingh/retaildataset

*What the agent did:* cloned the team repository, moved the code into it, changed the data loader for the new dataset's file names and day/month/year dates, added a README with setup steps for teammates, and committed to `main`.

**Prompt 7** (with the three dataset files attached)

> here are the files

*What the agent did:* moved the sales and stores files into `data/`, checked they load, trained the model on the real data, checked the results (bias, a suspicious forecast, the baselines), ran the app on the real model, pinned package versions, and committed the trained model.

**Prompt 8** (answering "Shall I start on the slides and presentation notes?")

> Start the slides

*What the agent did:* drafted a 15-slide deck with speaker notes. It computed two extra checks for the slides (errors by store type, Labor Day week error), checked the chart colors with a color-blindness validator, and flagged the IHL Group statistic as unverified because the source page could not be opened.

**Prompt 9** (answering "Shall I write the Word presentation notes next?")

> Write the notes

*What the agent did:* wrote `presentation/Presentation_Notes.docx`: talking points for each slide, a technical appendix, every prompt (to the agent and from the app to the LLM), the dataset link, and references. It checked the file by exporting it to PDF through Word.

---

## Prompts the app sends to the LLM

These are built in `rules.py`. The system prompt is fixed; the user prompt is filled in from the model's forecast and the rule-layer decision, and its final "Task" line changes with the tier (stockout risk / overstock risk / balanced). The app shows the exact prompt sent under "What was sent to the LLM".
