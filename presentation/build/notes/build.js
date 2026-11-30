// Builds the BUS 3015 Project 3 presentation notes (.docx).
// Usage (from this folder):  npm install   then   node build.js ../../Presentation_Notes.docx
// Verbatim prompt texts and run records are read from ../../../evidence/ so they are never retyped.
const fs = require("fs");
const path = require("path");
const {
  Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType, Table, TableRow, TableCell,
  WidthType, ShadingType, BorderStyle, LevelFormat, Footer, PageNumber, ExternalHyperlink, PageBreak, ImageRun,
} = require("docx");

const REPO = path.resolve(__dirname, "..", "..", "..");
const EV = (f) => fs.readFileSync(path.join(REPO, "evidence", f), "utf8").replace(/\r\n/g, "\n");

const FONT = "Calibri";
const INK = "14262B";
const BLUE = "2366A8";

// --- inline markup: **bold**, *italic*, [text](url) ---
function runs(text, base = {}) {
  const out = [];
  const re = /\*\*(.+?)\*\*|\*(.+?)\*|\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g;
  let last = 0, m;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(new TextRun({ text: text.slice(last, m.index), ...base }));
    if (m[1]) out.push(new TextRun({ text: m[1], bold: true, ...base }));
    else if (m[2]) out.push(new TextRun({ text: m[2], italics: true, ...base }));
    else out.push(new ExternalHyperlink({ link: m[4], children: [new TextRun({ text: m[3], style: "Hyperlink", ...base })] }));
    last = re.lastIndex;
  }
  if (last < text.length) out.push(new TextRun({ text: text.slice(last), ...base }));
  return out;
}
const P = (t, opts = {}) => new Paragraph({ children: runs(t), spacing: { after: 120 }, ...opts });
const H1 = (t) => new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun(t)] });
const H2 = (t) => new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun(t)] });
const H3 = (t) => new Paragraph({ heading: HeadingLevel.HEADING_3, children: [new TextRun(t)] });
const B = (t, level = 0) => new Paragraph({ numbering: { reference: "bullets", level }, children: runs(t), spacing: { after: 60 } });
const N = (t) => new Paragraph({ numbering: { reference: "numbers", level: 0 }, children: runs(t), spacing: { after: 60 } });
// A verbatim prompt or output: indented, shaded, left rule. Plain text (no markup parsing).
const Q = (t, keep = true) => new Paragraph({
  children: [new TextRun({ text: t, font: "Consolas", size: 18 })],
  indent: { left: 360 }, spacing: { before: 20, after: 20 }, keepNext: keep, keepLines: true,
  shading: { type: ShadingType.CLEAR, fill: "F1EEE6", color: "auto" },
  border: { left: { style: BorderStyle.SINGLE, size: 12, color: BLUE, space: 8 } },
});
// keepLast: keep the block's last line with the paragraph after it
const QS = (lines, keepLast = false) => lines.map((t, i) => Q(t, keepLast || i < lines.length - 1));
// Long verbatim text: keep-with-next off so Word can break it across pages
const QL = (text) => text.split("\n").map((t) => Q(t, false));
const Note = (t) => new Paragraph({ children: runs(t, { color: "5C6669", italics: true }), spacing: { after: 120 } });
const Gap = () => new Paragraph({ children: [], spacing: { after: 60 } });

// --- tables ---
const border = { style: BorderStyle.SINGLE, size: 4, color: "C9C2B2" };
const borders = { top: border, bottom: border, left: border, right: border };
function table(widths, rows, { keep = false, size } = {}) {
  const total = widths.reduce((a, b) => a + b, 0);
  return new Table({
    width: { size: total, type: WidthType.DXA },
    columnWidths: widths,
    rows: rows.map((r, i) => new TableRow({
      tableHeader: i === 0,
      cantSplit: true,
      children: r.map((c, j) => new TableCell({
        borders,
        width: { size: widths[j], type: WidthType.DXA },
        shading: i === 0 ? { type: ShadingType.CLEAR, fill: "E3EBF4", color: "auto" } : undefined,
        margins: { top: 50, bottom: 50, left: 90, right: 90 },
        children: [new Paragraph({
          keepNext: keep && i < rows.length - 1,
          children: runs(String(c), { ...(i === 0 ? { bold: true } : {}), ...(size ? { size } : {}) }),
          alignment: j > 0 && /^[$−≈\d]/.test(String(c)) ? AlignmentType.RIGHT : AlignmentType.LEFT,
        })],
      })),
    })),
  });
}

const presenter = (n) => (n <= 6 ? "Matthew" : n <= 11 ? "Luis" : "Dakota");
const slide = (n, title, points) => [H2(`Slide ${n}. ${title} · presented by ${presenter(n)}`), ...points.map((p) => (typeof p === "string" ? B(p) : p))];
const shot = fs.readFileSync(path.join(REPO, "evidence", "live_run_2026-11-30_app.png"));

