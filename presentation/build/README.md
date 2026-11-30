# Rebuilding the submission files

**Slides.** The editable deck is the team's Slides artifact on claude.ai; `presentation/slides_src/` is a copy of its files
(`project/deck.json`, `deck.css`, one HTML file per slide, speaker notes in each slide's `<aside>`) plus the one image the
deck uses (`images/<blob id>.png`). To print the PDF:

```powershell
python presentation\build\build_deck_pdf.py <folder holding project/> b553404215b848a78e4224b19373a7e4=presentation\slides_src\images\b553404215b848a78e4224b19373a7e4.png
& "C:\Program Files\Google\Chrome\Application\chrome.exe" --headless=new --no-pdf-header-footer --virtual-time-budget=15000 --print-to-pdf=presentation\Retail_Demand_Planner_Slides.pdf <folder>\export.html
```

**Notes.** `presentation/build/notes/build.js` writes the Word file; it reads verbatim prompts and run records from `evidence/`.

```powershell
cd presentation\build\notes; npm install; node build.js ..\..\Presentation_Notes.docx
```

The PDF preview (`presentation/Presentation_Notes.pdf`) is exported from that DOCX by Word (Save As PDF).

**PowerPoint copy.** `presentation/Retail_Demand_Planner_Slides.pptx` is the deck's own PowerPoint export (editable text,
tables and speaker notes), made from the Slides deck page's export option. After changing the deck, export it again and
replace this file. PowerPoint substitutes fonts if Space Grotesk and Inter aren't installed. A picture-only fallback can be
built with `presentation/build/build_pptx.js` (see its header).
