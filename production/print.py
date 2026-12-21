"""Tokyo Tower print edition. Run from the repository root after print font prep.
Uses ReportLab and Pillow, Node, and the same text and credit data as the website.
"""

import json
import re
import subprocess
from pathlib import Path

from fontTools.ttLib import TTFont as Variable
from fontTools.varLib.instancer import instantiateVariableFont
from reportlab.lib.colors import HexColor
from reportlab.lib.utils import ImageReader, simpleSplit
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen.canvas import Canvas

ROOT = Path(__file__).resolve().parents[1]
TYPE = ROOT / "work/print"
OUT = ROOT / "release/Tokyo-Tower.pdf"
OUT.parent.mkdir(exist_ok=True)
# Local variable fonts from Google Fonts, as described in the production notes.
for family, weight, optical_size, name in [
    ("Newsreader", 410, 54, "Display"),
    ("Newsreader", 420, 13, "Body"),
    ("DMSans", 460, 14, "Caption"),
    ("DMSans", 680, 14, "Label"),
]:
    source = TYPE / (family + ".ttf")
    if source.exists():
        instantiateVariableFont(
            Variable(source), {"wght": weight, "opsz": optical_size}
        ).save(TYPE / (name + ".ttf"))
    elif not (TYPE / (name + ".ttf")).is_file():
        raise FileNotFoundError(f"Missing font {source}. See production/README.md")
W, H = 696, 916
PAPER, INK, GREY, RULE, RED, NIGHT = (
    "#faf9f5",
    "#1b1b1a",
    "#565952",
    "#bdbfb8",
    "#c03b19",
    "#0d1623",
)
photos = json.loads((ROOT / "src/photos.json").read_text(encoding="utf8"))
article = json.loads(
    subprocess.check_output(
        [
            "node",
            "--input-type=module",
            "-e",
            "import * as edition from './src/feature.mjs';process.stdout.write(JSON.stringify(edition))",
        ],
        cwd=ROOT,
    )
)
sections = article["sections"]
pdf = Canvas(str(OUT), pagesize=(W, H), pageCompression=1)
pdf.setTitle("Tokyo Tower | Architecture in Section")
pdf.setAuthor("In Section")
pdf.setSubject(article["standfirst"])
for name in ["Body", "Display", "Label", "Caption"]:
    pdfmetrics.registerFont(TTFont(name, str(TYPE / (name + ".ttf"))))
pdfmetrics.registerFont(TTFont("JP", str(ROOT / "public/fonts/tokyo.ttf")))
issues = []
dest = "https://github.com/jlsp124/architecture-in-section"


def rect(x, y, w, h, c):
    pdf.setFillColor(HexColor(c))
    pdf.rect(x, H - y - h, w, h, fill=1, stroke=0)


def line(x, y, X, Y, c=RULE, weight=0.6):
    pdf.setStrokeColor(HexColor(c))
    pdf.setLineWidth(weight)
    pdf.line(x, H - y, X, H - Y)


def txt(x, y, text, size=11, face="Caption", c=INK, where="left", url=None, track=0):
    advance = pdfmetrics.stringWidth(text, face, size) + track * max(0, len(text) - 1)
    if where == "right":
        x -= advance
    if where == "centre":
        x -= advance * 0.5
    if x < 0 or x + advance > W + 0.01 or y < 0 or y > H:
        issues.append((pdf.getPageNumber(), text, x, y, advance))
    pdf.setFillColor(HexColor(c))
    item = pdf.beginText(x, H - y)
    item.setFont(face, size)
    item.setCharSpace(track)
    item.textOut(text)
    item.setCharSpace(0)
    pdf.drawText(item)
    bounds = (x, H - y - size * 0.24, x + advance, H - y + size * 0.9)
    if url:
        if url.startswith("#"):
            pdf.linkRect("", url[1:], bounds, relative=0, thickness=0)
        else:
            pdf.linkURL(url, bounds, relative=0, thickness=0)
    return x + advance


def rows(text, x, y, w, size=14.5, leading=20.3, face="Body", c=INK, url=None):
    parts = simpleSplit(text, face, size, w)
    if len(parts) > 1 and len(parts[-1]) < 9:
        words = parts[-2].split()
        if (
            len(words) > 2
            and pdfmetrics.stringWidth(words[-1] + " " + parts[-1], face, size) < w
        ):
            parts[-1] = words.pop() + " " + parts[-1]
            parts[-2] = " ".join(words)
    for s in parts:
        txt(x, y, s, size, face, c, url=url)
        y += leading
    return y


