# Prompt log — BUS 3015 Project 3

Every prompt given to the AI coding agent (Claude Code), in order, verbatim.
These go into the presentation notes.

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

**Prompt 10** (asked about "Commit and push the notes and prompt log to the team repo?")

> do you mean push the presentation notes and slide or something else?

*What the agent did:* explained that the push covers the Word notes and the prompt log; the slides live as a shared deck, and a PDF of them can be added to the repo once final.

**Prompt 11**

> push them

*What the agent did:* committed the notes and prompt log and pushed them to `main`.

## 2026-11-27

**Prompt 12**

> explain to me what the code actually does

*What the agent did:* walked through each file and followed one button click from input to memo.

**Prompt 13** (with screenshots of the Canvas assignment page)

> i want to make sure we've covered anything and i'm aware of outstanding action items:
>
> 1. do i need an API key? if so, how much money should i expect it to be?
> 2. has the code actually be run or not yet? do i need the API key to do it?
> 3. i know i need to review the slides and the presentation notes.
>
> I have included everything else that is in the assignment that Professor Hu mentioned. please let me know if there is anything else i'm missing.

*What the agent did:* checked the assignment against what was built and listed the remaining action items.

**Prompt 14** (answering "Once your key is in .env, shall I run the app end to end and add the screenshot?")

> Yes, once it's in

*What the agent did:* checked whether the key file existed yet (without reading the key) and explained how to set it up.

**Prompt 15**

> does he specify which model API key we are to use (OpenAI vs. Anthropic vs. DeepSeek vs. another model)? could i get away with using DeepSeek or a free, open-source model?

*What the agent did:* confirmed the assignment names no provider and compared the alternatives on cost, privacy and effort to switch.

**Prompt 16**

> recall my BirthdayQuest project (now Gift Formula) - what is the model do we use for the "core" level game generation? can we use whatever that API key is for this because i am pretty sure it is free.

*What the agent did:* checked another of the user's projects (without reading any key values) and found it uses the paid Claude API, and that no key is stored on this computer for it.

## 2026-11-29

**Prompt 17**

> can you give me the link to the Claude API credits spot?

*What the agent did:* gave the links to the Claude Console billing and API key pages.

**Prompt 18**

> when i linked my Claude account, it said that because I have the Claude $100 Max plan, it includes $100 of free API credits per month, so we can use those. See if its working now

*What the agent did:* checked for credentials on this computer (none found yet) and explained the one remaining step: creating a key and saving it in `.env`.

