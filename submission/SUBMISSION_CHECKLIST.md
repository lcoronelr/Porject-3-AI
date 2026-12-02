# Project 3 submission checklist (Retail Demand Planner)

**Due:** Wednesday, Dec 2, 2026, 11:59 pm on Canvas (file upload). Canvas lists the assignment as available until Dec 4, 11:59 pm.

## Upload these two files

| # | Required by Canvas | File | Format | Status |
|---|---|---|---|---|
| 1 | Slides | `Retail_Demand_Planner_Slides.pdf` | PDF, 16 slides, 16:9 | Ready |
| 2 | Presentation notes, including the AI prompts and a dataset link | `Retail_Demand_Planner_Presentation_Notes.docx` | Word (.docx) | Ready |

Contents of the notes file:
- A note that Claude helped make the slides and notes, and that the team revised and edited both
- Talking points for each slide, with the presenter named: Matthew 1–6, Luis 7–11, Dakota 12–16
- Technical appendix (sections 2.1–2.8)
- AI prompts (section 3): the 19 main coding-agent prompts (3a; routine ones are left out), the review prompt (3b), and the app's LLM prompts (3c)
- Dataset link (section 4), a clickable link to https://www.kaggle.com/datasets/manjeetsingh/retaildataset
- References in APA 7 (section 5)

## Supporting files (not required, so don't upload them unless asked)

| File | Format | Use |
|---|---|---|
| `supporting/Presentation_Notes.pdf` | PDF | Preview of the notes, the same content as the .docx |
| `supporting/Retail_Demand_Planner_Slides.pptx` | PowerPoint | Editable deck with speaker notes, for presenting |
| `supporting/Presentation_Script.docx` | Word | Script for presenters, timed at about 12:50 |

## Before class

- Start the app before class: `.\.venv\Scripts\streamlit.exe run app.py` (http://localhost:8501). The first load takes about 15 seconds.
- `.env` must hold a working API key. If the API fails, slide 11 shows a real run.
