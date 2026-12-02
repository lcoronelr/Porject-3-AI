// Builds the spoken presentation script (.docx) for the team.
// Usage (from this folder):  node build_script.js ../../Presentation_Script.docx
const fs = require("fs");
const {
  Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType, Footer, PageNumber, ShadingType, BorderStyle, LevelFormat,
} = require("docx");

const FONT = "Calibri", INK = "14262B", BLUE = "2366A8", MUTED = "5C6669";
function runs(text, base = {}) {
  const out = []; const re = /\*\*(.+?)\*\*|\*(.+?)\*/g; let last = 0, m;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(new TextRun({ text: text.slice(last, m.index), ...base }));
    out.push(new TextRun({ text: m[1] || m[2], bold: !!m[1], italics: !!m[2], ...base }));
    last = re.lastIndex;
  }
  if (last < text.length) out.push(new TextRun({ text: text.slice(last), ...base }));
  return out;
}
const P = (t, o = {}) => new Paragraph({ children: runs(t), spacing: { after: 120 }, ...o });
const H1 = (t) => new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun(t)] });
const H2 = (t) => new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun(t)] });
const B = (t) => new Paragraph({ numbering: { reference: "bullets", level: 0 }, children: runs(t), spacing: { after: 60 } });
const Cue = (t) => new Paragraph({ children: runs(t, { italics: true, color: MUTED }), spacing: { after: 100 } });
// Spoken lines: larger, shaded, easy to read aloud
const Say = (t) => new Paragraph({
  children: runs(t, { size: 25 }), spacing: { after: 140, line: 300 }, indent: { left: 200 },
  shading: { type: ShadingType.CLEAR, fill: "F4F1EA", color: "auto" },
  border: { left: { style: BorderStyle.SINGLE, size: 12, color: BLUE, space: 8 } },
});
// Time at about 140 spoken words a minute, rounded to 5 seconds; the demo adds clicking time.
const WPM = 140;
const totals = {};
const mmss = (sec) => `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;
const slide = (n, title, extra, cues, lines) => {
  const words = lines.join(" ").split(/\s+/).length;
  const sec = Math.round((words / WPM * 60 + (extra || 0)) / 5) * 5;
  const who = n <= 6 ? "Matthew" : n <= 11 ? "Luis" : "Dakota";
  totals[who] = (totals[who] || 0) + sec;
  return slide_(n, title, mmss(sec), cues, lines);
};
const slide_ = (n, title, time, cues, lines) => [
  H2(`Slide ${n} · ${title}  (about ${time})`),
  ...cues.map(Cue),
  ...lines.map(Say),
];

const TIMING_PARA = P("timing");
const children = [
  new Paragraph({ heading: HeadingLevel.TITLE, children: [new TextRun("Retail Demand Planner — Presentation Script")] }),
  P("BUS 3015 Project 3 · Dakota Gordon, Matthew Steuerman, Luis Coronel"),
  P("**Speakers:** Matthew, slides 1–6 · Luis, slides 7–11 (including the live demo) · Dakota, slides 12–16."),
  TIMING_PARA,
  Cue("Shaded text is what to say. Grey italics are stage directions. Read it once out loud to make it your own words; the numbers are the part to keep exact."),

  H1("Matthew · slides 1–6"),
  ...slide(1, "Retail Demand Planner", 0, [], [
    "Hi everyone, we’re Dakota, Luis and Matthew, and our project is the Retail Demand Planner.",
    "Every week, every department in a store has to decide how much to order. Order too little and the shelves go empty. Order too much and cash sits in the stockroom. We built an app that forecasts next week’s sales for one department, checks that forecast against the stock on hand, and has an AI write the department manager a replenishment memo, all from one click.",
  ]),
  ...slide(2, "The business problem", 0, [], [
    "Why this matters: IHL Group, a retail research firm, estimates that out-of-stocks and overstocks together cost retailers worldwide about 1.73 trillion dollars a year. That’s roughly 6.5 percent of global retail sales, from their 2025 research.",
    "Both mistakes cost money. Order too little and you lose the sale, and maybe the customer. Order too much and you tie up cash, then mark it down to clear it.",
    "So our question is simple: how much will this department sell next week, and is the stock on hand enough?",
  ]),
  ...slide(3, "Our solution", 0, ["Point to each step left to right."], [
    "The app follows the assignment’s pipeline in four steps.",
    "One: data. The user picks a store, a department and a week, and can adjust that week’s conditions and the inventory on hand.",
    "Two: predict. A trained neural network forecasts next week’s sales in dollars, with a rough plus-or-minus 10 percent range.",
    "Three: decide. Simple rules compare the forecast plus a safety buffer with the inventory, and call it a stockout risk, an overstock risk, or balanced.",
    "Four: write. That decision picks the instructions we send to Claude, which writes the memo.",
    "The model is trained once and saved. The app only loads it, so nothing retrains and nothing is copied between tools.",
  ]),
  ...slide(4, "The data", 0, [], [
    "Our data is real: weekly sales from Walmart, released for a Kaggle forecasting competition. We used a copy on Kaggle called Retail Data Analytics.",
    "That’s 421,570 department-weeks of sales, from 45 stores and 81 departments, over 143 weeks, February 2010 to October 2012.",
    "Each row has the weekly sales we predict, plus the store’s type and size, a holiday flag, temperature, fuel price, CPI, unemployment and promotional markdowns.",
    "Two things we had to handle: the dates are written day-first, and markdowns are only recorded from November 2011, so earlier weeks count as no markdown.",
  ]),
  ...slide(5, "The model", 0, ["Point to the timeline bar."], [
    "We predict next week’s sales in dollars, so this is a regression problem, and we measure error in dollars.",
    "We split by time, not at random. We train on February 2011 to January 2012, choose between models on February to April 2012, and test on May to October 2012, six months the model never saw. A random split would let the model learn from the future and flatter the score.",
    "Each forecast uses 13 inputs. The strongest are recent sales — last week, two weeks ago, the four-week average — and the same week last year, plus the conditions and store details.",
    "We compared two methods from class, built in scikit-learn: linear regression and a neural network with two hidden layers.",
  ]),
  ...slide(6, "How well it forecasts", 0, ["Point to the table; lower is better."], [
    "This table is the whole model choice. The numbers are the average miss in dollars per department per week, so lower is better.",
    "On the validation months, the neural network missed by 1,876 dollars against 1,925 for linear regression, so we chose the network.",
    "On the six test months it missed by 1,477 dollars. Just repeating last week’s sales misses by 1,595, so our model has about 7 percent less error than that simple guess.",
    "One honest detail: linear regression did slightly better on the test months, 1,445. We kept the network anyway, because we chose before looking at the test set. Switching afterwards would have used the test set to pick the winner, and the test score would stop being an honest check.",
    "Why not lead with R squared? Ours is 0.984, but the simple guesses get 0.975 too, because big departments are always big. Dollars of error against a simple guess is the fairer test. On test weeks, the median miss was 8.8 percent of a department’s sales.",
    "Luis is going to show you where it misses, and how the forecast becomes a decision.",
  ]),

  H1("Luis · slides 7–11"),
  ...slide(7, "Where it misses", 0, [], [
    "This chart adds up every department we forecast across all 45 stores for each test week. Blue is actual sales, orange is our forecast.",
    "The forecast follows the ups and downs, but it runs low: it was below actual in 20 of the 26 weeks, about 2 percent short overall.",
    "That matters because a low forecast pushes you to order too little, which is the stockout side of the problem.",
    "The biggest miss is the July 4th week: 51.2 million dollars actual against 47.8 million forecast. The data’s holiday flag doesn’t cover July 4th, so the model had no signal for it.",
  ]),
  ...slide(8, "From forecast to decision", 0, [], [
    "Plain rules turn the forecast into one of three decisions. The stock target is the forecast plus a safety buffer, 15 percent by default.",
    "If inventory is below that target, it’s a stockout risk, and we suggest ordering the gap. If inventory is more than one and a half times the target, it’s an overstock risk. Anything in between is balanced.",
    "Those two settings are policy choices we made, not something the model learned. And “stockout risk” is a warning, not a real stockout; the data has no shelf stock.",
  ]),
  ...slide(9, "The LLM step", 0, ["Point to the dark prompt box."], [
    "Here’s the key design choice: the rules do all the math, and Claude only writes the memo.",
    "This box is what the app actually sends: the forecast, the rough range, the inventory, the stock target, the decision and the order amount. Claude is told to use only those numbers and not invent anything.",
    "Each decision sends its own instructions, so a stockout gets an urgent memo and an overstock gets a calm one. It’s one request per run, and if the call fails, the forecast and decision still show.",
  ]),
  ...slide(10, "Choosing the LLM", 0, [], [
    "To pick the model, we sent the same three prompts to four Claude models and checked every number in every memo.",
    "All four got every figure right. The differences were length and wording, and cost: from about a twentieth of a cent per memo on Haiku to about two cents on Fable, roughly 40 times apart.",
    "At chain scale, about 2,948 memos a week, that’s 74 dollars a year on Haiku versus 1,487 on Opus. We demo with Opus because we preferred its writing, but Haiku would do the job for about a twentieth of the cost.",
  ]),
  ...slide(11, "The app — live demo", 30, [
    "Switch to the app at localhost:8501 (start it before class; first load takes about 15 seconds).",
    "Store 1, Department 1. Week and inventory fill in by themselves. Click Run forecast and draft memo.",
    "The memo’s wording changes every run; read what appears. The forecast, range and order amount don’t change.",
  ], [
    "Here’s the app running live. I’m picking Store 1, Department 1. The week defaults to November 2nd, 2012, the first week after our data ends.",
    "On the left are the inputs: that week’s conditions, the inventory on hand, 24,100 dollars, and the safety buffer.",
    "When I click Run, the saved model forecasts 37,867 dollars, about 57 percent above the last four weeks. The rough range is about 34 to 42 thousand.",
    "Inventory covers less than a week, so the rules flag a stockout risk and suggest ordering 19,447 dollars’ worth.",
    "And here’s Claude’s memo: it tells the manager to place or expedite that order, gives a fallback, and asks them to check whether the store-wide markdowns actually cover this department.",
    "Under “Behind the numbers” you can see exactly what we sent to Claude.",
    "Dakota will take us through the limitations and what we learned.",
  ]),
  Cue("If the Wi-Fi or API fails: stay on slide 11, which shows a full real run. Say: “The forecast and decision still work without the AI; this slide is a real run from the same app.”"),
  Cue("Optional if time allows: change inventory to 120,000 and run again; the decision flips to overstock and the memo turns calm."),

  H1("Dakota · slides 12–16"),
  ...slide(12, "Limitations", 0, [], [
    "Where can this mislead? First, it leans low: it under-forecast 63 percent of department-weeks, which pushes toward under-ordering.",
    "It has no July 4th flag, and holidays are harder: Labor Day week was our only holiday test week, and its average miss was 1,921 dollars against 1,460 in other weeks. There’s no Thanksgiving or Christmas in our test months, so we make no claim about the busiest season.",
    "We trained with each week’s actual weather, fuel price and CPI; live, those would have to be forecasts. The data has no inventory, so the manager types it in, in dollars, not units. And it’s one chain from 2010 to 2012.",
  ]),
  ...slide(13, "Safety, privacy and ethics", 0, [], [
    "If a real retailer relied on this, four things worry us.",
    "People may trust the memo too much, so the app only recommends; a person places the order, with the numbers right beside the memo.",
    "The LLM can add things we never said. In our tests, every number was right, but some memos claimed the store-wide markdowns would lift this department’s sales. That figure is for the whole store, so we changed the prompt, and the memo now tells the manager to check.",
    "Company sales data leaves the building and goes to an outside AI provider, so a business would need an agreement on how long it’s kept.",
    "And errors aren’t spread evenly: small type-C stores were under-forecast 70 percent of the time, versus 64 for type A and 59 for type B. A real deployment should track errors by store group.",
  ]),
  ...slide(14, "Working with the coding agent", 0, [], [
    "We built this with Claude Code, an AI coding agent, and we kept a log of our prompts and of times we doubted its work. Claude also helped make these slides and our notes, and we went through and edited both ourselves.",
    "Four examples. The dates: 05/02/2010 means February 5th. Read the American way, most dates would come out wrong or not load at all. A row count can’t catch that, so we checked that it reads as Friday, February 5th, and that every date is a Friday, seven days apart.",
    "The test set favored the other model, and we kept the validation winner, as Matthew explained.",
    "A plus-57-percent forecast looked like a bug, but the same week in 2011 jumped the same way, so the pattern is real. Whether the 2012 forecast was right, we can’t know, because the data stops before that week.",
    "And the first install failed on a Windows path-length limit; the agent read the error and fixed it.",
    "The lesson: code that runs without errors isn’t the same as code that’s correct.",
  ]),
  ...slide(15, "Takeaways", 0, [], [
    "So: a department manager gets a forecast, an order decision and a ready memo in one click, with a person still approving the order.",
    "The model has about 7 percent less error than the simplest guess, with a median miss of 8.8 percent. That’s useful at the scale of a chain, but it’s not magic, and it leans low.",
    "Next we’d add an events calendar for weeks like July 4th, correct the low bias, and connect real inventory counts.",
  ]),
  ...slide(16, "References", 0, ["Leave this slide up during questions."], [
    "Our sources are on this slide, and the full details, including the main AI prompts we used, are in our notes. Thanks — we’re happy to take questions.",
  ]),

  H1("Likely questions"),
  P("Short answers anyone on the team can give. All figures match the slides and notes."),
  B("**Why keep the neural network if linear regression did better on the test?** We chose on the validation months before seeing the test. Switching afterwards would use the test to pick the model, so the test score would no longer be an honest check. The two are close; linear regression would be a fine, simpler choice."),
  B("**Is the ±10% range a confidence interval?** No. It’s the model’s median miss on the validation months, a rule of thumb. On the test weeks, about half of actual sales fell inside it."),
  B("**Did the model see the future?** No. We split by time, and every input for a week comes from earlier weeks’ sales. One honest caveat: we used each week’s recorded weather, fuel price and CPI, which a live forecast would have to estimate."),
  B("**Why dollars and not units?** The dataset only has sales dollars, no unit counts or inventory, so orders are in retail dollars and the manager still decides which items to buy."),
  B("**What does it cost to run?** About one cent per memo on Opus 5.5. At chain scale, roughly 2,948 memos a week, that’s about 1,487 dollars a year in API charges, or about 74 on Haiku."),
  B("**What if the AI is wrong or down?** The forecast and decision come from our own model and rules, so they still show. The memo is only a draft, and the exact numbers are shown beside it for checking."),
  B("**Why did you use an AI coding agent?** The assignment required one. We checked its work rather than trusting it, and the notes list our main prompts and checks."),
];

const total = Object.values(totals).reduce((a, b) => a + b, 0);
const timingText = `about ${mmss(total)} at a normal pace (Matthew ${mmss(totals.Matthew)}, Luis ${mmss(totals.Luis)} including the demo, Dakota ${mmss(totals.Dakota)}), before questions. Each slide’s time is estimated from its word count at about 140 words a minute; rehearse once with a timer.`;
const timingIdx = children.findIndex((c) => c === TIMING_PARA);
children[timingIdx] = P(`**Timing:** ${timingText}`);

const doc = new Document({
  creator: "BUS 3015 Project 3 team",
  title: "Retail Demand Planner — Presentation Script",
  styles: {
    default: { document: { run: { font: FONT, size: 22, color: "222222" } } },
    paragraphStyles: [
      { id: "Title", name: "Title", basedOn: "Normal", run: { font: FONT, size: 40, bold: true, color: INK }, paragraph: { spacing: { after: 80 } } },
      { id: "Heading1", name: "Heading 1", basedOn: "Normal", next: "Normal", quickFormat: true, run: { font: FONT, size: 32, bold: true, color: INK }, paragraph: { spacing: { before: 360, after: 120 }, keepNext: true, outlineLevel: 0 } },
      { id: "Heading2", name: "Heading 2", basedOn: "Normal", next: "Normal", quickFormat: true, run: { font: FONT, size: 25, bold: true, color: BLUE }, paragraph: { spacing: { before: 240, after: 80 }, keepNext: true, outlineLevel: 1 } },
    ],
  },
  numbering: { config: [{ reference: "bullets", levels: [{ level: 0, format: LevelFormat.BULLET, text: "•", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 540, hanging: 270 } } } }] }] },
  sections: [{
    properties: { page: { size: { width: 12240, height: 15840 }, margin: { top: 1260, right: 1260, bottom: 1260, left: 1260 } } },
    footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [
      new TextRun({ text: "Retail Demand Planner · Script · Page ", size: 18, color: MUTED }),
      new TextRun({ children: [PageNumber.CURRENT], size: 18, color: MUTED }),
    ] })] }) },
    children,
  }],
});
Packer.toBuffer(doc).then((buf) => { fs.writeFileSync(process.argv[2], buf); console.log("wrote", process.argv[2]); });