def prose(id, x, y, w, start=0, end=None, size=14.5, lead=20.3, c=INK):
    for p in sections[id]["paragraphs"][start:end]:
        y = (
            rows(re.sub(r"\[(\d+)\]", r" [\1]", p), x, y, w, size, lead, "Body", c)
            + lead * 0.58
        )
    print("flow", pdf.getPageNumber(), id, round(y - lead * 1.58))
    return y


def photo(name, x, y, w, h, anchor=0.5, pivot=0.5, full=False):
    if name in photos:
        a = photos[name]
        pdf.linkURL(a["source"], (x, H - y - h, x + w, H - y), relative=0, thickness=0)
    path = TYPE / (name + ".jpg")
    im = ImageReader(str(path))
    iw, ih = im.getSize()
    scale = (min if full else max)(w / iw, h / ih)
    dx = (w - iw * scale) * anchor
    dy = (h - ih * scale) * pivot
    pdf.saveState()
    clip = pdf.beginPath()
    clip.rect(x, H - y - h, w, h)
    pdf.clipPath(clip, stroke=0, fill=0)
    pdf.drawImage(
        str(path), x + dx, H - y - dy - ih * scale, iw * scale, ih * scale, mask="auto"
    )
    pdf.restoreState()


def mark(x, y, r=7):
    pdf.setFillColor(HexColor("#eb441d"))
    pdf.circle(x, H - y, r, stroke=0, fill=1)
    line(x - r, y, x + r, y, PAPER, 1.35)


def leaf(id, title, mode="paper"):
    pdf.bookmarkPage(id)
    pdf.addOutlineEntry(title, id, level=0)
    dark = mode == "dark"
    col = "#f9f7f0" if dark else INK
    rule = "#52606f" if dark else RULE
    rect(0, 0, W, H, NIGHT if dark else PAPER)
    mark(50, 36, 7)
    txt(65, 40, "In Section", 13, "Label", col, track=-0.28)
    txt(W * 0.5, 40, "Tokyo Tower", 11, "Caption", col, "centre", url="#cover")
    txt(W - 44, 40, title, 11, "Caption", col, "right")
    line(44, 57, W - 44, 57, rule)
    line(44, 866, W - 44, 866, rule)
    txt(44, 890, "Architecture in Section", 10.3, "Label", col)
    txt(
        W * 0.5,
        890,
        "Sources and credits",
        10.3,
        "Caption",
        col,
        "centre",
        url="#notes",
    )
    txt(W - 44, 890, str(pdf.getPageNumber()), 10.3, "Label", col, "right")


def cap(name, x, y, w, what):
    credit = "Photo by " + photos[name]["author"] if name in photos else "Model study"
    text = what + "  /  " + credit
    return rows(
        text,
        x,
        y,
        w,
        10.6,
        14.1,
        "Caption",
        GREY,
        photos[name]["source"] if name in photos else "#credits",
    )


def title(id, x, y, size=54):
    txt(x, y, sections[id]["title"], size, "Display", INK, track=-size * 0.034)


def next_page():
    pdf.showPage()


# Cover. The space between the words is occupied by the actual aerial.
pdf.bookmarkPage("cover")
pdf.addOutlineEntry("Tokyo Tower", "cover", level=0)
photo("cover", 0, 0, W, H)
mark(54, 49, 10)
txt(74, 55, "In Section", 20, "Label", track=-0.74)
txt(652, 54, "An architectural essay", 12, "Label", INK, "right")
txt(322, 276, "Tokyo", 109, "Display", INK, "right", track=-5.9)
txt(378, 276, "Tower", 109, "Display", INK, track=-5.9)
txt(47, 329, "東京タワー", 21, "JP", INK, track=2.8)
txt(650, 329, "Shiba Park, Japan   /   1958", 12.5, "Label", INK, "right")
rect(0, 801, W, 115, NIGHT)
rows(article["standfirst"], 44, 843, 351, 23.4, 25.3, "Display", PAPER)
txt(
    651,
    845,
    "Open the 3D edition",
    13,
    "Label",
    PAPER,
    "right",
    url=dest + "/releases/latest",
)
line(525, 852, 652, 852, "#f66b47", 1.5)
txt(651, 882, "Cover by Kakidai", 10, "Caption", "#dddddd", "right", url="#credits")
next_page()

