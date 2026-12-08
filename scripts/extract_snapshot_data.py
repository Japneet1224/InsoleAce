#!/usr/bin/env python3
"""
Reproducible snapshot-to-TypeScript data extraction & sanitization script for InsoleAce.

Reads frozen live snapshots from teamwork_spec_miner_survey/snapshot/ plus
public/assets/live/asset-manifest.json and emits clean, strictly typed
TypeScript modules in src/data/:
  - mediaManifest.ts
  - products.ts
  - conditions.ts
  - homeContent.ts
  - secondaryContent.ts
  - blogPosts.ts
  - index.ts
"""

from __future__ import annotations

import datetime as dt
import html
import json
import math
import pathlib
import re
import sys
from html.parser import HTMLParser
from typing import Any

REPO_ROOT = pathlib.Path(__file__).resolve().parent.parent
DATA_DIR = REPO_ROOT / "src" / "data"
MANIFEST_PATH = REPO_ROOT / "public" / "assets" / "live" / "asset-manifest.json"
SNAPSHOT_ROOT = pathlib.Path(
    r"C:\Users\japne\.gemini\antigravity\scratch\teamwork\36749a89-5b84-4177-a20f-c48c773e21d5\.agents\teamwork\teamwork_spec_miner_survey\snapshot"
)
TEXT_DUMPS = SNAPSHOT_ROOT / "text_dumps"


def clean_text(raw: str) -> str:
    txt = html.unescape(raw)
    txt = txt.replace("\xa0", " ")
    txt = re.sub(r"[ \t]+", " ", txt)
    return txt.strip()


def strip_tags(raw_html: str) -> str:
    no_tags = re.sub(r"<[^>]+>", " ", raw_html)
    txt = html.unescape(no_tags).replace("\xa0", " ")
    txt = re.sub(r"\s+", " ", txt)
    return txt.strip()


def read_dump_lines(filename: str) -> list[str]:
    return (TEXT_DUMPS / filename).read_text(encoding="utf-8").splitlines()


def extract_body_lines(filename: str) -> list[str]:
    lines = read_dump_lines(filename)
    idx = lines.index("--- BODY TEXT ---")
    body = [ln.strip() for ln in lines[idx + 1 :]]
    # Remove header nav (Skip to content .. Blogs repeated twice) & footer (Shopping Cart .. Scroll to Top)
    start = 0
    for i, ln in enumerate(body):
        if ln == "Blogs":
            start = i + 1
    end = len(body)
    for i in range(start, len(body)):
        if body[i] == "Shopping Cart":
            end = i
            break
    return [ln.replace("\xa0", " ").strip() for ln in body[start:end] if ln.strip()]


def sanitize_blog_html(raw_html: str) -> str:
    # Rewrite agency placeholder links -> /products/
    s = re.sub(r'https?://gogrowth\.co/sample/#?', "/products/", raw_html)
    # Rewrite internal insoleace.com links -> relative SPA paths
    s = re.sub(r'https?://(?:www\.)?insoleace\.com(/[^"\'\s<]*)', r"\1", s)
    s = re.sub(r'https?://(?:www\.)?insoleace\.com(?=["\'\s<])', "/", s)
    # Remove noisy WP block classes, inline styles, data-* attrs, target/rel noise on internal links
    s = re.sub(r'\s+class="[^"]*"', "", s)
    s = re.sub(r'\s+style="[^"]*"', "", s)
    s = re.sub(r'\s+data-[a-z0-9_-]+="[^"]*"', "", s)
    # Unwrap empty <span> wrappers
    s = re.sub(r"</?span[^>]*>", "", s)
    # Collapse excessive blank lines
    s = re.sub(r"\n{3,}", "\n\n", s)
    return s.strip()


class ProductHtmlParser(HTMLParser):
    """Lightweight block extractor for WooCommerce product description HTML."""

    def __init__(self) -> None:
        super().__init__()
        self.blocks: list[tuple[str, str]] = []
        self._stack: list[str] = []
        self._buf: list[str] = []
        self._in_table = False
        self._table_rows: list[list[str]] = []
        self._cur_row: list[str] = []
        self._in_cell = False
        self._cell_buf: list[str] = []

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        t = tag.lower()
        if t == "table":
            self._in_table = True
            self._table_rows = []
            return
        if self._in_table:
            if t == "tr":
                self._cur_row = []
            elif t in ("td", "th"):
                self._in_cell = True
                self._cell_buf = []
            return
        if t in ("h2", "h3", "h4", "p", "li") and not self._stack:
            self._stack.append(t)
            self._buf = []
        elif t == "br" and self._stack:
            self._buf.append("\n")

    def handle_endtag(self, tag: str) -> None:
        t = tag.lower()
        if self._in_table:
            if t in ("td", "th") and self._in_cell:
                self._cur_row.append(clean_text("".join(self._cell_buf)))
                self._in_cell = False
            elif t == "tr" and self._cur_row:
                self._table_rows.append(self._cur_row)
            elif t == "table":
                self._in_table = False
                self.blocks.append(("table", json.dumps(self._table_rows)))
            return
        if self._stack and self._stack[-1] == t:
            self._stack.pop()
            raw = "".join(self._buf)
            txt = "\n".join(clean_text(part) for part in raw.splitlines() if clean_text(part))
            if txt:
                self.blocks.append((t, txt))
            self._buf = []

    def handle_data(self, data: str) -> None:
        if self._in_table and self._in_cell:
            self._cell_buf.append(data)
        elif self._stack:
            self._buf.append(data)


