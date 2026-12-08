#!/usr/bin/env python3
"""Covers for the Rajasthan shelf of the NCERT Library (/ncert/?shelf=rajasthan).

DIKSHA's own thumbnails of RSCERT's books are about 56 pixels tall, and the Class 6 to 8
posters are landscape artwork. This fetches each book's full poster from DIKSHA once and
writes a 360x480 WebP to assets/rajasthan/<code>.webp, which js/ncert.js shows as the cover:
a portrait poster is trimmed to 3:4, and a landscape one is set whole on a blurred copy of
itself, so no title is cut off. RBSE publishes no cover images; its books keep the drawn
cover from css/ncert.css.

Run it after tools/rajasthan-catalog.mjs adds a DIKSHA book:

    python tools/rajasthan-covers.py           write the covers that are missing
    python tools/rajasthan-covers.py --force   rewrite every cover
"""
import io
import json
import re
import sys
import urllib.request
from pathlib import Path

from PIL import Image, ImageChops, ImageEnhance, ImageFilter, ImageOps

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "js" / "data" / "rajasthan.js"
OUT = ROOT / "assets" / "rajasthan"
SIZE = (360, 480)
DIKSHA_READ = "https://diksha.gov.in/api/content/v1/read/{}?fields=posterImage"
DIKSHA_TREE = "https://diksha.gov.in/api/course/v1/hierarchy/{}"
HEADERS = {"User-Agent": "pigsfield-catalog (+https://pigsfield.com/)"}


def fetch(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers=HEADERS), timeout=60) as response:
        return response.read()


def poster_url(diksha_id):
    # A single PDF answers to content/read; a textbook collection only to its hierarchy.
    for template in (DIKSHA_READ, DIKSHA_TREE):
        try:
            content = json.loads(fetch(template.format(diksha_id)))["result"]["content"]
        except Exception:
            continue
        if content.get("posterImage"):
            return content["posterImage"]
    raise RuntimeError(f"DIKSHA has no poster for {diksha_id}")


def trim_white(image):
    """Drop a plain white frame around the artwork (some posters are scanned with one)."""
    mask = ImageChops.difference(image, Image.new("RGB", image.size, "white")).convert("L").point(lambda v: 255 if v > 24 else 0)
    box = mask.getbbox()
    if not box:
        return image
    left, top, right, bottom = box
    # Only a thin frame: a cover whose own design runs to a white edge keeps it.
    if left + (image.width - right) > image.width * 0.08 or top + (image.height - bottom) > image.height * 0.08:
        return image
    return image.crop(box)


def make_cover(raw):
    image = Image.open(io.BytesIO(raw))
    if image.mode in ("RGBA", "LA", "P"):
        image = image.convert("RGBA")
        flat = Image.new("RGB", image.size, "white")
        flat.paste(image, mask=image.getchannel("A"))
        image = flat
    image = trim_white(image.convert("RGB"))
    ratio = image.width / image.height
    if 0.68 <= ratio <= 0.86:
        return ImageOps.fit(image, SIZE, Image.LANCZOS, centering=(0.5, 0.4))
    backdrop = ImageOps.fit(image, SIZE, Image.LANCZOS).filter(ImageFilter.GaussianBlur(22))
    backdrop = ImageEnhance.Brightness(backdrop).enhance(0.82)
    front = image.copy()
    front.thumbnail(SIZE, Image.LANCZOS)
    backdrop.paste(front, ((SIZE[0] - front.width) // 2, (SIZE[1] - front.height) // 2))
    return backdrop


def main():
    sys.stdout.reconfigure(encoding="utf-8")  # Hindi titles on a Windows console
    force = "--force" in sys.argv
    text = DATA.read_text(encoding="utf-8")
    data = json.loads(re.search(r"window\.PF_RAJASTHAN = (\{.*\});", text, re.S).group(1))
    OUT.mkdir(parents=True, exist_ok=True)
    written = 0
    for code, _cls, _subject, _language, title, cover, *_rest in data["books"]:
        if not cover:
            continue
        diksha_id = _rest[2]
        dest = ROOT / cover
        if dest.exists() and not force:
            continue
        make_cover(fetch(poster_url(diksha_id))).save(dest, format="WEBP", quality=80, method=6)
        written += 1
        print(f"{code:6} {dest.stat().st_size / 1024:5.1f} KiB  {title}")
    print(f"Wrote {written} cover(s) to {OUT.relative_to(ROOT)}.")


if __name__ == "__main__":
    main()