leaf("signal", "The signal")
rows(sections["signal"]["paragraphs"][0], 42, 128, 610, 41, 42, "Display")
line(44, 278, 652, 278)
title("signal", 43, 329, 38)
prose("signal", 44, 369, 333, 1, size=13.6, lead=18.45)
photo("city", 401, 358, 251, 368, anchor=0.94)
cap("city", 401, 748, 251, "Looking towards the tower at Atago Green Hills, 2008.")
next_page()

leaf("span", "Structure")
title("span", 43, 149, 55)
photo("foot", 44, 190, 242, 588)
cap("foot", 44, 798, 237, "A leg of the tower at street level.")
prose("span", 316, 206, 336, size=13.85, lead=19.2)
next_page()

leaf("build", "Construction")
photo("rivets", 44, 80, 608, 297, pivot=0.5)
cap(
    "rivets",
    44,
    396,
    590,
    "The junctions of several members are visible in the lines of rivet heads.",
)
title("build", 43, 480, 53)
prose("build", 44, 519, 282, 0, 2, size=13.78, lead=18.3)
prose("build", 357, 519, 295, 2, size=13.78, lead=18.3)
next_page()

leaf("lift", "The antenna")
photo("profile", 353, 85, 307, 710, full=True)
# Elevation plate. The orthographic camera is centred on +165 m.
for z, offset in [(333, 9), (252.65, 17), (223.55, 18), (125, 34)]:
    y = 440 - (z - 165) * (307 * 2880 / 1560) / 381
    line(507 + offset, y, 590, y, "#7e786d", 0.7)
    txt(650, y + 4, f"{z:g} m", 11.5, "Label", INK, "right")
txt(44, 146, "The last", 59, "Display", track=-1.9)
txt(44, 204, "eighty metres", 59, "Display", track=-1.9)
prose("lift", 44, 258, 299, size=14.1, lead=19.2)

txt(346, 765, "Lift study", 11, "Label", RED, url=dest + "/releases/latest")
rows(
    "The orange-and-white support extends 80.35 m above the 252.65 m head of the frame. The overlap follows from the reported length and the elevation. [10]",
    346,
    785,
    305,
    10.6,
    14,
    "Caption",
    GREY,
)
next_page()

leaf("climb", "The ascent")
title("climb", 43, 153, 58)
photo("stairs", 44, 195, 302, 572)
cap("stairs", 44, 789, 282, "Open-air stair, 2023.")
prose("climb", 374, 208, 278, 0, 2, size=14.3, lead=19.6)
photo("through", 374, 555, 278, 211)
cap("through", 374, 789, 278, "The view from between the braces.")
next_page()

leaf("rooms", "Observation rooms")
photo("window", 44, 78, 608, 293, pivot=0.55)
cap("window", 44, 392, 604, "At the glass in 2013, before the Main Deck refurbishment.")
prose("climb", 44, 442, 333, 2, size=13.72, lead=18.1)
photo("deck", 396, 424, 259, 322, full=True)
cap("deck", 399, 767, 249, "Two storeys project beyond the frame of the tower.")
next_page()

leaf("relay", "Broadcasting")
title("relay", 43, 146, 55)
prose("relay", 44, 190, 286, 0, 2, size=13.8, lead=18.8)
prose("relay", 356, 190, 296, 2, size=13.8, lead=18.8)
photo("horizon", 44, 622, 608, 178, pivot=0.61)
cap(
    "horizon",
    44,
    823,
    608,
    "Beyond the city, seen from Tokyo Tower on the last afternoon of 2013.",
)
next_page()

leaf("paint", "Material study")
title("paint", 43, 141, 54)
photo("joint", 44, 186, 252, 274)
cap("joint", 44, 482, 250, "A plate connection on an inclined member.")
txt(41, 654, "1.7", 128, "Display", RED, track=-7)
txt(207, 654, "mm", 35, "Display", RED, track=-1.4)
line(44, 682, 296, 682, RED, 1.2)
rows(
    "Thickness of a single sample taken in 2013. The original coating survived beneath nine repainting campaigns. [9]",
    44,
    707,
    247,
    13,
    18,
    "Caption",
    INK,
)
prose("paint", 332, 194, 321, size=13.3, lead=18.15)
next_page()