**Prompt 19** (with a screenshot of the Console's "identity federation" pop-up)

> i just want to create one, what does this mean?

*What the agent did:* explained that identity federation is for apps running on cloud servers, and that a local app like ours should use "Continue with an API key".

**Prompt 20**

> where do i paste it?

*What the agent did:* created an empty `.env` from the template and opened it in Notepad for the user to paste the key into.

**Prompt 21**

> It's in

*What the agent did:* started checking the key and making a test call; the user stopped it partway.

**Prompt 22** (sent while the agent was stopped)

> wait, check again

*What the agent did:* confirmed the key's format without printing it, made a one-word test call (success), then ran the real forecast → rules → Claude pipeline for all three decisions and checked every memo's numbers against the rules.

**Prompt 23** (sent while the agent was working)

> when you finish with that, can you help me decide what model to run this on? I would use a new model for this, so it's Haiku 5.5, Sonnet 5.5, Opus 5.5, or Fable 5.2.
>
> I want your input on this, as I know we need to consider API credits too

*What the agent did:* ran the same three memo prompts on all four models, compared accuracy, length, speed and cost, and recommended one.

**Prompt 24**

> is there a meaningful difference in output quality or no?

*What the agent did:* compared the twelve memos side by side for accuracy, judgment, tone and format slips.

**Prompt 25**

> can we do the following:
>
> * use Opus 5.5 for the class demo to show off the polished version
> * if necessary, show a breakdown in the slides of the cost of this under different models (Fable 5.2 vs. Opus 5.5 vs. Sonnet 5.5 vs. Haiku 5.5) on a per week and per year basis (the same breakdown you showed me above)

*What the agent did:* kept Opus 5.5, added a no-jargon line to the system prompt and a server-side refusal fallback, re-tested all three decisions, added a "Choosing the LLM" slide with per-memo, weekly and yearly costs, corrected the slide's cost line to the measured ~1¢, and updated the notes.

**Prompt 26** (with a screenshot of the app before a run)

> 1. screenshot included
> 2. i can update the slides
> 3. why did you build an actual app though? was that a requirement or a decision you made?

*What the agent did:* noted the screenshot shows the app before clicking Run, and explained that an interactive app is a stated requirement while Streamlit was a design choice among the allowed formats.

**Prompt 27** (with a screenshot of the app after a full run)

> 1. new screenshot
> 2. ok perfect, just wanted to check

*What the agent did:* put the new, sharper screenshot on the demo slide.

**Prompt 28** (answering "Push the code fix, notes and logs to the team repo?")

> Yes, push them

*What the agent did:* committed the prompt fix, refusal fallback, updated notes and logs, and pushed them to `main`.

**Prompt 29**

> once that's done, open the locally hosted application in Chrome and output the slides as a .PDF and the notes as a .PDF.
>
> I will then have GPT Astra 6.2 check over everything and output changes that remain on any front.
>
> then I'll come back to you with next steps and action items for this.

*What the agent did:* opened the running app in Chrome, rendered the current slides to a PDF, and exported the Word notes to PDF, saving both in `presentation/`.

**Prompt 30** (sent while the agent was working)

> give me the prompt, too

*What the agent did:* wrote a review prompt for another AI model to check the slides, notes and code against the assignment and rubric. Its exact text is in `evidence/review_prompt_gpt_astra.txt`; GPT Astra 6.2's reply is not in our files.

**Prompt 31** (pasted into the agent)

> The submission-revision instruction beginning "Prepare our BUS 3015 Project 3, “Retail Demand Planner,” for submission." Full verbatim text: `evidence/prompt_31_submission_instruction.txt`.

*What the agent did:* moved the app's range to a validation-based ±10% rule of thumb, scoped markdowns to the whole store in the prompt, rebuilt the model-selection slide, recovered every prompt and the benchmark memos from the session log, recorded a new live run for slide 11, added tests, and regenerated the slides PDF and Word notes.

**Prompt 32**

> Commit the working tree changes with a sensible message.

*What the agent did:* committed the revisions to `main`.

**Prompt 33**

> Push it

*What the agent did:* pushed the commit to the team repository.

**Prompt 34**

> can i see the locally hosted version?

*What the agent did:* started the app locally and gave the address.

**Prompt 35**

> start the localhost for this build

*What the agent did:* restarted the app from the pushed commit.

## 2026-11-30

**Prompt 36** (with a screenshot of a group text from a teammate about his interface changes)

> Luis said he went through and made some changes. Please handle whatever i need to do on my end to make sure everything is good

*What the agent did:* pulled the teammate's interface commit (`6be7180`), re-ran all checks, restarted the app, and confirmed the slides and notes still matched.

**Prompt 37** (answering "Re-capture slide 11 and the notes screenshot in the new dark UI?")

> Yes, re-capture

*What the agent did:* recorded a new live run in the new interface (`evidence/live_run_2026-11-30.md`) and updated slide 11 and the notes.

**Prompts 38–47** (November 30): questions about what Luis wanted to see, next steps, committing and pushing, adding a PowerPoint copy, launching the app, editing workflow, and getting an editable PowerPoint export from the deck. Exact wording and results are in the presentation notes, section 3a.

**Prompt 48** (sent while working)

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

**Prompt 49** (sent while working)

> Also in the notes, leave a little note of who is responsible for each time:  
>
> * Matthew is slides 1-6
> * Luis 7-11
> * Dakota 12-16

*What the agent did:* added the presenter to the notes' intro and to every slide heading.

Not reproduced: the November 17–23 planning chat (claude.ai), whose transcript we don't have; its decisions are in the handoff brief `project-3-brief.md` attached to Prompt 1.

---

## Prompts the app sends to the LLM

These are built in `rules.py`. The system prompt is fixed; the user prompt is filled in from the model's forecast and the rule-layer decision, and its final "Task" line changes with the tier (stockout risk / overstock risk / balanced). The app shows the exact prompt sent under "What was sent to the LLM".

Versions: (1) benchmark, commits `f333e92`–`cc619b2`, used for the 12 comparison memos; (2) 2026-11-29 16:04 UTC, adds the "internal systems" line, used for the Opus re-test and the earlier demo screenshot; (3) the submission version, which labels markdowns as a whole-store total and the range as a rule of thumb, used for the slide-11 run in `evidence/live_run_2026-11-29.md`. The presentation notes (section 3c) print all three.
