// Builds presentation/Retail_Demand_Planner_Slides.pptx from rendered slide images and the deck's speaker notes.
// Usage (from presentation/build/notes, where pptxgenjs is installed):
//   node ../build_pptx.js <folder of s01.png … s16.png> ../../Retail_Demand_Planner_Slides.pptx
// Each slide is one full-bleed 1920x1080 picture of the deck (same look as the PDF); the text in the
// picture is not editable. Speaker notes come from each slide's <aside> in presentation/slides_src/.
const fs = require("fs");
const path = require("path");
const pptxgen = require(require.resolve("pptxgenjs", { paths: [path.join(__dirname, "notes")] }));

const [pngDir, out] = process.argv.slice(2);
const SRC = path.join(__dirname, "..", "slides_src", "project");
const deck = JSON.parse(fs.readFileSync(path.join(SRC, "deck.json"), "utf8"));

const decode = (s) => s
  .replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, "\"").replace(/&#39;/g, "'");
const firstLine = (html, tag) => {
  const m = html.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`));
  return m ? decode(m[1].replace(/<[^>]+>/g, "")).trim() : "";
};

const pres = new pptxgen();
pres.layout = "LAYOUT_16x9";            // 10" x 5.625", the same 16:9 shape as the 1920x1080 slides
pres.title = deck.title;
pres.author = "BUS 3015 Project 3 team";

deck.order.forEach((id, i) => {
  const html = fs.readFileSync(path.join(SRC, "slides", `${id}.html`), "utf8");
  const title = firstLine(html, "h1") || firstLine(html, "h2") || id;
  const notes = firstLine(html, "aside");
  const img = path.join(pngDir, `s${String(i + 1).padStart(2, "0")}.png`);
  const slide = pres.addSlide();
  slide.addImage({ path: img, x: 0, y: 0, w: 10, h: 5.625, altText: `Slide ${i + 1}: ${title}` });
  if (notes) slide.addNotes(notes);
});

pres.writeFile({ fileName: out }).then((f) => console.log("wrote", f, deck.order.length, "slides"));