def parse_product_description(desc_html: str) -> dict[str, Any]:
    parser = ProductHtmlParser()
    parser.feed(desc_html)
    blocks = parser.blocks

    sections: list[dict[str, Any]] = []
    anatomy_title = "Build and Materials"
    anatomy_intro = ""
    anatomy_layers: list[dict[str, str]] = []
    specs: list[dict[str, str]] = []
    what_you_get: list[str] = []
    how_to_order: list[str] = []
    faqs: list[dict[str, str]] = []

    cur_heading: str | None = None
    cur_paragraphs: list[str] = []
    cur_bullets: list[str] = []
    mode = "sections"  # sections | anatomy | what_you_get | specs | how_to_order | faqs
    pending_q: str | None = None

    def flush_section() -> None:
        nonlocal cur_heading, cur_paragraphs, cur_bullets
        if cur_heading and mode == "sections":
            sec: dict[str, Any] = {"heading": cur_heading, "paragraphs": cur_paragraphs}
            if cur_bullets:
                sec["bullets"] = cur_bullets
            sections.append(sec)
        cur_heading = None
        cur_paragraphs = []
        cur_bullets = []

    for tag, content in blocks:
        if tag == "table":
            rows = json.loads(content)
            for row in rows:
                if len(row) >= 2 and row[0] and row[1]:
                    specs.append({"label": row[0], "value": row[1]})
            continue

        is_heading = tag in ("h2", "h3", "h4") or (
            tag == "p" and content.strip().lower() == "build and materials"
        )
        if is_heading:
            low = content.lower()
            if "frequently asked questions" in low:
                flush_section()
                mode = "faqs"
                pending_q = None
                continue
            if mode == "faqs":
                # EVA uses <h4> for FAQ questions
                pending_q = content
                continue
            if "build and materials" in low:
                flush_section()
                mode = "anatomy"
                anatomy_title = content
                continue
            if "what you get in every pair" in low:
                flush_section()
                mode = "what_you_get"
                continue
            if "specifications" in low or content.strip() == "":
                flush_section()
                mode = "specs"
                continue
            if "how to order" in low:
                flush_section()
                mode = "how_to_order"
                continue

            flush_section()
            mode = "sections"
            cur_heading = content
            continue

        # Body block (p or li)
        if mode == "anatomy":
            if tag == "li" and ("—" in content or "-" in content):
                sep = "—" if "—" in content else "-"
                layer_name, desc = [p.strip() for p in content.split(sep, 1)]
                anatomy_layers.append({"layer": layer_name, "description": desc})
            else:
                # Some HTML puts paragraphs inside Inside section before Build and Materials
                anatomy_intro = (anatomy_intro + " " + content).strip()
        elif mode == "what_you_get":
            if tag == "li":
                what_you_get.append(content)
        elif mode == "how_to_order":
            how_to_order.extend([ln for ln in content.splitlines() if ln.strip()])
        elif mode == "faqs":
            if pending_q is not None:
                faqs.append({"question": pending_q, "answer": content})
                pending_q = None
            elif "\n" in content:
                # MCR packs "Question?\nAnswer..." inside a single <p>
                parts = content.split("\n", 1)
                faqs.append({"question": parts[0].strip(), "answer": parts[1].strip()})
        else:
            if cur_heading and "inside the insoleace" in cur_heading.lower() and tag == "p" and not anatomy_intro:
                anatomy_intro = content
            if tag == "li":
                cur_bullets.append(content)
            else:
                cur_paragraphs.extend([ln for ln in content.splitlines() if ln.strip()])

    flush_section()
    return {
        "anatomyTitle": anatomy_title,
        "anatomyIntro": anatomy_intro,
        "anatomyLayers": anatomy_layers,
        "specifications": specs,
        "descriptionSections": sections,
        "whatYouGet": what_you_get,
        "howToOrder": how_to_order,
        "faqs": faqs,
    }


def ts_module(header: str, imports: str, body: str) -> str:
    return f"// Auto-generated from frozen live snapshot via scripts/extract_snapshot_data.py\n{header}\n{imports}\n{body}\n"


def to_ts_json(obj: Any) -> str:
    return json.dumps(obj, indent=2, ensure_ascii=False)


