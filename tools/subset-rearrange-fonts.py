"""Refresh the optional local WOFF2 subsets after npm run build.

Requires fonttools[woff]. Supply a directory with these upstream font files:
https://github.com/adobe-fonts/source-han-serif/tree/release/SubsetOTF/CN
https://github.com/adobe-fonts/source-han-sans/tree/release/SubsetOTF/CN
https://github.com/google/fonts/tree/main/ofl/ebgaramond
Keep the matching OFL notices beside the generated fonts when upgrading.
"""
import re
import string
import sys
from html import unescape
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

ROOT = Path(__file__).resolve().parents[1]
DEST = ROOT / "stories/rearrange/assets/fonts"
LATIN = string.ascii_letters + string.digits + string.punctuation + " —‘’“”"


def story_text():
    pages = (ROOT / "_site/stories/rearrange").glob("*/index.html")
    chapters = [p.read_text(encoding="utf8") for p in pages]
    html = "".join(page for page in chapters if "data-story-node=" in page)
    if not html:
        raise SystemExit("Build the site before subsetting fonts.")
    html = re.sub(r"<script.*?</script>", "", html, flags=re.S)

    def plain(markup):
        return unescape(re.sub(r"<[^>]+>", "", markup))

    def select(pattern):
        return plain("".join(re.findall(pattern, html, re.S)))

    titles = select(r"<h[12][^>]*>.*?</h[12]>|<strong>.*?</strong>")
    body = select(r'<p data-fragment>.*?</p>|<p class="scene-question">.*?</p>|<section class="story-readings".*?</section>')
    ui = plain(re.sub(r"<p data-fragment>.*?</p>|<h1.*?</h1>|<strong>.*?</strong>", "", html, flags=re.S))
    return {
        "SourceHanSerifCN-Medium.otf": ("Display", titles),
        "SourceHanSerifCN-Regular.otf": ("Text", body),
        "SourceHanSansCN-Normal.otf": ("Sans", ui + "查看全部篇氛围音开关"),
        "EBGaramond-Italic[wght].ttf": ("Italic", LATIN),
    }


def write_subset(path, role, text):
    font = TTFont(path, recalcTimestamp=False)
    if "fvar" in font:
        font = instantiateVariableFont(font, {"wght": 500})
    options = subset.Options()
    options.name_IDs = ["*"]
    options.hinting = False
    builder = subset.Subsetter(options)
    builder.populate(text=LATIN + text)
    builder.subset(font)

    # Retain copyright and license metadata but rename the modified outlines.
    family = "Rearrange " + role
    style = "Italic" if role == "Italic" else "Regular"
    ps = family.replace(" ", "") + "-" + style
    names = {1: family, 2: style, 3: ps, 4: family, 6: ps, 16: family, 17: style}
    for record in font["name"].names:
        if record.nameID in names:
            record.string = names[record.nameID].encode(record.getEncoding())
    if "CFF " in font:
        cff = font["CFF "].cff
        cff.fontNames[0] = ps
        cff[0].FamilyName = cff[0].FullName = family
        for i, fd in enumerate(cff[0].FDArray):
            fd.FontName = f"{ps}-{i}"
    font.flavor = "woff2"
    font.save(DEST / (role.lower() + ".woff2"))


if __name__ == "__main__":
    if len(sys.argv) != 2:
        raise SystemExit("Usage: python tools/subset-rearrange-fonts.py <upstream font directory>")
    for filename, (role, text) in story_text().items():
        write_subset(Path(sys.argv[1]) / filename, role, text)