// --- verbatim records ---
const liveRun = EV("live_run_2026-11-30.md");
const section = (md, head) => md.split(`## ${head}`)[1].split("\n## ")[0].trim();
const memoHead = liveRun.match(/## (Memo \((\d+) words\))/);
const liveMemo = section(liveRun, memoHead[1]);
const memoWords = memoHead[2];
const liveSystem = section(liveRun, "System prompt sent").split("\n\n").pop();
const liveUser = section(liveRun, "User prompt sent");
const reviewPrompt = EV("review_prompt_gpt_astra.txt").trim();
const instruction31 = EV("prompt_31_submission_instruction.txt").trim();

const BENCH_SYSTEM = "You are a replenishment analyst at a large retail chain writing to a store department manager. Write a short, practical memo in plain business English. Use only the figures provided; do not invent numbers, products, suppliers or dates. All inventory and sales figures are dollars at retail value. Format: a one-line subject, a two-sentence summary, then 3 to 4 bullet-point actions. End with one sentence on the forecast's uncertainty. Under 180 words.";

const children = [
  new Paragraph({ heading: HeadingLevel.TITLE, children: [new TextRun("Retail Demand Planner")] }),
  P("**Presentation notes · BUS 3015 Project 3: Business Automation**"),
  P("Dakota Gordon, Matthew Steuerman, Luis Coronel · December 2026"),
  Gap(),
  table([2200, 7160], [
    ["Item", "Details"],
    ["Dataset", "Retail Data Analytics (Singh, n.d.), Kaggle: [https://www.kaggle.com/datasets/manjeetsingh/retaildataset](https://www.kaggle.com/datasets/manjeetsingh/retaildataset)"],
    ["Original source", "Walmart Recruiting – Store Sales Forecasting competition (Walmart, 2014), Kaggle: [https://www.kaggle.com/c/walmart-recruiting-store-sales-forecasting](https://www.kaggle.com/c/walmart-recruiting-store-sales-forecasting). We used the Singh copy, not the competition files."],
    ["Prediction", "Next week’s sales, in dollars, for one store department (regression)"],
    ["Model", "Neural network (scikit-learn MLPRegressor; Pedregosa et al., 2011), chosen over linear regression on validation error"],
    ["LLM", "Claude Opus 5.5 (Anthropic, 2026b), one logical request per run"],
    ["App", "Streamlit web app running locally; loads the saved model, never retrains"],
    ["Coding agent", "Claude Code (Anthropic, 2026a)"],
  ]),
  Gap(),
  P("These notes give the supporting detail for each slide, a technical appendix, every AI prompt we used, and our sources."),
  P("**Who presents what:** Matthew Steuerman, slides 1–6 · Luis Coronel, slides 7–11 · Dakota Gordon, slides 12–16. Each slide heading below names its presenter."),

  H1("1. Talking points by slide"),

  ...slide(1, "Retail Demand Planner", [
    "Every week, each department in a store decides how much to order. Order too little and shelves go empty; order too much and cash sits in the stockroom.",
    "We built an app that forecasts next week’s sales for a department, compares the forecast with the stock on hand, and has an AI model write the manager a replenishment memo, all from one click.",
    "The faint lines behind the title are our real results: weekly totals of actual sales (solid) and our forecast (dashed) over the six test months.",
  ]),
  ...slide(2, "The business problem", [
    "IHL Group, a retail research firm, estimates that out-of-stocks and overstocks together, which it calls inventory distortion, cost retailers worldwide about $1.73 trillion a year, roughly 6.5% of global retail sales (Buzek, 2025). This is IHL’s 2025 estimate, from its September 10, 2025 release. It is one firm’s research, not an independent count, and covers all retail.",
    "Both mistakes cost money. Under-ordering loses the sale and can lose the customer. Over-ordering ties up cash and usually ends in markdowns.",
    "A better forecast of next week’s demand helps on both sides, which is why it is our prediction target. One caution: the data record sales, not demand. When a shelf was empty, the lost demand never shows up in the numbers.",
  ]),
  ...slide(3, "Our solution: the four-step pipeline", [
    "This follows the assignment’s pipeline: business data → machine-learning prediction → decision/LLM processing → business output.",
    "**Data:** the user picks a store, department and week, and can adjust that week’s conditions (holiday, temperature, fuel price, whole-store markdowns) and the inventory on hand.",
    "**Predict:** the saved neural network forecasts next week’s sales. The rough ±10% range around it is the model’s median miss on validation weeks, a rule of thumb rather than a probability.",
    "**Decide:** plain Python rules compare the forecast plus a safety buffer with inventory and choose stockout risk, overstock risk or balanced.",
    "**Write:** that decision chooses which instructions go to Claude, which writes the memo.",
    "Training is a separate script (train.py). The app only loads the saved model file, as the assignment requires, and nothing is copied between tools.",
  ]),
  ...slide(4, "The data", [
    "Retail Data Analytics on Kaggle (Singh, n.d.) is a re-upload of the data Walmart released for a 2014 forecasting competition (Walmart, 2014): real weekly sales for 45 stores, broken down by department.",
    "Three files: weekly sales by store and department (421,570 rows); store type and size (45 rows); and weekly conditions per store (holiday flag, temperature, fuel price, five markdown columns, CPI, unemployment; 8,190 rows).",
    "Exact coverage: sales run 143 weeks, Friday February 5, 2010 to Friday October 26, 2012; the conditions file runs 182 weeks, to July 26, 2013. 81 departments; 3,331 store-department series.",
    "Data issues we handled: dates are written day/month/year; markdowns are blank before November 2011, which we treat as no markdown; CPI and unemployment are blank for the latest weeks, which we fill forward from the last known value; 1,285 rows (0.3%) have negative sales, probably returns, which we kept because they are real outcomes.",
  ]),
  ...slide(5, "The model", [
    "Target: next week’s sales in dollars for one store department. This is regression, so we use mean absolute error (MAE) and R², not accuracy.",
    "**Time split:** history only Feb 2010 – Jan 2011 (it supplies “same week last year”); train Feb 4, 2011 – Jan 27, 2012 (148,123 rows); validate Feb 3 – Apr 27, 2012 (37,321); test May 4 – Oct 26, 2012 (74,389).",
    "**Inputs:** recent sales (last week, two weeks ago, the four-week average), the same week last year, holiday flag, temperature, fuel price, total markdowns, CPI, unemployment, store size and type, week of year. Every lag is matched by date within the same store and department.",
    "**Models:** linear regression and a two-layer neural network (64 and 32 units), both in scikit-learn (Pedregosa et al., 2011). We kept the one with lower validation MAE, refit it on all weeks before May 2012 (185,444 rows), and scored it once on the test weeks.",
    "**Realism caveat:** for the week being forecast we used that week’s recorded temperature, fuel price, CPI and unemployment. A live forecast would use predicted or last-published values, so live accuracy could be somewhat lower (appendix 2.4).",
  ]),
  ...slide(6, "How well it forecasts", [
    "The table puts the model choice and the final result side by side. Lower is better in every cell.",
    "Validation (Feb–Apr 2012): neural network $1,876, linear regression $1,925; the naive guesses $1,996 (same as last week) and $2,047 (same week last year). We kept the network.",
    "Test (May–Oct 2012): network $1,477, linear regression $1,445, same as last week $1,595 (the network is 7% better), same week last year $1,751 (16% better).",
    "**Why we kept the validation winner:** we chose before looking at the test months. Switching after seeing test results would turn the test into a second validation set, so its score would no longer be an honest estimate. The two models are close; linear regression would be a reasonable, simpler choice.",
    "**Why not lead with R²:** it is 0.984, but the naive guesses also reach about 0.975 because big departments are always big.",
    "On test weeks the median miss was 8.8% of a department’s weekly sales. That is a retrospective result; the app’s range uses the validation figure (10.25%), which was fixed before the test (appendix 2.3).",
  ]),
  ...slide(7, "Where it misses", [
    "Each point adds up, for one test week, every department-week the model could forecast (those with last week’s and last year’s sales): 74,389 of the 76,903 department-weeks in the test period, 2,827 to 2,891 a week. Actual and forecast use exactly the same rows.",
    "The forecast follows the ups and downs but sits below actual in 20 of 26 weeks, 2.0% short in total. Department by department, it under-forecasts 63% of the time (mean error −$323).",
    "Why it matters: a low forecast pushes toward ordering too little. The 15% safety buffer is a policy setting that leans against this; we did not measure how well it works.",
    "The biggest miss is the week of July 4 (dated July 6, 2012): $51.2M actual vs. $47.8M forecast. The holiday flag covers only Super Bowl, Labor Day, Thanksgiving and Christmas. Week of year and last year’s sales give the model the season, but nothing marks July 4 itself.",
  ]),
  ...slide(8, "From forecast to decision", [
    "Stock target = forecast × (1 + safety stock %). Stockout risk if inventory is below the target; overstock risk if inventory is more than 1.5 × the target; balanced otherwise. Extra flags: holiday weeks, and a forecast more than 25% above or below the last four weeks’ average.",
    "The 15% default and the 1.5× line are policy choices, not values the model learned. All amounts are dollars at retail value, because the data have sales dollars, not units.",
    "“Stockout risk” means inventory is below our target. It is a warning, not an observed stockout; we never see actual shelf stock.",
    "**Before acting, a manager checks:** orders already on the way, supplier lead time, and which items and how many units the dollar amount should buy.",
    "**Worked example:** Store 1, department 1, week of November 2, 2012 (the first week after the sales data end). Forecast $37,867; target $43,547; with $24,100 on hand the suggested order is $19,447. A held-out example of how forecast error changes the order is in appendix 2.6.",
  ]),
  ...slide(9, "The LLM step", [
    "This meets the LLM requirement: one API call that uses the model’s prediction to produce a business output.",
    "**Design choice:** the LLM doesn’t decide or calculate anything. Python computes the range, target, decision and order amount; Claude turns them into a memo.",
    "The system prompt fixes the format (subject, two-sentence summary, three or four actions, one sentence on uncertainty, under 180 words) and forbids invented numbers, products, suppliers or dates. Since November 29 it also says the range is a rule of thumb, not a probability, and that the markdowns are a whole-store total that may not apply to this department. Full prompts: section 3c.",
    "**One logical request per click:** model claude-opus-5-5 at low effort. The Anthropic SDK retries automatically (up to two more attempts) after a connection error, rate limit or server error. If Opus declines the request for safety reasons, the server-side fallback re-runs it on Anthropic’s recommended fallback model inside the same call. Any other failure leaves the forecast and decision on screen without a memo. The app shows which model wrote the memo.",
    "The API key is read from a local .env file that is never committed.",
  ]),
  ...slide(10, "Choosing the LLM", [
    "We sent the same three prompts (stockout, balanced and overstock for Store 1, department 1) to all four Claude models with the same settings on November 29, 2026, and checked every figure against what the rules computed. These runs used the original system prompt.",
    "**Numbers:** every model reproduced every figure we supplied. **Additions:** some memos added correct arithmetic of their own, and some added interpretations we did not supply, such as the markdowns lifting this department’s demand. **Length:** Sonnet ran over 180 words once, Fable twice. **Writing:** we preferred Opus’s prose; that is our judgment, not a measurement.",
    "Costs are projected API charges only, from the token counts the API reported and the published prices (Anthropic, n.d.). Full calculation in appendix 2.8. With three memos per model, the quality differences may be partly run-to-run variation.",
  ]),
  ...slide(11, "The app (live demo)", [
    "Everything on the slide comes from one run of the current app on November 30, 2026, after Luis’s interface update: Store 1, department 1, week of November 2, 2012, $24,100 on hand, 15% safety stock. The full memo and exact prompt are below.",
    "**Demo path (about one minute):** pick Store 1, department 1; the week defaults to November 2, 2012. Click “Run forecast and draft memo”. Read the forecast, the rough range and the decision banner, then the memo’s subject and first action, then open “What was sent to the LLM”.",
    "**Optional if time allows:** set inventory to 120,000 and run again; the decision flips to overstock and the memo turns calm.",
    "**If the network fails:** the forecast and decision still appear without the memo, and slide 11 shows the full run.",
    new Paragraph({ children: [new ImageRun({ type: "png", data: shot, transformation: { width: 560, height: Math.round(560 * shot.readUInt32BE(20) / shot.readUInt32BE(16)) } })], spacing: { before: 80, after: 60 } }),
    Note("Screenshot of the run above (evidence/live_run_2026-11-30_app.png). Values: forecast $37,867; rough range $33,986–$41,749; 0.6 weeks of cover; stockout risk; suggested order $19,447."),
    P(`**The memo from that run (verbatim, ${memoWords} words):**`, { keepNext: true }),
    Note("The memo’s wording changes from run to run; the forecast, range, decision and order do not. The November 29 run with the earlier interface is kept in evidence/live_run_2026-11-29.md."),
    ...QL(liveMemo),
  ]),
  ...slide(12, "Limitations", [
    "**It leans low:** under-forecasts 63% of department-weeks; the chain total ran 2.0% low.",
    "**No July 4 flag:** that week was missed by $3.4M chain-wide. The season reaches the model only through week of year and last year’s sales. Local events are invisible. Temperature is an input, but weather surprises beyond it are not captured.",
    "**Holidays are harder:** our only holiday test week, Labor Day (September 7, 2012), had a $1,921 average miss per department vs. $1,460 in other test weeks. There is no Thanksgiving or Christmas in the test months, so we make no claim about the busiest season.",
    "**Hindsight inputs:** temperature, fuel price, CPI and unemployment for the target week are recorded values; live use would need forecasts or last-published figures.",
    "**No inventory data:** the decision depends on a stock figure the manager types in, in dollars at retail rather than units.",
    "**Narrow data:** one anonymized chain, 2010–2012; a department needs last week’s and last year’s sales, otherwise the app says it can’t forecast.",
    "The ±10% range is a rule of thumb: on test weeks about half of actuals (55%) fell inside it.",
  ]),
  ...slide(13, "Safety, privacy and ethics", [
    "**Automation bias:** a confident memo is easy to follow without checking. The app only recommends; a person places the order, and the numbers are shown beside the memo.",
    "**LLM additions:** a memo can get every number right and still add a claim we never supplied. In our tests some memos said the $18,342 of markdowns would lift this department’s demand, but that figure is a whole-store total. We now label it in the prompt and the memo asks the manager to check whether the promotion covers the department (the November 29 and 30 runs do exactly that).",
    "**Privacy and confidentiality:** the data are aggregated by store and department, with no customer information. The real issue is business confidentiality: sales data go to an outside AI provider, so a company would need an agreement on retention. API keys stay out of code.",
    "**Uneven errors:** type-C stores were under-forecast in 70% of their department-weeks (average miss $977), type A 64% ($1,734), type B 59% ($1,264); counts in appendix 2.5. Type-C misses are smaller in dollars because those stores sell less, but lean low more often. We did not observe inequity, lost sales or stockouts; the concern is that blind trust would push smaller stores toward under-ordering more often, so errors should be monitored by store group.",
    "**Jobs:** a tool like this shifts the replenishment planner’s work from calculating to reviewing.",
  ]),
  ...slide(14, "Working with the coding agent", [
    "We built the app with Claude Code, logged every prompt (section 3a), and recorded each time we doubted its work and how we checked it (uncertainties_log.md).",
    "**Dates:** the files write 05/02/2010 for February 5. A row count can’t prove dates are parsed correctly, so we checked what distinguishes the two readings: 05/02/2010 parses as Friday, February 5, 2010; every date in both files is a Friday exactly 7 days after the previous one (143 sales weeks; 182 weeks of store conditions, 45 stores × 182 = 8,190 rows). Read month-first, 253,414 of 421,570 sales dates would not parse at all and the rest would fall on scattered weekdays.",
    "**Model choice:** linear regression edged out the network on the test set. We kept the validation winner, because choosing by test results would leak the test set into the decision.",
    "**A suspicious forecast:** +57% looked like a bug. That figure compares the November 2, 2012 forecast with the average of the four weeks before. The history showed the same department’s week of November 4, 2011 at $39,886: 61% above its own previous four-week average, and 26% above the week before ($31,580). So the forecast follows a real pattern, and that week is also its “same week last year” input. The check showed the forecast was plausible, not that it was right: our sales data end October 26, 2012, so its accuracy is unknown. The app now flags spikes.",
    "**Setup failure:** the first Python environment broke on Windows’ path-length limit. The agent read the error, moved the environment to a short path, and confirmed the packages loaded.",
    "**What stayed uncertain:** the memo comparison rests on three prompts per model; and the forecast-time realism issue (hindsight weather and CPI) was disclosed rather than fixed.",
    "**Lesson:** code that runs without errors isn’t necessarily correct. The date issue would never have raised an error, just produced wrong answers.",
    "[Add our own experience: a moment one of us disagreed with the agent or rejected a suggestion.]",
  ]),
  ...slide(15, "Takeaways", [
    "A department manager gets a forecast, an order decision and a ready memo in one click, while a person stays in charge of the order.",
    "Be clear about the size of the gain: about 7% less error than the simplest guess, and an 8.8% median miss on the test months. We have not measured savings or avoided stockouts; that would need inventory data.",
    "Next steps: add an events calendar so weeks like July 4 aren’t missed, correct the low bias, and connect real inventory counts in units instead of a typed-in dollar number.",
  ]),
  ...slide(16, "References", [
    "All sources are in APA 7th edition (section 5). The dataset link is the Singh (n.d.) Kaggle page; Walmart (2014) is the original competition. The $1.73 trillion figure cites IHL Group’s own release (Buzek, 2025), which we read; the Chain Store Age write-up of it could not be opened for checking, so we cite the original.",
  ]),

  new Paragraph({ children: [new PageBreak()] }),
  H1("2. Technical appendix"),

  H3("2.1 Data, dates and splits"),
  B("Sales: 421,570 rows, 143 weekly dates (Fridays) from February 5, 2010 to October 26, 2012. Conditions: 8,190 rows, 45 stores × 182 Fridays, February 5, 2010 to July 26, 2013."),
  B("Date check we ran: 05/02/2010 → Friday, February 5, 2010; every date in both files is a Friday; every gap between consecutive dates is exactly 7 days."),
  B("Rows with last week’s and last year’s sales (forecast-eligible): 259,833. Train 148,123 (Feb 4, 2011 – Jan 27, 2012); validation 37,321 (Feb 3 – Apr 27, 2012); final refit 185,444 (train + validation); test 74,389 (May 4 – Oct 26, 2012)."),

  H3("2.2 Model selection and results (MAE: lower is better)"),
  table([3560, 2000, 2000, 1800], [
    ["Model", "Validation MAE", "Test MAE", "Test R²"],
    ["Neural network (chosen)", "$1,876", "$1,477", "0.984"],
    ["Linear regression", "$1,925", "$1,445", "0.983"],
    ["Guess: same as last week", "$1,996", "$1,595", "0.975"],
    ["Guess: same week last year", "$2,047", "$1,751", "0.974"],
  ], { keep: true }),
  Note("Validation: models fit on the training weeks only. Test: models refit on train + validation, scored once. Holiday-weighted MAE, the competition’s measure that counts holiday weeks five times (Walmart, 2014), on test: network $1,537, linear $1,469, last week $1,672, last year $1,762. Retraining with the current train.py reproduces every figure and every test prediction exactly (random_state 42)."),

  H3("2.3 How the percentage error and the app’s range are defined"),
  B("Formula: median over department-weeks of |actual − forecast| ÷ |actual|. The denominator is each row’s own actual sales; the aggregate is a median, not a mean."),
  B("Rows with |actual| under $1,000 are left out, because zero, near-zero and negative weeks make a percentage meaningless. Test: 62,894 of 74,389 rows kept; 11,495 left out (4 zero, 111 negative, 11,380 positive under $1,000); no negative week reached $1,000 in size."),
  B("**8.8%** (8.83%) = final model on the test weeks. Retrospective only; reported, never used to build forward-looking output."),
  B("**10.25%** = the chosen model fit on training weeks only, measured on the validation weeks (31,797 rows kept of 37,321). The app uses this for its rough range, because it was fixed before the test weeks were touched. The previous version of the app used the 8.8% test figure; we changed that."),
  B("Displayed endpoints: unrounded forecast × (1 ± 0.1025023), rounded to whole dollars only for display (e.g. $37,867.20 → $33,986 to $41,749). The label rounds the percentage to 10%."),
  B("It is a heuristic, not a confidence interval. Retrospective check on the test weeks (rows with |actual| ≥ $1,000): 54.7% of actuals fell inside the ±10.25% band and 49.2% inside ±8.83%, about half, as you would expect from a median."),

  H3("2.4 Forecast-time information, leakage and validation design"),
  table([2200, 4060, 3100], [
    ["Input for target week t", "Where the value comes from", "Known before ordering?"],
    ["Sales lags (t−1, t−2, 4-week average, t−52)", "Actual sales of earlier weeks, matched by date within store and department; the 4-week average uses t−1 to t−4 only (fewer if weeks are missing)", "Yes, once week t−1 closes (assumes ordering right after the week ends)"],
    ["Holiday flag", "Dataset calendar flag for week t", "Yes (planned calendar)"],
    ["Markdowns", "Recorded promotion amounts for week t, whole store; blank before Nov 2011 set to 0", "Planned in advance, so plausibly yes; recorded values may differ from plans"],
    ["Temperature", "Recorded average for week t", "No: would need a weather forecast"],
    ["Fuel price", "Recorded average for week t", "Roughly (current price), but trained on the recorded value"],
    ["CPI, unemployment", "Recorded value for week t; latest blanks forward-filled from earlier weeks (past to future only)", "No: published with a delay; live use would need the last published figure"],
    ["Store size, type, week of year", "Static or calendar", "Yes"],
  ], { size: 19 }),
  B("Result: no target leakage. The week being forecast never enters its own features, scalers and the target transform are fit inside the pipeline on training rows only, and the test weeks were used once. The realism limit is the hindsight weather, fuel, CPI and unemployment; we disclose it rather than claim live accuracy."),
  B("The test is a rolling one-week-ahead check: each test forecast uses the actual sales of the week before, which become available as each week closes. The model is not refit during the 26 test weeks."),
  B("Early stopping vs. validation: the network’s own early stopping holds back a random 10% of whatever rows it is being fit on (shuffled, not chronological), scores R² on it after each pass, and stops after 10 passes without an improvement of 0.0001, keeping the best weights (53 passes in the final model). That is separate from the chronological February–April 2012 validation period, which chose the model and set the range."),
  P("**One held-out prediction, traced end to end** (Store 1, department 1, week of October 26, 2012):", { keepNext: true }),
  B("Raw files: sales “26/10/2012” = $27,390.81; earlier rows 19/10/2012 $24,185.27, 12/10 $22,764.01, 05/10 $21,904.47, 28/09 $18,947.81, 28/10/2011 $31,579.90. Conditions for 26/10/2012: 69.16 °F, $3.506 fuel, markdowns summing to $4,985.77, CPI 223.44, unemployment 6.573%, not a holiday. Store 1: type A, 151,315 sq ft."),
  B("Features: lag_1 $24,185; lag_2 $22,764; 4-week average $21,950 (Sept 28 – Oct 19); lag_52 $31,580; week 43. Standardized with means from the 185,444 refit rows (e.g. lag_1 mean $16,497), type one-hot encoded."),
  B("Prediction: $27,312 vs. actual $27,391, a $79 miss. The test runs this same pipeline over all 74,389 rows."),

  H3("2.5 Where it misses"),
  B("Bias: mean error −$323 per department-week; under-forecast in 62.7% of department-weeks; chain total under actual in 20 of 26 weeks (−2.0%)."),
  table([1800, 1500, 2200, 1900, 1960], [
    ["Store type", "Stores", "Test department-weeks", "Under-forecast", "Average miss (MAE)"],
    ["A", "22", "38,250", "64%", "$1,734"],
    ["B", "17", "28,788", "59%", "$1,264"],
    ["C", "6", "7,351", "70%", "$977"],
  ], { keep: true }),
  Note("Average actual weekly sales per department-week: A $20,497, B $12,451, C $10,301. Frequency and size together: type C leans low most often, but its misses are smallest in dollars."),
  B("Labor Day week (September 7, 2012, 2,884 department-weeks): MAE $1,921 vs. $1,460 for the other 25 test weeks. This is our only flagged holiday in the test period."),
  B("July 4 week (July 6, 2012): $51.23M actual vs. $47.84M forecast across the forecast-eligible rows."),

  H3("2.6 Decision rules and a held-out order example"),
  B("Stock target = forecast × (1 + safety %), slider 0–50%, default 15%. Stockout risk: inventory < target, suggested order = target − inventory. Overstock risk: inventory > 1.5 × target, excess = inventory − target. Balanced otherwise. Flags: holiday week; forecast more than 25% above or below the 4-week average."),
  P("**Example with a hypothetical inventory.** Store 1, department 1, week of June 8, 2012: the test week for this department whose miss (−8.1%) was closest to the 8.8% median. Inventory is not in the data, so we assume $10,000 on hand.", { keepNext: true }),
  table([3960, 2700, 2700], [
    ["", "Using the forecast", "If we had known actual sales"],
    ["Sales (forecast / actual)", "$16,237", "$17,666"],
    ["Stock target (× 1.15)", "$18,672", "$20,316"],
    ["Suggested order (target − $10,000)", "$8,672", "$10,316"],
  ], { keep: true }),
  B("Each $1 the forecast is too low lowers the order by $1.15: here $1,429 × 1.15 = $1,643. The target still exceeded actual sales by $1,006, so on paper the buffer covered this miss. In the October 5, 2012 week (a 14.3% miss: forecast $18,772, actual $21,904) the target of $21,588 fell $317 short of actual sales. Neither case includes stock already on order or lead times."),

  H3("2.7 How the app calls the LLM"),
  B("One logical request per click: client.beta.messages.create(model=\"claude-opus-5-5\", max_tokens=16000, output_config={effort: \"low\"}, betas=[\"server-side-fallback-2026-07-01\"], fallbacks=\"default\")."),
  B("Retries: the Anthropic SDK retries automatically (default max_retries = 2) on connection errors, timeouts, 429 rate limits and 5xx errors, so one click can send up to three HTTP requests. These are not counted in the cost projections."),
  B("Fallback: only if Opus 5.5 declines for safety reasons does the API re-run the same request on Anthropic’s recommended fallback model inside the same call; fallback attempts bill at that model’s rates. response.model names whichever model wrote the memo, and the app displays it. The November 29 run was written by claude-opus-5-5."),
  B("Failure handling: a missing key, rejected key, rate limit, connection error, API error, refusal without a fallback, or empty reply raises an error; the app catches it and still shows the forecast and decision. Tested with mocks and in the real Streamlit script (tests/test_pipeline.py)."),

  H3("2.8 LLM comparison (November 29, 2026; same 3 prompts per model)"),
  table([1500, 1300, 1900, 1900, 2760], [
    ["Model", "Figures reproduced", "Over 180 words", "Unsupported additions", "Other"],
    ["Haiku 5.5", "All (3/3)", "0 (132–158)", "None noted", "Said “rule layer” once; computed $6,453 above target itself (correct)"],
    ["Sonnet 5.5", "All checked*", "1 (192)", "Offered to find transfer stores itself", "*Stockout memo’s opening lost from our log"],
    ["Opus 5.5", "All (3/3)", "0 (154–174)", "Markdowns “may push demand higher”", "Said “rule layer” once; computed the 57% jump (correct); range “likely to fall”"],
    ["Fable 5.2", "All (3/3)", "2 (181, 189)", "Markdowns “likely to add to demand”", "Clearest reasoning about the range"],
  ], { keep: true, size: 19 }),
  Note("“Figures reproduced” means every number we supplied appeared correctly; derived numbers are listed separately. Our preference for Opus’s writing is a subjective judgment. These runs used the benchmark prompt (section 3c); all memos are in evidence/llm_benchmark_2026-11-29.md."),
  P("**Cost per memo and at chain scale** (projected API charges only):", { keepNext: true }),
  table([1700, 1900, 1700, 1300, 1300, 1460], [
    ["Model", "Tokens in / out (3 memos)", "Mean per memo, unrounded", "Rounded, used", "Per week", "Per year"],
    ["Haiku 5.5", "1,362 / 2,628", "$0.0004834", "$0.00048", "$1.42", "$74"],
    ["Sonnet 5.5", "1,362† / ≈1,128", "≈$0.00467", "$0.00467", "$13.77", "$716"],
    ["Opus 5.5", "1,362 / 1,179", "$0.0096760", "$0.0097", "$28.60", "$1,487"],
    ["Fable 5.2", "1,362 / 1,149", "$0.0189520", "$0.01895", "$55.87", "$2,905"],
  ], { keep: true, size: 19 }),
  B("Prices per million input/output tokens (Anthropic, n.d., checked November 29, 2026): Haiku 5.5 $0.10/$0.50, Sonnet 5.5 $2/$10, Opus 5.5 $4/$20, Fable 5.2 $8/$40. Output tokens include the model’s internal thinking, which is why Haiku’s are high."),
  B("Calculation: mean per memo = (input tokens × input price + output tokens × output price) ÷ 1,000,000 ÷ 3. That mean was rounded as shown, then × 421,570 ÷ 143 = 2,948.04 memos a week (one per department-week, the data’s average), then × 52. Example: Opus (1,362 × $4 + 1,179 × $20) ÷ 1,000,000 ÷ 3 = $0.009676 → rounded $0.0097 → × 2,948.04 = $28.60 a week → × 52 = $1,487 a year. Unrounded, Opus is $28.52 a week and $1,483 a year; the other three agree with or without rounding."),
  B("†Sonnet: the per-memo token line for its stockout memo was lost; its output total (1,127–1,129) follows from the surviving average, and its input is assumed equal to the other models’ 458 tokens for that prompt."),
  B("Not included: retries, fallback attempts, prompt changes after the benchmark, staff time or infrastructure. These are API charges, not total operating cost."),
  B("Speed: Opus’s “about 4 seconds” is the mean of the three benchmark calls (3.8, 5.0 and 3.7 s, wall clock including network). The revised-prompt re-test took 4.3, 6.0 and 3.9 s. The November 30 slide-11 run took about 5 seconds from click to finished memo (checked once a second)."),

  new Paragraph({ children: [new PageBreak()] }),
  H1("3. AI prompts used"),
  P("Two kinds of prompts appear here: prompts we gave AI assistants while building and reviewing the project (3a, 3b), and the prompts the running app sends to the Claude API (3c)."),
  H2("3a. Prompts given to the coding agent (Claude Code)"),
  P("Every prompt we typed to the coding agent, in order and word for word (typos kept), recovered from the agent’s session log. Bracketed notes describe attachments; prompts marked “sent while working” were queued while the agent was busy."),
  Note("Earlier planning (November 17–23) happened in a separate claude.ai chat whose transcript we do not have, so its prompts are not reproduced here. Its decisions are summarized in the handoff brief (project-3-brief.md) attached to Prompt 1."),
  ...[
    ["1", "November 23, with the handoff brief project-3-brief.md attached", ["please help me continue working on this project"], "Read the brief; asked which idea, prediction target and LLM to use."],
    ["2", "With a screenshot of the “Retail demand planner” idea from the planning chat", ["this is our problem and this is our datasetthis is our problem and this is our dataset: ", "", "https://www.kaggle.com/c/walmart-recruiting-store-sales-forecasting"], "Set up Python; wrote the training script, feature code, decision rules and Streamlit app."],
    ["3", "Answering “Which LLM API should the app call?”", ["Claude (Anthropic)"], "Wrote the Claude API call, with the key read from a local .env file."],
    ["4", "After switching the agent’s model", ["continue working in Opus 5.5"], "Resumed the same step."],
    ["5", "November 26, with the assignment page attached as a PDF", ["here is the assignment. what do we actually need to do?"], "Summarized deliverables, requirements and rubric, mapped to what was built."],
    ["6", "With a screenshot of our GitHub repository and the features file attached", ["i have a GitHub repository in the screenshot below. this is where we should commit the code because i have two teammates on this project. ", "", "I have included the new dataset here and uploaded the relevant file. ", "", "https://www.kaggle.com/datasets/manjeetsingh/retaildataset"], "Moved the code into the team repository, adapted the loader to the new dataset, added setup instructions, committed."],
    ["7", "With the three dataset files attached", ["here are the files"], "Trained on the real data, checked the results, pinned package versions, committed the trained model."],
    ["8", "Answering “Shall I start on the slides and presentation notes?”", ["Start the slides"], "Drafted the 15-slide deck with speaker notes and charts."],
    ["9", "Answering “Shall I write the Word presentation notes next?”", ["Write the notes"], "Wrote the first version of this document."],
    ["10", "Asked about “Commit and push the notes and prompt log to the team repo?”", ["do you mean push the presentation notes and slide or something else?"], "Explained the push covers the Word notes and prompt log, not the slides."],
    ["11", "", ["push them"], "Committed and pushed the notes and prompt log."],
    ["12", "November 27", ["explain to me what the code actually does"], "Walked through each file and one button click from input to memo."],
    ["13", "With screenshots of the Canvas assignment page", ["i want to make sure we've covered anything and i'm aware of outstanding action items: ", "", "1. do i need an API key? if so, how much money should i expect it to be?", "2. has the code actually be run or not yet? do i need the API key to do it? ", "3. i know i need to review the slides and the presentation notes.", "", "", "I have included everything else that is in the assignment that Professor Hu mentioned. please let me know if there is anything else i'm missing."], "Checked the assignment against the work and listed remaining action items."],
    ["14", "", ["Yes, once it's in"], "Checked for the key file (none yet) and explained how to set it up."],
    ["15", "", ["does he specify which model API key we are to use (OpenAI vs. Anthropic vs. DeepSeek vs. another model)? could i get away with using DeepSeek or a free, open-source model?"], "Confirmed no provider is required; compared options on cost, privacy and effort."],
    ["16", "", ["recall my BirthdayQuest project (now Gift Formula) - what is the model do we use for the \"core\" level game generation? can we use whatever that API key is for this because i am pretty sure it is free."], "Checked the other project without reading key values: it uses the paid Claude API."],
    ["17", "November 29", ["can you give me the link to the Claude API credits spot?"], "Gave the Console billing and API key links."],
    ["18", "", ["when i linked my Claude account, it said that because I have the Claude $100 Max plan, it includes $100 of free API credits per month, so we can use those. See if its working now"], "Found no key on the computer yet; explained the remaining step."],
    ["19", "With a screenshot of the Console’s identity-federation pop-up", ["i just want to create one, what does this mean?"], "Explained to choose “Continue with an API key” for a local app."],
    ["20", "", ["where do i paste it?"], "Created an empty .env file and opened it in Notepad."],
    ["21", "", ["It's in"], "Started a key check and test call; stopped by the user."],
    ["22", "Sent while the agent was stopped", ["wait, check again"], "Confirmed the key works without printing it; ran the real pipeline for all three decisions on Opus 5.5 and checked every memo."],
    ["23", "Sent while working", ["when you finish with that, can you help me decide what model to run this on? I would use a new model for this, so it's Haiku 5.5, Sonnet 5.5, Opus 5.5, or Fable 5.2. ", "", "I want your input on this, as I know we need to consider API credits too"], "Ran the same three prompts on Haiku, Sonnet and Fable; compared figures, length, speed and cost."],
    ["24", "", ["is there a meaningful difference in output quality or no?"], "Compared the twelve memos side by side."],
    ["25", "", ["can we do the following: ", "", "* use Opus 5.5 for the class demo to show off the polished version", "* if necessary, show a breakdown in the slides of the cost of this under different models (Fable 5.2 vs. Opus 5.5 vs. Sonnet 5.5 vs. Haiku 5.5) on a per week and per year basis (the same breakdown you showed me above)"], "Kept Opus 5.5, added the no-jargon line to the system prompt and the server-side refusal fallback, re-tested on Opus, added the model-cost slide."],
    ["26", "With a screenshot of the app before a run", ["1. screenshot included", "2. i can update the slides", "3. why did you build an actual app though? was that a requirement or a decision you made?"], "Explained an interactive app is required; Streamlit was a design choice among the allowed formats."],
    ["27", "With a screenshot of the app after a full run", ["1. new screenshot", "2. ok perfect, just wanted to check"], "Put that screenshot on the demo slide (since replaced by the November 30 run)."],
    ["28", "Answering “Push the code fix, notes and logs to the team repo?”", ["Yes, push them"], "Committed and pushed the prompt fix, fallback, notes and logs."],
    ["29", "", ["once that's done, open the locally hosted application in Chrome and output the slides as a .PDF and the notes as a .PDF. ", "", "I will then have GPT Astra 6.2 check over everything and output changes that remain on any front. ", "", "then I'll come back to you with next steps and action items for this."], "Opened the app in Chrome and exported both PDFs."],
    ["30", "Sent while working", ["give me the prompt, too"], "Wrote the review prompt in 3b for another AI model."],
  ].flatMap(([n, ctx, lines, did]) => [
    P(`**Prompt ${n}**${ctx ? ` · ${ctx}` : ""}`, { spacing: { before: 160, after: 60 }, keepNext: true }),
    ...QS(lines, true),
    P(`*Result:* ${did}`, { spacing: { before: 60, after: 120 } }),
  ]),
  P("**Prompt 31** · November 29, the submission-revision instruction pasted into the coding agent", { spacing: { before: 160, after: 60 }, keepNext: true }),
  ...QL(instruction31),
  P("*Result:* the revisions described in these notes: validation-based range, store-level markdown wording, model-selection table, recovered prompts and benchmark records, a new live run for slide 11, tests, and regenerated slides and notes.", { spacing: { before: 60, after: 120 } }),

  ...[
    ["32", "November 29", ["Commit the working tree changes with a sensible message."], "Committed the revisions to main."],
    ["33", "", ["Push it"], "Pushed the commit to the team repository."],
    ["34", "", ["can i see the locally hosted version?"], "Started the app locally and gave the address."],
    ["35", "", ["start the localhost for this build"], "Restarted the app from the pushed commit."],
    ["36", "November 30, with a screenshot of a group text from a teammate about his interface changes", ["Luis said he went through and made some changes. Please handle whatever i need to do on my end to make sure everything is good"], "Pulled the teammate’s interface commit, re-ran all checks, restarted the app and confirmed the slides and notes still matched."],
    ["37", "Answering “Re-capture slide 11 and the notes screenshot in the new dark UI?”", ["Yes, re-capture"], "Recorded a new live run in the new interface and updated slide 11 and these notes."],
    ["38", "", ["was there anything else Luis wanted to see? he said he wanted something about documentation."], "Pointed to the live-run records in evidence/ and the teammate’s request to see a run."],
    ["39", "", ["so what do i do?"], "Listed the remaining steps."],
    ["40", "", ["commit and push them"], "Committed and pushed the updates."],
    ["41", "", ["can you upload a .pptx version of the slideshow to the github"], "Added a picture-only PowerPoint copy with speaker notes."],
    ["42", "", ["can you launch a locally hosted version of the github?"], "Started the app from the pushed version."],
    ["43", "Sent while working", ["is it easier for you to make everything or have you make the edits as we go?"], "Recommended sending edits in batches so all files are rebuilt together."],
    ["44", "", ["can you just make it editable or is that a big ask?"], "Found the deck’s built-in PowerPoint export and explained how to use it."],
    ["45", "With a .pptx file attached", ["here it is"], "Found the file was the existing picture-only copy, not the deck’s export."],
    ["46", "", ["Try again"], "Re-checked the file and confirmed it was the picture-only copy."],
    ["47", "With the deck’s exported .pptx attached", ["here"], "Checked the editable export in PowerPoint: 16 slides, editable text, tables and speaker notes."],
    ["48", "Sent while working", ["can you make the following changes to the slides and notes: ", "", "Changes to ask claude for on the slides:  ", "", "1. Add names to slide 1 –– Dakota Gordon, Matthew Steuerman, Luis Coronel  ", "", "2. Verify the $1.73T figure and verify the source on the year & update on the sources slide ", "", "3. Delete optional from the AI model comparison slide ", "", " ", "Changes to ask for on Notes:  ", "", "1. Update presentation notes to include names and updated figures ", "", "2."], "Added the names, verified the figure against IHL Group’s release and cited it, removed “optional”, and updated these notes."],
    ["49", "Sent while working", ["Also in the notes, leave a little note of who is responsible for each time:  ", "", "* Matthew is slides 1-6", "* Luis 7-11", "* Dakota 12-16"], "Added the presenter to every slide heading in these notes."],
  ].flatMap(([n, ctx, lines, did]) => [
    P(`**Prompt ${n}**${ctx ? ` · ${ctx}` : ""}`, { spacing: { before: 160, after: 60 }, keepNext: true }),
    ...QS(lines, true),
    P(`*Result:* ${did}`, { spacing: { before: 60, after: 120 } }),
  ]),

  H2("3b. Prompt given to a review assistant"),
  P("Written by the coding agent after Prompt 30 and given to GPT Astra 6.2 with the slides PDF, notes PDF, assignment PDF and uncertainties_log.md attached. GPT Astra’s reply is not in our records."),
  ...QL(reviewPrompt),

  H2("3c. Prompts the app sends to the LLM"),
  P("Built in rules.py. The system prompt is fixed; the user prompt is filled in from the forecast and the rule decision, and its final Task line depends on the decision. The app shows the exact prompt under “What was sent to the LLM”."),
  table([2300, 3200, 3860], [
    ["Version", "Dates in use", "What it produced"],
    ["1. Benchmark", "Nov 23 – Nov 29, 16:04 UTC", "The 12 comparison memos (Opus run via memo_test.py; Haiku, Sonnet, Fable via model_compare.py)"],
    ["2. No-jargon revision", "Nov 29, 16:04 UTC until this revision", "Version 1 + “Do not mention internal systems such as the model or the rule layer; write as the analyst.” Produced the 3-memo Opus re-test and the earlier slide-11 screenshot (team’s app run, Nov 29)"],
    ["3. Current (submission)", "From Nov 29 revision", "Version 2 + store-level markdown and range wording; user template changed as below. Produced the Nov 29 run and the slide-11 run on Nov 30 (rules.py unchanged since)"],
  ], { keep: true, size: 19 }),
  H3("Current system prompt (version 3; the slide-11 run used this text)"),
  ...QL(liveSystem),
  H3("Current user prompt (the slide-11 run used this text)"),
  ...QL(liveUser),
  H3("Task instruction for each decision (unchanged in all versions)"),
  P("**Stockout risk**", { keepNext: true }),
  ...QS(["The department is likely to run short. Write an urgent reorder memo: state the recommended order amount, ask the manager to place or expedite the order before the week starts, and suggest one fallback if the order cannot arrive in time (for example a transfer from a nearby store)."]),
  P("**Overstock risk**", { spacing: { before: 120, after: 60 }, keepNext: true }),
  ...QS(["The department is holding much more stock than it is forecast to sell. Write a memo to reduce excess: state the excess amount, tell the manager to pause or cut incoming orders, and suggest ways to move stock (markdown, promotion, or transfer to another store). Keep the tone calm, not alarmed."]),
  P("**Balanced**", { spacing: { before: 120, after: 60 }, keepNext: true }),
  ...QS(["Inventory is in line with forecast demand. Write a brief confirmation memo: no order change needed, keep the normal replenishment schedule, and name the one or two things worth watching this week."]),
  H3("Benchmark system prompt (version 1)"),
  ...QL(BENCH_SYSTEM),
  H3("Benchmark user prompts (version 1): the stockout payload in full"),
  ...QL([
    "Store 1 (type A), department 1, week of November 02, 2012.",
    "",
    "Model forecast of weekly sales: $37,867 (likely range $34,525 to $41,210; the model's typical miss is about 9%)",
    "Average weekly sales, last four weeks: $24,061",
    "Inventory on hand: $24,100 (0.6 weeks of cover)",
    "Stock target (forecast plus 15% safety stock): $43,547",
    "Planned markdowns this week: $18,342",
    "Decision from the rule layer: STOCKOUT RISK",
    "Recommended order: $19,447",
    "",
    "Things to mention if relevant:",
    "- Forecast is well above the recent four-week average (demand spike).",
    "",
    "Task: {stockout instruction above}",
  ].join("\n")),
  P("The other two benchmark payloads are identical except for these substitutions:", { keepNext: true }),
  B("**Balanced:** “Inventory on hand: $50,000 (1.3 weeks of cover)”; “Decision from the rule layer: BALANCED”; “Recommended order change: none”; Task = balanced instruction."),
  B("**Overstock:** “Inventory on hand: $120,000 (3.2 weeks of cover)”; “Decision from the rule layer: OVERSTOCK RISK”; “Excess stock above target: $76,453”; Task = overstock instruction."),
  Note("Reconstructed by running the committed version-1 rules.py with the inputs the benchmark scripts used (forecast $37,867.20, four-week average $24,061.14, type A, markdowns $18,342.28, not a holiday, 15% safety stock, 8.83% band); the API’s reported input tokens (458, 428, 476) match three distinct prompts. The version-2 payloads are the same; only the system prompt changed."),

  H1("4. Dataset"),
  P("Singh, M. (n.d.). *Retail data analytics* [Data set]. Kaggle. [https://www.kaggle.com/datasets/manjeetsingh/retaildataset](https://www.kaggle.com/datasets/manjeetsingh/retaildataset)"),
  P("Files used: “sales data-set.csv”, “stores data-set.csv”, “Features data set.csv”. This is a re-upload of the data from Walmart’s 2014 Kaggle competition (Walmart, 2014); we used the Singh files, whose day/month/year dates and file names differ from the competition’s."),

  H1("5. References"),
  ...[
    "Anthropic. (n.d.). *Pricing*. Claude Platform Docs. Retrieved November 29, 2026, from [https://platform.claude.com/docs/en/about-claude/pricing](https://platform.claude.com/docs/en/about-claude/pricing)",
    "Anthropic. (2026a). *Claude Code* [Computer software]. https://claude.com/claude-code",
    "Anthropic. (2026b). *Claude Opus 5.5* [Large language model]. https://www.anthropic.com/claude",
    "Buzek, G. (2025, September 10). *Retail inventory crisis persists despite $172 billion in improvements*. IHL Group. https://www.ihlservices.com/news/analyst-corner/2025/09/retail-inventory-crisis-persists-despite-172-billion-in-improvements/",
        "Pedregosa, F., Varoquaux, G., Gramfort, A., Michel, V., Thirion, B., Grisel, O., Blondel, M., Prettenhofer, P., Weiss, R., Dubourg, V., Vanderplas, J., Passos, A., Cournapeau, D., Brucher, M., Perrot, M., & Duchesnay, É. (2011). Scikit-learn: Machine learning in Python. *Journal of Machine Learning Research, 12*, 2825–2830.",
    "Singh, M. (n.d.). *Retail data analytics* [Data set]. Kaggle. [https://www.kaggle.com/datasets/manjeetsingh/retaildataset](https://www.kaggle.com/datasets/manjeetsingh/retaildataset)",
    "Streamlit. (2026). *Streamlit* (Version 1.67.0) [Computer software]. https://streamlit.io",
    "Walmart. (2014). *Walmart recruiting – Store sales forecasting* [Data set]. Kaggle. https://www.kaggle.com/c/walmart-recruiting-store-sales-forecasting",
  ].map((t) => new Paragraph({ children: runs(t), indent: { left: 720, hanging: 720 }, spacing: { after: 120 } })),
];

const doc = new Document({
  creator: "BUS 3015 Project 3 team",
  title: "Retail Demand Planner — Presentation Notes",
  styles: {
    default: { document: { run: { font: FONT, size: 22, color: "222222" } } },
    paragraphStyles: [
      { id: "Title", name: "Title", basedOn: "Normal", run: { font: FONT, size: 48, bold: true, color: INK }, paragraph: { spacing: { before: 0, after: 80 }, keepNext: true } },
      { id: "Heading1", name: "Heading 1", basedOn: "Normal", next: "Normal", quickFormat: true, run: { font: FONT, size: 32, bold: true, color: INK }, paragraph: { spacing: { before: 360, after: 120 }, keepNext: true, outlineLevel: 0 } },
      { id: "Heading2", name: "Heading 2", basedOn: "Normal", next: "Normal", quickFormat: true, run: { font: FONT, size: 26, bold: true, color: BLUE }, paragraph: { spacing: { before: 240, after: 80 }, keepNext: true, outlineLevel: 1 } },
      { id: "Heading3", name: "Heading 3", basedOn: "Normal", next: "Normal", quickFormat: true, run: { font: FONT, size: 23, bold: true, color: INK }, paragraph: { spacing: { before: 200, after: 80 }, keepNext: true, outlineLevel: 2 } },
    ],
  },
  numbering: {
    config: [
      { reference: "bullets", levels: [
        { level: 0, format: LevelFormat.BULLET, text: "•", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 540, hanging: 270 } } } },
        { level: 1, format: LevelFormat.BULLET, text: "–", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 1080, hanging: 270 } } } },
      ] },
      { reference: "numbers", levels: [{ level: 0, format: LevelFormat.DECIMAL, text: "%1.", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 540, hanging: 360 } } } }] },
    ],
  },
  sections: [{
    properties: { page: { size: { width: 12240, height: 15840 }, margin: { top: 1440, right: 1440, bottom: 1440, left: 1440 } } },
    footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [
      new TextRun({ text: "Retail Demand Planner · Presentation notes · Page ", size: 18, color: "5C6669" }),
      new TextRun({ children: [PageNumber.CURRENT], size: 18, color: "5C6669" }),
    ] })] }) },
    children,
  }],
});

Packer.toBuffer(doc).then((buf) => { fs.writeFileSync(process.argv[2], buf); console.log("wrote", process.argv[2], buf.length, "bytes"); });
