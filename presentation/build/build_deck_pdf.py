"""Join the Slides deck's files into one printable HTML page (one 1920x1080 page per slide).

The editable source is the team's Slides deck (claude.ai artifact); `presentation/slides_src/`
holds a copy of its files. Usage:
    python build_deck_pdf.py <folder holding project/> <blob-id>=<image file> [...]
then print <folder>/export.html with headless Chrome (see presentation/build/README.md).
"""
import json
import re
import shutil
import sys
from pathlib import Path

root = Path(sys.argv[1])
blobs = dict(a.split("=", 1) for a in sys.argv[2:])
deck = json.loads((root / "project/deck.json").read_text(encoding="utf-8"))
for bid, src in blobs.items():
    shutil.copyfile(src, root / f"blob_{bid}{Path(src).suffix}")


def local(m):
    bid = m.group(1)
    if bid not in blobs:
        raise SystemExit(f"no local file given for /_blob/{bid}")
    return f'src="blob_{bid}{Path(blobs[bid]).suffix}"'


slides = []
for sid in deck["order"]:
    html = (root / f"project/slides/{sid}.html").read_text(encoding="utf-8")
    slides.append(re.sub(r'src="/_blob/([0-9a-f]+)"', local, html))

fonts = "\n".join(f'<link rel="stylesheet" href="{f["href"]}">' for f in deck["faces"].values())
page = f"""<!doctype html>
<html><head><meta charset="utf-8"><title>{deck['title']}</title>
{fonts}
<style>
* {{ margin: 0 }}
@page {{ size: 1920px 1080px; margin: 0 }}
html, body {{ margin: 0; padding: 0 }}
body {{ font: 32px/1.2 sans-serif; -webkit-print-color-adjust: exact; print-color-adjust: exact }}
body > section {{ width: 1920px; height: 1080px; overflow: hidden; position: relative; box-sizing: border-box;
                  break-after: page; page-break-after: always }}
aside {{ display: none !important }}
*, *::before, *::after {{ animation: none !important; transition: none !important }}
h1 {{ font-size: 96px; font-weight: 600 }} h2 {{ font-size: 64px; font-weight: 600 }} h3 {{ font-size: 44px; font-weight: 600 }}
table {{ border-collapse: collapse }}
th, td {{ padding: .35em .6em; text-align: left; border-bottom: 2px solid #D3CBBA; vertical-align: top }}
th {{ font-weight: 600; color: #14262B }}
x-connector {{ display: block; height: 3px; background: #5C6669; position: relative; flex: none }}
x-connector::after {{ content: ""; position: absolute; right: -2px; top: -8px; border-left: 16px solid #5C6669;
                      border-top: 9.5px solid transparent; border-bottom: 9.5px solid transparent }}
</style>
<link rel="stylesheet" href="project/deck.css">
</head><body>
{''.join(slides)}
</body></html>"""
(root / "export.html").write_text(page, encoding="utf-8")
print(f"wrote {root / 'export.html'} with {len(slides)} slides")