leaf("light", "Lighting")
title("light", 43, 145, 52)
photo("blue", 44, 183, 608, 321, pivot=0.54)
cap("blue", 44, 524, 600, "The Main Deck at dusk, seen from below.")
prose("light", 44, 576, 289, 0, 2, size=13.72, lead=18.55)
prose("light", 356, 576, 296, 2, 4, size=13.72, lead=18.55)
next_page()

leaf("close", "At midnight", "dark")
photo("seasons", 44, 92, 309, 436, full=True)
rows(
    "Winter and summer from the same camera position. Lighting studies from the digital model.",
    44,
    543,
    306,
    11.3,
    15.2,
    "Caption",
    "#c0cbd4",
)
txt(381, 220, "At midnight", 40, "Display", PAPER, track=-1.3)
prose("light", 381, 263, 268, 4, 5, size=17, lead=24, c=PAPER)
line(44, 602, 652, 602, "#52606f")
rows(sections["light"]["paragraphs"][-1], 44, 661, 582, 29.2, 33.2, "Display", PAPER)
next_page()
leaf("notes", "Notes and credits")
pdf.bookmarkPage("credits")
txt(43, 121, "Project record", 45, "Display", INK, track=-1.45)
rows(
    "Tokyo Tower  /  Shiba Park, Minato, Tokyo  /  Opened 23 December 1958",
    44,
    151,
    608,
    13,
    17,
    "Label",
)
rows(
    "Design and supervision by Nikken Sekkei under Tachū Naitō. Client, Nippon Denpatō. Main contractor, Takenaka Corporation. Steel erection, Miyaji. Landmark lighting, Motoko Ishii.",
    44,
    176,
    600,
    12,
    16,
    "Caption",
)
line(44, 221, 652, 221)
txt(44, 259, "Reading and sources", 26, "Display", INK, track=-0.7)
txt(652, 257, "Select a reference to open it.", 10.6, "Caption", GREY, "right")
for j, seq in enumerate([article["notes"][:9], article["notes"][9:]]):
    x = 44 + j * 313
    y = 282
    for k, entry in enumerate(seq):
        n = j * 9 + k + 1
        txt(x, y, str(n).zfill(2), 10.5, "Label", RED)
        txt(
            x + 25,
            y,
            entry[0] if n != 5 else "Foundations, decks, paint and midnight",
            10.6,
            "Label",
            INK,
        )
        y += 13.5
        for label, url in entry[1:]:
            y = rows(label, x + 25, y, 268, 10.1, 12.15, "Caption", GREY, url)
        y += 5
    print("end notes", y)
line(44, 670, 652, 670)
txt(44, 696, "Photography", 25, "Display", INK, track=-0.7)
txt(
    652,
    696,
    "Photographs link to the originals. Licence links below.",
    10,
    "Caption",
    GREY,
    "right",
)
for i, (name, pageno) in enumerate(
    [
        ("cover", 1),
        ("city", 2),
        ("foot", 3),
        ("rivets", 4),
        ("stairs", 6),
        ("through", 6),
        ("window", 7),
        ("horizon", 8),
        ("blue", 10),
    ]
):
    x = 44 + (i // 5) * 313
    y = 721 + i % 5 * 16.5
    meta = photos[name]
    txt(x, y, "p. " + str(pageno), 10.2, "Label", GREY)
    txt(x + 37, y, meta["author"], 10.2, "Caption", INK, url=meta["source"])
    txt(
        x + 288,
        y,
        meta["license"],
        10.2,
        "Label",
        RED,
        "right",
        url=meta["license_url"],
    )
line(44, 802, 652, 802)
rows(
    "Independent study based on published records. Photography resized and cropped under the licences above. The architectural and lighting models are illustrative. This edition was produced with AI assistance.",
    44,
    821,
    610,
    10.4,
    14,
    "Caption",
    GREY,
)
txt(
    44,
    854,
    "Explore the model and download the source files",
    10.6,
    "Label",
    RED,
    url=dest,
)
next_page()
pdf.save()
if issues:
    raise RuntimeError(f"Items beyond the page: {issues}")