def main() -> int:
    if not MANIFEST_PATH.exists():
        raise FileNotFoundError(f"Missing {MANIFEST_PATH}. Run harvest_live_assets.py first.")
    manifest = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))
    by_id: dict[str, str] = manifest["by_id"]

    DATA_DIR.mkdir(parents=True, exist_ok=True)
    extracted_pages = json.loads(
        (SNAPSHOT_ROOT / "extracted_pages.json").read_text(encoding="utf-8")
    )["pages"]

    # 1. mediaManifest.ts
    media_manifest = {
        "logoUrl": by_id["brand-logo-header"],
        "sizeGuideImageUrl": by_id["shared-size-guide"],
        "heroArtUrl": "/assets/hero/insoleace-hero.png",
        "cutouts": {
            "eva": "/assets/hero/eva-insole.png",
            "mcr": "/assets/hero/mcr-insole.png",
        },
        "reels": {
            "hero-reel": {
                "id": "hero-reel",
                "mp4Url": "/media/reels/hero-reel.mp4",
                "webmUrl": "/media/reels/hero-reel.webm",
                "posterUrl": "/media/reels/hero-reel-poster.webp",
                "width": 1280,
                "height": 720,
                "ariaLabel": "InsoleAce orthotic insoles studio showcase reel",
            },
            "eva-flex": {
                "id": "eva-flex",
                "mp4Url": "/media/reels/eva-flex.mp4",
                "webmUrl": "/media/reels/eva-flex.webm",
                "posterUrl": "/media/reels/eva-flex-poster.webp",
                "width": 1280,
                "height": 720,
                "ariaLabel": "EVA Upper-Corrective orthotic insole impact and rebound motion study",
            },
            "mcr-cushion": {
                "id": "mcr-cushion",
                "mp4Url": "/media/reels/mcr-cushion.mp4",
                "webmUrl": "/media/reels/mcr-cushion.webm",
                "posterUrl": "/media/reels/mcr-cushion-poster.webp",
                "width": 1280,
                "height": 720,
                "ariaLabel": "MCR Upper-Corrective orthotic insole pressure dispersion study",
            },
            "workshop-craft": {
                "id": "workshop-craft",
                "mp4Url": "/media/reels/workshop-craft.mp4",
                "webmUrl": "/media/reels/workshop-craft.webm",
                "posterUrl": "/media/reels/workshop-craft-poster.webp",
                "width": 1280,
                "height": 720,
                "ariaLabel": "Meerut orthotic insole workshop hand-crafting reel",
            },
        },
        "sequences": {
            "arch-explode": {
                "id": "arch-explode",
                "frameBaseUrl": "/media/frames/arch-explode",
                "framePattern": "frame_{index:04d}.webp",
                "startIndex": 1,
                "frameCount": 60,
                "extension": "webp",
                "posterUrl": "/media/frames/arch-explode/frame_0045.webp",
                "width": 1280,
                "height": 720,
                "title": "3-Layer Orthotic Arch Architecture",
            },
            "pressure-stride": {
                "id": "pressure-stride",
                "frameBaseUrl": "/media/frames/pressure-stride",
                "framePattern": "frame_{index:04d}.webp",
                "startIndex": 1,
                "frameCount": 60,
                "extension": "webp",
                "posterUrl": "/media/frames/pressure-stride/frame_0045.webp",
                "width": 1280,
                "height": 720,
                "title": "Plantar Pressure Gait Redistribution",
            },
        },
    }
    (DATA_DIR / "mediaManifest.ts").write_text(
        ts_module(
            "",
            "import type { MediaManifest } from '../types/insoleace';\n",
            f"export const MEDIA_MANIFEST: MediaManifest = {to_ts_json(media_manifest)};",
        ),
        encoding="utf-8",
    )

    # 2. products.ts
    wc_products = json.loads(
        (SNAPSHOT_ROOT / "wp-json_wc_store_v1_products_per_page_100").read_text(encoding="utf-8")
    )
    wc_by_id = {int(p["id"]): p for p in wc_products}

    eva_raw = wc_by_id[375]
    mcr_raw = wc_by_id[364]

    eva_parsed = parse_product_description(eva_raw["description"])
    mcr_parsed = parse_product_description(mcr_raw["description"])

    eva_page = extracted_pages["product_eva-upper-corrective-orthotic-insoles.html"]
    mcr_page = extracted_pages["product_mcr-upper-corrective-orthotic-insoles.html"]

    uk_sizes = [f"UK {n}" for n in range(3, 13)]

    def build_variations(raw_prod: dict[str, Any], key: str) -> list[dict[str, Any]]:
        price = int(raw_prod["prices"]["price"])
        reg = int(raw_prod["prices"]["regular_price"])
        out: list[dict[str, Any]] = []
        for idx, v in enumerate(raw_prod["variations"]):
            size = next(
                (a["value"] for a in v["attributes"] if a["name"].lower() == "foot size"),
                uk_sizes[idx],
            )
            size_code = size.replace(" ", "")
            var_obj: dict[str, Any] = {
                "id": int(v["id"]),
                "sku": f"IA-{key.upper()}-{size_code}",
                "gender": "Unisex",
                "footSize": size,
                "priceInr": price,
                "regularPriceInr": reg,
                "inStock": bool(raw_prod.get("is_in_stock", True)),
            }
            out.append(var_obj)
        return out

    eva_images = [
        {
            "id": int(eva_raw["images"][0]["id"]),
            "src": by_id["eva-01-main"],
            "alt": "InsoleAce EVA Upper-Corrective Orthotic Insoles front pair view",
        },
        {
            "id": int(eva_raw["images"][1]["id"]),
            "src": by_id["eva-02-angle"],
            "alt": "EVA corrective orthotic insoles for sports and running by InsoleAce",
        },
        {
            "id": int(eva_raw["images"][2]["id"]),
            "src": by_id["eva-03-detail"],
            "alt": "EVA closed-cell foam arch contour and heel cup detail by InsoleAce",
        },
        {
            "id": int(eva_raw["images"][3]["id"]),
            "src": by_id["eva-04-sole"],
            "alt": "EVA corrective orthotic insoles base grip and arch profile by InsoleAce",
        },
    ]

    mcr_images = [
        {
            "id": int(mcr_raw["images"][0]["id"]),
            "src": by_id["mcr-01-main"],
            "alt": "MCR corrective orthotic insoles for flat feet and pain relief by InsoleAce",
        },
        {
            "id": int(mcr_raw["images"][1]["id"]),
            "src": by_id["mcr-02-white-details"],
            "alt": "MCR corrective orthotic insoles material layer callout diagram by InsoleAce",
        },
        {
            "id": int(mcr_raw["images"][2]["id"]),
            "src": by_id["mcr-03-view"],
            "alt": "MCR soft cushioned orthotic insoles angled showcase by InsoleAce",
        },
        {
            "id": int(mcr_raw["images"][3]["id"]),
            "src": by_id["mcr-04-profile"],
            "alt": "MCR corrective orthotic insoles side arch profile by InsoleAce",
        },
        {
            "id": int(mcr_raw["images"][4]["id"]),
            "src": by_id["mcr-05-detail"],
            "alt": "MCR Micro Cellular Rubber diabetic-safe top fabric detail by InsoleAce",
        },
        {
            "id": int(mcr_raw["images"][5]["id"]),
            "src": by_id["mcr-06-cushion"],
            "alt": "MCR metatarsal and deep heel cradle cushioning zones by InsoleAce",
        },
        {
            "id": int(mcr_raw["images"][6]["id"]),
            "src": by_id["mcr-07-sole"],
            "alt": "MCR corrective orthotic insoles anti-slip underside grip by InsoleAce",
        },
    ]

    products_dict = {
        "eva": {
            "id": 375,
            "key": "eva",
            "slug": eva_raw["slug"],
            "permalinkPath": f"/product/{eva_raw['slug']}/",
            "name": clean_text(eva_raw["name"]),
            "homeCardName": "EVA Upper-Corrective Orthotic Insole",
            "seoTitle": clean_text(eva_page["title"]),
            "metaDescription": clean_text(eva_page["description"]),
            "priceInr": int(eva_raw["prices"]["price"]),
            "regularPriceInr": int(eva_raw["prices"]["regular_price"]),
            "onSale": bool(eva_raw["on_sale"]),
            "averageRating": float(eva_raw["average_rating"]),
            "reviewCount": int(eva_raw["review_count"]),
            "category": {"id": 33, "name": "Foot Orthotic", "slug": "foot-orthotic"},
            "tags": [t["name"] for t in eva_raw["tags"]],
            "shortDescription": strip_tags(eva_raw["short_description"]),
            "anatomyTitle": eva_parsed["anatomyTitle"],
            "anatomyIntro": eva_parsed["anatomyIntro"],
            "anatomyLayers": eva_parsed["anatomyLayers"],
            "specifications": eva_parsed["specifications"],
            "descriptionSections": eva_parsed["descriptionSections"],
            "whatYouGet": eva_parsed["whatYouGet"],
            "howToOrder": eva_parsed["howToOrder"],
            "faqs": eva_parsed["faqs"],
            "images": eva_images,
            "studioCutoutUrl": "/assets/hero/eva-insole.png",
            "sizes": uk_sizes,
            "variations": build_variations(eva_raw, "eva"),
        },
        "mcr": {
            "id": 364,
            "key": "mcr",
            "slug": mcr_raw["slug"],
            "permalinkPath": f"/product/{mcr_raw['slug']}/",
            "name": clean_text(mcr_raw["name"]),
            "homeCardName": "MCR Upper-Corrective Orthotic Insole",
            "seoTitle": clean_text(mcr_page["title"]),
            "metaDescription": clean_text(mcr_page["description"]),
            "priceInr": int(mcr_raw["prices"]["price"]),
            "regularPriceInr": int(mcr_raw["prices"]["regular_price"]),
            "onSale": bool(mcr_raw["on_sale"]),
            "averageRating": float(mcr_raw["average_rating"]),
            "reviewCount": int(mcr_raw["review_count"]),
            "category": {"id": 33, "name": "Foot Orthotic", "slug": "foot-orthotic"},
            "tags": [t["name"] for t in mcr_raw["tags"]],
            "shortDescription": strip_tags(mcr_raw["short_description"]),
            "anatomyTitle": mcr_parsed["anatomyTitle"],
            "anatomyIntro": mcr_parsed["anatomyIntro"],
            "anatomyLayers": mcr_parsed["anatomyLayers"],
            "specifications": mcr_parsed["specifications"],
            "descriptionSections": mcr_parsed["descriptionSections"],
            "whatYouGet": mcr_parsed["whatYouGet"],
            "howToOrder": mcr_parsed["howToOrder"],
            "faqs": mcr_parsed["faqs"],
            "images": mcr_images,
            "studioCutoutUrl": "/assets/hero/mcr-insole.png",
            "sizes": uk_sizes,
            "colours": ["Black", "Brown"],
            "variations": build_variations(mcr_raw, "mcr"),
        },
    }

    size_guide_rows = [
        {"ourSize": "3", "ukLabel": "UK 3", "footLengthCm": 23, "euSize": "37–38"},
        {"ourSize": "4", "ukLabel": "UK 4", "footLengthCm": 24, "euSize": "38–39"},
        {"ourSize": "5", "ukLabel": "UK 5", "footLengthCm": 24.5, "euSize": "39–40"},
        {"ourSize": "6", "ukLabel": "UK 6", "footLengthCm": 25.5, "euSize": "40–41"},
        {"ourSize": "7", "ukLabel": "UK 7", "footLengthCm": 26.5, "euSize": "41–42"},
        {"ourSize": "8", "ukLabel": "UK 8", "footLengthCm": 27, "euSize": "43–44"},
        {"ourSize": "9", "ukLabel": "UK 9", "footLengthCm": 28, "euSize": "44–45"},
        {"ourSize": "10", "ukLabel": "UK 10", "footLengthCm": 29, "euSize": "46–47"},
        {"ourSize": "11", "ukLabel": "UK 11", "footLengthCm": 29.5, "euSize": "47–48"},
        {"ourSize": "12", "ukLabel": "UK 12", "footLengthCm": 30, "euSize": "48"},
    ]

    eva_dump = extract_body_lines("product_eva-upper-corrective-orthotic-insoles.txt")
    step_lines = [ln for ln in eva_dump if ln.startswith("Step ")]
    fit_idx = eva_dump.index("Fit Recommendations")
    add_idx = eva_dump.index("Additional Notes")
    rel_idx = eva_dump.index("Related products")
    fit_recs = eva_dump[fit_idx + 1 : add_idx]
    fit_notes = eva_dump[add_idx + 1 : rel_idx]

    products_body = (
        f"export const PRODUCTS: Record<ProductId, Product> = {to_ts_json(products_dict)};\n\n"
        f"export const PRODUCTS_LIST: Product[] = [PRODUCTS.eva, PRODUCTS.mcr];\n\n"
        f"export const SIZE_GUIDE_ROWS: SizeGuideRow[] = {to_ts_json(size_guide_rows)};\n\n"
        f"export const SIZE_GUIDE_STEPS: string[] = {to_ts_json(step_lines)};\n\n"
        f"export const FIT_RECOMMENDATIONS: string[] = {to_ts_json(fit_recs)};\n\n"
        f"export const FIT_ADDITIONAL_NOTES: string[] = {to_ts_json(fit_notes)};"
    )
    (DATA_DIR / "products.ts").write_text(
        ts_module(
            "",
            "import type { Product, ProductId, SizeGuideRow } from '../types/insoleace';\n",
            products_body,
        ),
        encoding="utf-8",
    )

    # 3. conditions.ts
    def parse_condition(
        slug: str,
        dump_file: str,
        image_url: str,
        recommended: str,
        secondary_images: list[str] | None = None,
    ) -> dict[str, Any]:
        lines = extract_body_lines(dump_file)
        page_meta = extracted_pages[f"{slug}.html"]
        nav_label = lines[0]
        headline = lines[1]
        overview = lines[2]

        causes = None
        arch_note = None
        symptoms: list[str] = []
        pain_points: list[str] = []
        faqs: list[dict[str, str]] = []

        section = "overview"
        i = 3
        while i < len(lines):
            ln = lines[i]
            if ln.startswith("Causes:"):
                section = "causes"
                causes = [{"title": "Causes", "body": lines[i + 1]}]
                i += 2
                continue
            if ln == "Arch Collapses":
                arch_note = {"title": "Arch Collapses", "body": lines[i + 1]}
                i += 2
                continue
            if ln.startswith("Common Symptoms"):
                section = "symptoms"
                i += 1
                continue
            if ln.startswith("Pain Points"):
                section = "pain_points"
                i += 1
                continue
            if ln == "Common FAQs":
                section = "faqs"
                i += 1
                continue
            if ln == "Find Out What's Better For You!":
                break

            if section == "symptoms":
                symptoms.append(ln)
                i += 1
            elif section == "pain_points":
                pain_points.append(ln)
                i += 1
            elif section == "faqs":
                q = ln
                a = lines[i + 1] if i + 1 < len(lines) else ""
                # Fix verified live typo: "Both MCA & EVA" -> "Both MCR & EVA"
                a = a.replace("Both MCA & EVA", "Both MCR & EVA")
                faqs.append({"question": q, "answer": a})
                i += 2
            else:
                i += 1

        obj: dict[str, Any] = {
            "slug": slug,
            "path": f"/{slug}/",
            "navLabel": nav_label,
            "seoTitle": clean_text(page_meta["title"]),
            "metaDescription": clean_text(page_meta["description"]),
            "heroLabel": nav_label,
            "headline": headline,
            "overview": overview,
            "symptoms": symptoms,
            "faqs": faqs,
            "imageUrl": image_url,
            "recommendedMaterial": recommended,
        }
        if causes:
            obj["causes"] = causes
        if arch_note:
            obj["archCollapseNote"] = arch_note
        if pain_points:
            obj["painPoints"] = pain_points
        if secondary_images:
            obj["secondaryImages"] = secondary_images
        return obj

    conditions_dict = {
        "adult-acquired-flat-foot": parse_condition(
            "adult-acquired-flat-foot",
            "adult-acquired-flat-foot.txt",
            by_id["cond-adult-flatfoot"],
            "MCR",
        ),
        "arthritis-foot-pain": parse_condition(
            "arthritis-foot-pain",
            "arthritis-foot-pain.txt",
            by_id["cond-arthritis"],
            "EVA / MCR",
        ),
        "diabetic-foot-pain-sensitive-feet": parse_condition(
            "diabetic-foot-pain-sensitive-feet",
            "diabetic-foot-pain-sensitive-feet.txt",
            by_id["cond-diabetic"],
            "MCR",
        ),
        "flat-feet-fallen-arches": parse_condition(
            "flat-feet-fallen-arches",
            "flat-feet-fallen-arches.txt",
            by_id["cond-flat-feet"],
            "MCR",
        ),
        "heel-pain-plantar-fasciitis": parse_condition(
            "heel-pain-plantar-fasciitis",
            "heel-pain-plantar-fasciitis.txt",
            by_id["cond-plantar-page"],
            "EVA / MCR",
        ),
        "long-standing-hours": parse_condition(
            "long-standing-hours",
            "long-standing-hours.txt",
            by_id["cond-long-standing-hero"],
            "EVA / MCR",
            [by_id["cond-long-standing-1"], by_id["cond-long-standing-2"]],
        ),
        "mortons-neuroma": parse_condition(
            "mortons-neuroma",
            "mortons-neuroma.txt",
            by_id["cond-mortons-page"],
            "MCR",
        ),
    }

    conditions_body = (
        f"export const CONDITIONS: Record<string, ConditionPageData> = {to_ts_json(conditions_dict)};\n\n"
        f"export const CONDITION_SLUGS: string[] = Object.keys(CONDITIONS);\n\n"
        f"export const CONDITIONS_LIST: ConditionPageData[] = Object.values(CONDITIONS);"
    )
    (DATA_DIR / "conditions.ts").write_text(
        ts_module("", "import type { ConditionPageData } from '../types/insoleace';\n", conditions_body),
        encoding="utf-8",
    )

    # 4. homeContent.ts
    home_lines = extract_body_lines("home.txt")
    home_meta_raw = extracted_pages["home.html"]

    def slice_between(lines: list[str], start_marker: str, end_marker: str) -> list[str]:
        s = lines.index(start_marker)
        e = lines.index(end_marker, s + 1)
        return lines[s + 1 : e]

    home_hero = {
        "tagLinkText": "Comfort Your Feet",
        "tagLinkHref": "/products/",
        "badgeText": "Medically Recommended",
        "headlineTop": "Walk Pain-Free.",
        "headlineBottom": "Live Free.",
        "body": home_lines[home_lines.index("Live Free.") + 1],
        "primaryCta": {"label": "Shop Insoles", "href": "/products/"},
        "secondaryCta": {"label": "Shop by Medical Conditions", "href": "#medical-condition"},
        "counters": [
            {"label": "Soles Healed", "fromValue": 2, "toValue": 7, "suffix": "K+"},
            {"label": "Repeated Customers", "fromValue": 10, "toValue": 83, "suffix": "%"},
        ],
    }

    what_are_insoles = {
        "heading": "What Are Insoles?",
        "paragraphs": slice_between(
            home_lines,
            "What Are Insoles?",
            "Buy Shoe Insoles Online, Straight From the Makers",
        ),
    }

    makers_story = {
        "heading": "Buy Shoe Insoles Online, Straight From the Makers",
        "paragraphs": slice_between(
            home_lines,
            "Buy Shoe Insoles Online, Straight From the Makers",
            "Shop By Problem",
        ),
    }

    prob_lines = slice_between(home_lines, "Shop By Problem", "Choose Your Right Sole-Mate")
    shop_by_problem = {
        "heading": "Shop By Problem",
        "subtitle": prob_lines[0],
        "cards": [
            {
                "id": "flat-feet",
                "title": prob_lines[1],
                "subtitle": prob_lines[2],
                "ctaLabel": prob_lines[3],
                "href": "/products/",
                "imageUrl": by_id["home-problem-1"],
            },
            {
                "id": "long-standing",
                "title": prob_lines[4],
                "subtitle": prob_lines[5],
                "ctaLabel": prob_lines[6],
                "href": "/products/",
                "imageUrl": by_id["home-problem-2"],
            },
            {
                "id": "uncomfortable-shoes",
                "title": prob_lines[7],
                "subtitle": prob_lines[8],
                "ctaLabel": prob_lines[9],
                "href": "/products/",
                "imageUrl": by_id["home-problem-3"],
            },
            {
                "id": "medical-foot-pain",
                "title": prob_lines[10],
                "subtitle": prob_lines[11],
                "ctaLabel": prob_lines[12],
                "href": "/products/",
                "imageUrl": by_id["home-problem-4"],
            },
        ],
    }

    sm_lines = slice_between(home_lines, "Choose Your Right Sole-Mate", "How It Works")
    mcr_idx = sm_lines.index("MCR Upper-Corrective Orthotic Insole")
    eva_sm = sm_lines[:mcr_idx]
    mcr_sm = sm_lines[mcr_idx:]

    sole_mate_cards = [
        {
            "id": "eva",
            "title": eva_sm[0],
            "subtitle": eva_sm[2],
            "bullets": eva_sm[3 : eva_sm.index("Shop Now")],
            "imageUrl": by_id["eva-home-card"],
            "shopHref": "/product/eva-upper-corrective-orthotic-insoles/",
            "readMoreHref": "/product/eva-upper-corrective-orthotic-insoles/",
        },
        {
            "id": "mcr",
            "title": mcr_sm[0],
            "subtitle": mcr_sm[2],
            "bullets": mcr_sm[3 : mcr_sm.index("Shop Now")],
            "imageUrl": by_id["mcr-01-main"],
            "shopHref": "/product/mcr-upper-corrective-orthotic-insoles/",
            "readMoreHref": "/product/mcr-upper-corrective-orthotic-insoles/",
        },
    ]

    hiw_lines = slice_between(home_lines, "How It Works", "Find Out What's Better For You!")
    how_it_works = {
        "heading": "How It Works",
        "subtitle": hiw_lines[0],
        "steps": [
            {"step": 1, "title": hiw_lines[1], "description": hiw_lines[2]},
            {"step": 2, "title": hiw_lines[3], "description": hiw_lines[4]},
            {"step": 3, "title": hiw_lines[5], "description": hiw_lines[6]},
        ],
    }

    cmp_lines = slice_between(home_lines, "Best Choice", "Shop By Medical Condition")
    comparison_rows = []
    for j in range(0, len(cmp_lines), 4):
        best = cmp_lines[j + 3]
        row_obj: dict[str, Any] = {
            "condition": cmp_lines[j],
            "eva": cmp_lines[j + 1],
            "mcr": cmp_lines[j + 2],
            "bestChoice": best,
        }
        if best in ("EVA", "MCR"):
            row_obj["recommendedProduct"] = best.lower()
        comparison_rows.append(row_obj)

    mc_lines = slice_between(home_lines, "Shop By Medical Condition", "Why You Need Us?")
    mc_slugs = [
        "/heel-pain-plantar-fasciitis/",
        "/diabetic-foot-pain-sensitive-feet/",
        "/arthritis-foot-pain/",
        "/long-standing-hours/",
        "/mortons-neuroma/",
        "/adult-acquired-flat-foot/",
    ]
    mc_imgs = [
        by_id["cond-plantar-home"],
        by_id["cond-diabetic"],
        by_id["cond-arthritis"],
        by_id["cond-long-standing-hero"],
        by_id["cond-mortons-home"],
        by_id["cond-adult-flatfoot"],
    ]
    medical_condition_cards = []
    for k in range(6):
        base = k * 4
        medical_condition_cards.append(
            {
                "slug": mc_slugs[k].strip("/"),
                "title": mc_lines[base],
                "description": mc_lines[base + 1],
                "highlightTag": mc_lines[base + 2],
                "href": mc_slugs[k],
                "imageUrl": mc_imgs[k],
            }
        )

    wnu_lines = slice_between(home_lines, "Why You Need Us?", "Step Into Comfort Today")
    why_need_us = {
        "heading": "Why You Need Us?",
        "subtitle": wnu_lines[0],
        "cards": [
            {"id": f"why-{m + 1}", "title": wnu_lines[1 + m * 2], "description": wnu_lines[2 + m * 2]}
            for m in range(6)
        ],
    }

    cta_lines = slice_between(home_lines, "Step Into Comfort Today", "5.0")
    step_into_comfort_cta = {
        "heading": "Step Into Comfort Today",
        "body": cta_lines[0],
        "ctaLabel": cta_lines[1],
        "ctaHref": "/products/",
    }

    site_reviews_summary = {
        "average": 5.0,
        "count": 4,
        "label": "5.0 out of 5 stars (based on 4 reviews)",
    }

    site_reviews = [
        {
            "id": 1,
            "title": "Found Comfort & Relax",
            "dateFormatted": "May 31, 2026",
            "reviewOfLabel": "Review of Buy EVA Upper-Corrective Orthotic Insoles Online and MCR Upper – Corrective Orthotic Insoles",
            "body": home_lines[home_lines.index("Found Comfort & Relax") + 3],
            "author": "Asmita",
            "rating": 5,
        },
        {
            "id": 2,
            "title": "Daily routine and workout improvement",
            "dateFormatted": "May 31, 2026",
            "reviewOfLabel": "Review of Buy EVA Upper-Corrective Orthotic Insoles Online and MCR Upper – Corrective Orthotic Insoles",
            "body": home_lines[home_lines.index("Daily routine and workout improvement") + 3],
            "author": "Tanish",
            "rating": 5,
        },
        {
            "id": 3,
            "title": "The best insoles I have tried till date.",
            "dateFormatted": "May 31, 2026",
            "reviewOfLabel": "Review of Buy EVA Upper-Corrective Orthotic Insoles Online and MCR Upper – Corrective Orthotic Insoles",
            "body": home_lines[home_lines.index("The best insoles I have tried till date.") + 3],
            "author": "Abhisek Pattnaik",
            "rating": 5,
        },
        {
            "id": 4,
            "title": "Found Comfort",
            "dateFormatted": "March 29, 2026",
            "body": home_lines[home_lines.index("Found Comfort") + 2],
            "author": "Ashima",
            "rating": 5,
        },
    ]

    wc_reviews_raw = json.loads((SNAPSHOT_ROOT / "wc_reviews.json").read_text(encoding="utf-8"))
    wc_product_reviews = []
    for r in wc_reviews_raw:
        created = dt.datetime.fromisoformat(r["date_created_gmt"]).strftime("%B %d, %Y")
        wc_product_reviews.append(
            {
                "id": int(r["id"]),
                "productId": int(r["product_id"]),
                "title": clean_text(r["reviewer"]),
                "author": clean_text(r["reviewer"]),
                "dateFormatted": created,
                "rating": int(r["rating"]),
                "body": strip_tags(r["review"]),
                "verified": bool(r.get("verified", False)),
            }
        )

    testimonials = [
        {
            "id": "neetu-singh",
            "author": "Neetu SIngh",
            "initials": "NS",
            "conditionTag": "Flat Feet",
            "title": "Found Comfort & Peace",
            "rating": 5,
            "quote": home_lines[home_lines.index("Found Comfort & Peace") + 6],
            "timeAgoOrDate": "7 Days Ago",
        },
        {
            "id": "sunita-nair",
            "author": "Sunita Nair",
            "initials": "SN",
            "conditionTag": "Arthritis Feet Pain",
            "title": "Great Cushioning & Support",
            "rating": 5,
            "quote": home_lines[home_lines.index("Great Cushioning & Support") + 6],
            "timeAgoOrDate": "10.04.2024",
        },
        {
            "id": "anil-sharma",
            "author": "Anil Sharma",
            "initials": "AS",
            "conditionTag": "Plantar Fasciitis",
            "title": "Heel Pain Support",
            "rating": 5,
            "quote": home_lines[home_lines.index("Heel Pain Support") + 6],
            "timeAgoOrDate": "5 Month Ago",
        },
        {
            "id": "rekha-gujral",
            "author": "Rekha Gujral",
            "initials": "RG",
            "conditionTag": "Uncomfortable Footwear",
            "title": "Comfort for Long Standing",
            "rating": 5,
            "quote": home_lines[home_lines.index("Comfort for Long Standing") + 6],
            "timeAgoOrDate": "1 Month Ago",
            # Omit avatarUrl cleanly instead of Elementor placeholder.png
        },
    ]

    faq_lines = home_lines[home_lines.index("Common FAQs") + 1 :]
    home_faqs = []
    cur_q: str | None = None
    cur_ans_parts: list[str] = []
    for ln in faq_lines:
        if ln.endswith("?"):
            if cur_q is not None:
                home_faqs.append({"question": cur_q, "answer": "\n\n".join(cur_ans_parts)})
            cur_q = ln
            cur_ans_parts = []
        else:
            cur_ans_parts.append(ln)
    if cur_q is not None:
        home_faqs.append({"question": cur_q, "answer": "\n\n".join(cur_ans_parts)})

    home_meta = {
        "path": "/",
        "title": clean_text(home_meta_raw["title"]),
        "description": clean_text(home_meta_raw["description"]),
    }

    home_body = (
        f"export const HOME_HERO = {to_ts_json(home_hero)} as const;\n\n"
        f"export const WHAT_ARE_INSOLES = {to_ts_json(what_are_insoles)} as const;\n\n"
        f"export const MAKERS_STORY = {to_ts_json(makers_story)} as const;\n\n"
        f"export const SHOP_BY_PROBLEM = {to_ts_json(shop_by_problem)};\n\n"
        f"export const SOLE_MATE_CARDS: SoleMateCard[] = {to_ts_json(sole_mate_cards)};\n\n"
        f"export const HOW_IT_WORKS = {to_ts_json(how_it_works)};\n\n"
        f"export const COMPARISON_ROWS: ComparisonRow[] = {to_ts_json(comparison_rows)};\n\n"
        f"export const MEDICAL_CONDITION_CARDS: MedicalConditionCard[] = {to_ts_json(medical_condition_cards)};\n\n"
        f"export const WHY_NEED_US = {to_ts_json(why_need_us)};\n\n"
        f"export const STEP_INTO_COMFORT_CTA = {to_ts_json(step_into_comfort_cta)} as const;\n\n"
        f"export const SITE_REVIEWS_SUMMARY = {to_ts_json(site_reviews_summary)} as const;\n\n"
        f"export const SITE_REVIEWS: ReviewItem[] = {to_ts_json(site_reviews)};\n\n"
        f"export const WC_PRODUCT_REVIEWS: ReviewItem[] = {to_ts_json(wc_product_reviews)};\n\n"
        f"export const TESTIMONIALS: TestimonialItem[] = {to_ts_json(testimonials)};\n\n"
        f"export const HOME_FAQS: FaqItem[] = {to_ts_json(home_faqs)};\n\n"
        f"export const HOME_META: PageMetadata = {to_ts_json(home_meta)};"
    )
    (DATA_DIR / "homeContent.ts").write_text(
        ts_module(
            "",
            (
                "import type {\n"
                "  ComparisonRow,\n"
                "  FaqItem,\n"
                "  MedicalConditionCard,\n"
                "  PageMetadata,\n"
                "  ReviewItem,\n"
                "  SoleMateCard,\n"
                "  TestimonialItem,\n"
                "} from '../types/insoleace';\n"
            ),
            home_body,
        ),
        encoding="utf-8",
    )

    # 5. secondaryContent.ts
    brand_info = {
        "brandName": "InsoleAce",
        "legalOwner": "Ananta Badil",
        "logoUrl": by_id["brand-logo-header"],
        "logoFullUrl": by_id["brand-logo-full"],
        "logoAlt": "Insoleace is a shoe supporting sole for feet for better comfort",
        "footerBlurb": (
            "At Insoleace , we create comfortable, handmade, supportive foot insoles "
            "designed to ease pain and improve everyday movement. Walk with confidence "
            "and comfort, step after step."
        ),
        "copyright": "Copyright © 2026 | All Rights Reserved by Insoleace",
        "address": "Parivartan Salon, 18, Tilak Rd, C/o, Begambagh, Meerut, Uttar Pradesh. 250002",
        "mapsEmbedUrl": (
            "https://maps.google.com/maps?q=Parivartan%20Salon%2C%2018%2C%20Tilak%20Rd"
            "%2C%20C%2Fo%2C%20Begambagh%2C%20Meerut%2C%20Uttar%20Pradesh&t=m&z=13"
            "&output=embed&iwloc=near"
        ),
        "email": "info@insoleace.com",
        "phoneDisplay": "+91 89239 93526",
        "whatsappHref": "https://wa.me/918923993526",
        "whatsappNumber": "+918923993526",
        "socials": {
            "facebook": "https://www.facebook.com/share/1BsZvkD8ba/?mibextid=wwXIfr",
            "instagram": "https://www.instagram.com/insoleace_?igsh=ZXBkdW04Y2VwZmdy",
            "youtube": "https://www.youtube.com/@Insoleace",
        },
    }

    nav_items = [
        {"label": "Home", "href": "/"},
        {"label": "Products", "href": "/products/"},
        {
            "label": "Medical Feet Pain",
            "href": "#",
            "children": [
                {"label": "Adult Acquired Flat foot", "href": "/adult-acquired-flat-foot/"},
                {"label": "Arthritis Foot Pain", "href": "/arthritis-foot-pain/"},
                {"label": "Diabetic Foot Pain (Sensitive Feet)", "href": "/diabetic-foot-pain-sensitive-feet/"},
                {"label": "Flat Feet (Fallen Arches)", "href": "/flat-feet-fallen-arches/"},
                {"label": "Heel Pain (Plantar Fasciitis)", "href": "/heel-pain-plantar-fasciitis/"},
                {"label": "Long Standing Hours", "href": "/long-standing-hours/"},
                {"label": "Mortons Neuroma", "href": "/mortons-neuroma/"},
            ],
        },
        {"label": "About Us", "href": "/about-us/"},
        {"label": "Contact Us", "href": "/contact-us/"},
        {"label": "Blogs", "href": "/blogs/"},
    ]

    footer_links = [
        {"label": "My Account", "href": "/my-account/", "group": "quick"},
        {"label": "Home", "href": "/", "group": "quick"},
        {"label": "About Us", "href": "/about-us/", "group": "quick"},
        {"label": "Contact Us", "href": "/contact-us/", "group": "quick"},
        {"label": "Products", "href": "/products/", "group": "quick"},
        {"label": "Cart Page", "href": "/cart/", "group": "quick"},
        {"label": "Diabetic Foot Pain", "href": "/diabetic-foot-pain-sensitive-feet/", "group": "conditions"},
        {"label": "Arthritis Foot Pain", "href": "/arthritis-foot-pain/", "group": "conditions"},
        {"label": "Flat Feet (Fallen Arches)", "href": "/flat-feet-fallen-arches/", "group": "conditions"},
        {"label": "Heel Pain", "href": "/heel-pain-plantar-fasciitis/", "group": "conditions"},
        {"label": "Adult Acquired Flat Foot", "href": "/adult-acquired-flat-foot/", "group": "conditions"},
        {"label": "Long Standing Hours", "href": "/long-standing-hours/", "group": "conditions"},
        {"label": "Mortons Neuroma", "href": "/mortons-neuroma/", "group": "conditions"},
        {"label": "Privacy Policy", "href": "/privacy-policy/", "group": "legal"},
        {"label": "Terms and Conditions", "href": "/terms-and-conditions/", "group": "legal"},
    ]

    about_lines = extract_body_lines("about-us.txt")
    # Fix documented typos on about-us
    about_lines = [
        ln.replace("Structual Support", "Structural Support")
        .replace("hells stabilisation", "heel stabilisation")
        .replace("Ops! Something went wrong", "Oops! Something went wrong")
        for ln in about_lines
    ]

    about_content = {
        "heroTitle": about_lines[0],
        "heroSubtitle": about_lines[1],
        "heroCta": about_lines[2],
        "badges": [
            {"label": about_lines[3], "iconUrl": by_id["about-badge-therapeutic"]},
            {"label": about_lines[4], "iconUrl": by_id["about-badge-tested"]},
            {"label": about_lines[5], "iconUrl": by_id["about-badge-structural"]},
        ],
        "understandingPain": {
            "heading": about_lines[6],
            "paragraphs": [about_lines[7], about_lines[8]],
            "imageUrl": by_id["about-workshop-2147"],
        },
        "mission": {
            "heading": about_lines[9],
            "paragraphs": [about_lines[10]],
            "imageUrl": by_id["about-workshop-2146"],
        },
        "counters": [
            {"label": "Medical Grade", "value": 100, "suffix": "%"},
            {"label": "All-Day Support", "value": 24, "suffix": "/7"},
        ],
        "valueCards": [
            {
                "title": about_lines[17],
                "description": about_lines[18],
                "iconUrl": by_id["about-icon-pressure"],
            },
            {
                "title": about_lines[19],
                "description": about_lines[20],
                "iconUrl": by_id["about-icon-support"],
            },
            {
                "title": about_lines[21],
                "description": about_lines[22],
                "iconUrl": by_id["about-icon-alignment"],
            },
        ],
        "commitment": {
            "heading": about_lines[23],
            "paragraphs": [about_lines[24], about_lines[25], about_lines[26]],
            "ctaLabel": about_lines[27],
            "ctaHref": "/products/",
            "imageUrl": by_id["about-commitment-2-image"],
        },
        "threeLayerTech": {
            "heading": about_lines[28],
            "intro": about_lines[29],
            "layers": [
                {"title": about_lines[30], "subtitle": about_lines[31], "description": about_lines[32]},
                {"title": about_lines[33], "subtitle": about_lines[34], "description": about_lines[35]},
                {"title": about_lines[36], "subtitle": about_lines[37], "description": about_lines[38]},
            ],
        },
        "insoleAcrostic": {
            "heading": about_lines[39],
            "intro": about_lines[40],
            "items": [
                {"letter": "I", "title": about_lines[41], "description": about_lines[42]},
                {"letter": "N", "title": about_lines[44], "description": about_lines[45]},
                {"letter": "S", "title": about_lines[47], "description": about_lines[48]},
                {"letter": "O", "title": about_lines[50], "description": about_lines[51]},
                {"letter": "L", "title": about_lines[53], "description": about_lines[54]},
                {"letter": "E", "title": about_lines[56], "description": about_lines[57]},
            ],
        },
        "newsletter": {
            "heading": about_lines[59],
            "subtext": about_lines[60],
            "buttonLabel": about_lines[61],
            "successMessage": about_lines[62],
            "errorMessage": about_lines[63],
        },
    }

    contact_lines = extract_body_lines("contact-us.txt")
    contact_content = {
        "heading": contact_lines[0],
        "lead": contact_lines[1],
        "slaText": contact_lines[2],
        "addressLabel": "Workshop & Store Address",
        "address": contact_lines[3],
        "emailLabel": "Email Us",
        "email": contact_lines[4],
        "phoneLabel": "Call or WhatsApp",
        "phone": contact_lines[5],
        "mapsEmbedUrl": brand_info["mapsEmbedUrl"],
        "formTitle": "Send Us a Message",
        "submitLabel": "Submit",
        "successMessage": "Thank you for contacting InsoleAce! Our team will get back to you within 24 hours.",
    }

    def parse_legal_doc(slug: str, dump_name: str, html_key: str) -> dict[str, Any]:
        lines = extract_body_lines(dump_name)
        meta = extracted_pages[html_key]
        title = lines[0]
        intro = lines[2] if lines[1] == title else lines[1]
        start_idx = 3 if lines[1] == title else 2
        sections: list[dict[str, Any]] = []
        cur_sec: dict[str, Any] | None = None
        for ln in lines[start_idx:]:
            m = re.match(r"^(\d+)\.\s+(.+)$", ln)
            if m:
                if cur_sec:
                    sections.append(cur_sec)
                cur_sec = {"number": m.group(1), "heading": m.group(2), "paragraphs": []}
            elif cur_sec is not None:
                cur_sec["paragraphs"].append(ln)
        if cur_sec:
            sections.append(cur_sec)

        norm_title = clean_text(meta["title"]).rstrip(" -").strip()
        if "InsoleAce" not in norm_title and "Insoleace" not in norm_title:
            norm_title = f"{norm_title} | InsoleAce"
        return {
            "slug": slug,
            "title": title,
            "seoTitle": norm_title,
            "metaDescription": clean_text(meta["description"]) or intro,
            "intro": intro,
            "sections": sections,
        }

    privacy_policy = parse_legal_doc("privacy-policy", "privacy-policy.txt", "privacy-policy.html")
    terms_conditions = parse_legal_doc(
        "terms-and-conditions", "terms-and-conditions.txt", "terms-and-conditions.html"
    )

    def norm_page_title(raw_title: str) -> str:
        t = clean_text(raw_title)
        if t.endswith(" -"):
            t = t[:-2].strip() + " | InsoleAce"
        return t

    page_metadata: dict[str, dict[str, str]] = {
        "/": home_meta,
        "/products/": {
            "path": "/products/",
            "title": norm_page_title(extracted_pages["products.html"]["title"]),
            "description": clean_text(extracted_pages["products.html"]["description"]),
        },
        "/product-category/foot-orthotic/": {
            "path": "/product-category/foot-orthotic/",
            "title": norm_page_title(extracted_pages["product-category_foot-orthotic.html"]["title"]),
            "description": clean_text(extracted_pages["products.html"]["description"]),
        },
        "/about-us/": {
            "path": "/about-us/",
            "title": norm_page_title(extracted_pages["about-us.html"]["title"]),
            "description": clean_text(extracted_pages["about-us.html"]["description"]),
        },
        "/contact-us/": {
            "path": "/contact-us/",
            "title": norm_page_title(extracted_pages["contact-us.html"]["title"]),
            "description": clean_text(extracted_pages["contact-us.html"]["description"]),
        },
        "/blogs/": {
            "path": "/blogs/",
            "title": norm_page_title(extracted_pages["blogs.html"]["title"]),
            "description": clean_text(extracted_pages["blogs.html"]["ogDescription"]),
        },
        "/cart/": {
            "path": "/cart/",
            "title": norm_page_title(extracted_pages["cart.html"]["title"]),
            "description": "Review your InsoleAce EVA or MCR orthotic insoles cart and proceed to checkout.",
        },
        "/1907-2/": {
            "path": "/1907-2/",
            "title": "Checkout | InsoleAce",
            "description": "Complete your order for handcrafted InsoleAce orthotic insoles with Razorpay checkout.",
        },
        "/my-account/": {
            "path": "/my-account/",
            "title": norm_page_title(extracted_pages["my-account.html"]["title"]),
            "description": "Manage your InsoleAce account, orders, and shipping addresses.",
        },
        "/privacy-policy/": {
            "path": "/privacy-policy/",
            "title": privacy_policy["seoTitle"],
            "description": privacy_policy["metaDescription"],
        },
        "/terms-and-conditions/": {
            "path": "/terms-and-conditions/",
            "title": terms_conditions["seoTitle"],
            "description": terms_conditions["metaDescription"],
        },
    }

    secondary_body = (
        f"export const BRAND_INFO: BrandInfo = {to_ts_json(brand_info)};\n\n"
        f"export const NAV_ITEMS: NavItem[] = {to_ts_json(nav_items)};\n\n"
        f"export const FOOTER_LINKS: FooterLink[] = {to_ts_json(footer_links)};\n\n"
        f"export const ABOUT_CONTENT: AboutContent = {to_ts_json(about_content)};\n\n"
        f"export const CONTACT_CONTENT: ContactContent = {to_ts_json(contact_content)};\n\n"
        f"export const PRIVACY_POLICY: LegalDocument = {to_ts_json(privacy_policy)};\n\n"
        f"export const TERMS_CONDITIONS: LegalDocument = {to_ts_json(terms_conditions)};\n\n"
        f"export const PAGE_METADATA: Record<string, PageMetadata> = {to_ts_json(page_metadata)};"
    )
    (DATA_DIR / "secondaryContent.ts").write_text(
        ts_module(
            "",
            (
                "import type {\n"
                "  AboutContent,\n"
                "  BrandInfo,\n"
                "  ContactContent,\n"
                "  FooterLink,\n"
                "  LegalDocument,\n"
                "  NavItem,\n"
                "  PageMetadata,\n"
                "} from '../types/insoleace';\n"
            ),
            secondary_body,
        ),
        encoding="utf-8",
    )

    # 6. blogPosts.ts
    raw_cats = json.loads(
        (SNAPSHOT_ROOT / "wp-json_wp_v2_categories_per_page_100").read_text(encoding="utf-8")
    )
    active_cats = [
        {
            "id": int(c["id"]),
            "name": clean_text(c["name"]),
            "slug": c["slug"],
            "count": int(c["count"]),
        }
        for c in raw_cats
        if int(c["count"]) > 0
    ]
    cat_name_by_id = {c["id"]: c["name"] for c in active_cats}

    raw_posts = json.loads(
        (SNAPSHOT_ROOT / "wp-json_wp_v2_posts_per_page_100").read_text(encoding="utf-8")
    )
    media_items = json.loads(
        (SNAPSHOT_ROOT / "wp-json_wp_v2_media_per_page_100").read_text(encoding="utf-8")
    ) + json.loads(
        (SNAPSHOT_ROOT / "wp-json_wp_v2_media_per_page_100_page_2").read_text(encoding="utf-8")
    )
    media_by_id = {int(m["id"]): m for m in media_items}

    blog_posts = []
    for p in raw_posts:
        pid = int(p["id"])
        title = clean_text(p["title"]["rendered"])
        excerpt = strip_tags(p["excerpt"]["rendered"])
        content_sanitized = sanitize_blog_html(p["content"]["rendered"])
        word_count = len(strip_tags(content_sanitized).split())
        read_mins = max(1, math.ceil(word_count / 200))
        cat_ids = [int(cid) for cid in p["categories"] if int(cid) in cat_name_by_id]
        cat_names = [cat_name_by_id[cid] for cid in cat_ids]
        fmid = int(p.get("featured_media") or 0)
        media_obj = media_by_id.get(fmid)
        alt_text = clean_text(media_obj.get("alt_text", "")) if media_obj else ""
        if not alt_text:
            alt_text = title
        parsed_dt = dt.datetime.fromisoformat(p["date"])
        formatted_dt = parsed_dt.strftime("%B %d, %Y")
        local_img = by_id[f"blog-post-{pid}"]

        blog_posts.append(
            {
                "id": pid,
                "slug": p["slug"],
                "path": f"/blogs/{p['slug']}/",
                "date": p["date"],
                "formattedDate": formatted_dt,
                "title": title,
                "excerpt": excerpt,
                "categories": cat_names,
                "categoryIds": cat_ids,
                "featuredImageUrl": local_img,
                "featuredImageAlt": alt_text,
                "readingTimeMinutes": read_mins,
                "contentHtml": content_sanitized,
            }
        )

    blog_body = (
        f"export const BLOG_CATEGORIES: BlogCategory[] = {to_ts_json(active_cats)};\n\n"
        f"export const BLOG_POSTS: BlogPost[] = {to_ts_json(blog_posts)};"
    )
    (DATA_DIR / "blogPosts.ts").write_text(
        ts_module("", "import type { BlogCategory, BlogPost } from '../types/insoleace';\n", blog_body),
        encoding="utf-8",
    )

    # 7. index.ts barrel
    index_ts = """export * from './products';
export * from './conditions';
export * from './homeContent';
export * from './secondaryContent';
export * from './blogPosts';
export * from './mediaManifest';
"""
    (DATA_DIR / "index.ts").write_text(index_ts, encoding="utf-8")

    print(
        f"Extracted src/data/: 2 products, {len(conditions_dict)} conditions, "
        f"{len(comparison_rows)} comparison rows, {len(home_faqs)} home FAQs, "
        f"{len(active_cats)} blog categories, {len(blog_posts)} blog posts.",
        flush=True,
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
