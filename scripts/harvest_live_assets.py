#!/usr/bin/env python3
"""
Sequential live asset harvester for InsoleAce (https://insoleace.com).

Downloads all 89 deduplicated live image assets (brand logo/favicons, size guide,
EVA & MCR product galleries, home/condition imagery, About Us workshop photos,
and all 48 blog featured images) into public/assets/live/, verifies every image
with Pillow, generates favicon-32x32.png, and writes public/assets/live/asset-manifest.json.
"""

from __future__ import annotations

import hashlib
import html
import json
import os
import pathlib
import shutil
import sys
import time
from typing import Any
from urllib.parse import urlparse

import requests
from PIL import Image

REPO_ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT_ROOT = REPO_ROOT / "public" / "assets" / "live"
SNAPSHOT_ROOT = pathlib.Path(
    r"C:\Users\japne\.gemini\antigravity\scratch\teamwork\36749a89-5b84-4177-a20f-c48c773e21d5\.agents\teamwork\teamwork_spec_miner_survey\snapshot"
)

EXCLUDED_SUBSTRINGS = (
    "elementor/assets/images/placeholder.png",
    "facebook.com/tr",
    "submit-spin.svg",
)

STATIC_MANIFEST: list[dict[str, str]] = [
    # Group A — Brand Logo & Favicons (3)
    {
        "id": "brand-logo-header",
        "group": "brand",
        "local_rel": "brand/logo-header.png",
        "origin_url": "https://insoleace.com/wp-content/uploads/2025/11/cropped-Insoleace-Logo-scaled-1-51x58.png",
    },
    {
        "id": "brand-logo-full",
        "group": "brand",
        "local_rel": "brand/logo-full.png",
        "origin_url": "https://insoleace.com/wp-content/uploads/2025/11/cropped-Insoleace-Logo-scaled-1.png",
    },
    {
        "id": "brand-favicon",
        "group": "brand",
        "local_rel": "brand/favicon.png",
        "origin_url": "https://insoleace.com/wp-content/uploads/2025/11/cropped-cropped-Insoleace-Logo-scaled-1.png",
    },
    # Group B — Shared Size Guide (1)
    {
        "id": "shared-size-guide",
        "group": "shared",
        "local_rel": "shared/size-guide.jpg",
        "origin_url": "https://insoleace.com/wp-content/uploads/2025/11/PHOTO-2026-01-12-14-50-40.jpg",
    },
    # Group C — EVA Product Gallery + Home Card (5)
    {
        "id": "eva-01-main",
        "group": "eva",
        "local_rel": "products/eva/eva-01-main.webp",
        "origin_url": "https://insoleace.com/wp-content/uploads/2025/11/eva-corrective-orthotic-insoles-india.webp",
    },
    {
        "id": "eva-02-angle",
        "group": "eva",
        "local_rel": "products/eva/eva-02-angle.png",
        "origin_url": "https://insoleace.com/wp-content/uploads/2025/11/image-4.png",
    },
    {
        "id": "eva-03-detail",
        "group": "eva",
        "local_rel": "products/eva/eva-03-detail.jpeg",
        "origin_url": "https://insoleace.com/wp-content/uploads/2026/03/PHOTO-2026-03-24-12-41-36.jpeg",
    },
    {
        "id": "eva-04-sole",
        "group": "eva",
        "local_rel": "products/eva/eva-04-sole.png",
        "origin_url": "https://insoleace.com/wp-content/uploads/2025/11/image-1.png",
    },
    {
        "id": "eva-home-card",
        "group": "eva",
        "local_rel": "products/eva/eva-home-card.jpeg",
        "origin_url": "https://insoleace.com/wp-content/uploads/2026/03/PHOTO-2026-03-24-12-42-03.jpeg",
    },
    # Group D — MCR Product Gallery (7)
    {
        "id": "mcr-01-main",
        "group": "mcr",
        "local_rel": "products/mcr/mcr-01-main.png",
        "origin_url": "https://insoleace.com/wp-content/uploads/2025/11/02-e1773913701961.png",
    },
    {
        "id": "mcr-02-white-details",
        "group": "mcr",
        "local_rel": "products/mcr/mcr-02-white-details.png",
        "origin_url": "https://insoleace.com/wp-content/uploads/2025/11/white-details-.png",
    },
    {
        "id": "mcr-03-view",
        "group": "mcr",
        "local_rel": "products/mcr/mcr-03-view.png",
        "origin_url": "https://insoleace.com/wp-content/uploads/2025/11/01.png",
    },
    {
        "id": "mcr-04-profile",
        "group": "mcr",
        "local_rel": "products/mcr/mcr-04-profile.png",
        "origin_url": "https://insoleace.com/wp-content/uploads/2025/11/01-1.png",
    },
    {
        "id": "mcr-05-detail",
        "group": "mcr",
        "local_rel": "products/mcr/mcr-05-detail.png",
        "origin_url": "https://insoleace.com/wp-content/uploads/2025/11/image-3.png",
    },
    {
        "id": "mcr-06-cushion",
        "group": "mcr",
        "local_rel": "products/mcr/mcr-06-cushion.png",
        "origin_url": "https://insoleace.com/wp-content/uploads/2025/11/02-1.png",
    },
    {
        "id": "mcr-07-sole",
        "group": "mcr",
        "local_rel": "products/mcr/mcr-07-sole.png",
        "origin_url": "https://insoleace.com/wp-content/uploads/2025/11/03.png",
    },
    # Group E — Home & Medical Condition Illustrations/Photos (15)
    {
        "id": "home-problem-1",
        "group": "pages",
        "local_rel": "pages/home-problem-1.png",
        "origin_url": "https://insoleace.com/wp-content/uploads/2025/12/Gemini_Generated_Image_lh0sl2lh0sl2lh0s-scaled.png",
    },
    {
        "id": "home-problem-2",
        "group": "pages",
        "local_rel": "pages/home-problem-2.png",
        "origin_url": "https://insoleace.com/wp-content/uploads/2025/12/Gemini_Generated_Image_lh0sl2lh0sl2lh0s-3-scaled.png",
    },
    {
        "id": "home-problem-3",
        "group": "pages",
        "local_rel": "pages/home-problem-3.png",
        "origin_url": "https://insoleace.com/wp-content/uploads/2025/12/Gemini_Generated_Image_lh0sl2lh0sl2lh0s-2-scaled.png",
    },
    {
        "id": "home-problem-4",
        "group": "pages",
        "local_rel": "pages/home-problem-4.png",
        "origin_url": "https://insoleace.com/wp-content/uploads/2025/12/Gemini_Generated_Image_b9lfb1b9lfb1b9lf-scaled.png",
    },
    {
        "id": "cond-plantar-home",
        "group": "pages",
        "local_rel": "pages/cond-plantar-home.webp",
        "origin_url": "https://insoleace.com/wp-content/uploads/2025/12/crop_1_0-1.webp",
    },
    {
        "id": "cond-plantar-page",
        "group": "pages",
        "local_rel": "pages/cond-plantar-page.webp",
        "origin_url": "https://insoleace.com/wp-content/uploads/2025/12/crop_0_0.webp",
    },
    {
        "id": "cond-diabetic",
        "group": "pages",
        "local_rel": "pages/cond-diabetic.webp",
        "origin_url": "https://insoleace.com/wp-content/uploads/2025/12/crop_0_1.webp",
    },
    {
        "id": "cond-arthritis",
        "group": "pages",
        "local_rel": "pages/cond-arthritis.webp",
        "origin_url": "https://insoleace.com/wp-content/uploads/2025/12/crop_0_2.webp",
    },
    {
        "id": "cond-long-standing-hero",
        "group": "pages",
        "local_rel": "pages/cond-long-standing-hero.jpeg",
        "origin_url": "https://insoleace.com/wp-content/uploads/2025/12/Gemini_Generated_Image_t77pzxt77pzxt77p.jpeg",
    },
    {
        "id": "cond-long-standing-1",
        "group": "pages",
        "local_rel": "pages/cond-long-standing-1.jpg",
        "origin_url": "https://insoleace.com/wp-content/uploads/2026/01/IMG_2826.jpg",
    },
    {
        "id": "cond-long-standing-2",
        "group": "pages",
        "local_rel": "pages/cond-long-standing-2.jpg",
        "origin_url": "https://insoleace.com/wp-content/uploads/2026/01/IMG_2827.jpg",
    },
    {
        "id": "cond-mortons-home",
        "group": "pages",
        "local_rel": "pages/cond-mortons-home.webp",
        "origin_url": "https://insoleace.com/wp-content/uploads/2025/12/crop_1_1.webp",
    },
    {
        "id": "cond-mortons-page",
        "group": "pages",
        "local_rel": "pages/cond-mortons-page.webp",
        "origin_url": "https://insoleace.com/wp-content/uploads/2025/12/crop_1_1-1.webp",
    },
    {
        "id": "cond-adult-flatfoot",
        "group": "pages",
        "local_rel": "pages/cond-adult-flatfoot.jpeg",
        "origin_url": "https://insoleace.com/wp-content/uploads/2025/12/Gemini_Generated_Image_xpkt4mxpkt4mxpkt.jpeg",
    },
    {
        "id": "cond-flat-feet",
        "group": "pages",
        "local_rel": "pages/cond-flat-feet.jpg",
        "origin_url": "https://insoleace.com/wp-content/uploads/2025/12/Gemini_Generated_Image_2n6z8i2n6z8i2n6z-scaled.jpg",
    },
    # Group F — About Us Page (10)
    {
        "id": "about-badge-therapeutic",
        "group": "about",
        "local_rel": "about/badge-therapeutic.png",
        "origin_url": "https://insoleace.com/wp-content/uploads/2025/12/Untitled-design-8.png",
    },
    {
        "id": "about-badge-tested",
        "group": "about",
        "local_rel": "about/badge-tested.png",
        "origin_url": "https://insoleace.com/wp-content/uploads/2025/12/Untitled-design-1.png",
    },
    {
        "id": "about-badge-structural",
        "group": "about",
        "local_rel": "about/badge-structural.png",
        "origin_url": "https://insoleace.com/wp-content/uploads/2025/12/Untitled-design-9.png",
    },
    {
        "id": "about-workshop-2147",
        "group": "about",
        "local_rel": "about/workshop-2147.jpg",
        "origin_url": "https://insoleace.com/wp-content/uploads/2025/12/IMG_2147.jpg",
    },
    {
        "id": "about-workshop-2146",
        "group": "about",
        "local_rel": "about/workshop-2146.jpg",
        "origin_url": "https://insoleace.com/wp-content/uploads/2025/12/IMG_2146.jpg",
    },
    {
        "id": "about-workshop-2148",
        "group": "about",
        "local_rel": "about/workshop-2148.jpg",
        "origin_url": "https://insoleace.com/wp-content/uploads/2025/12/IMG_2148.jpg",
    },
    {
        "id": "about-icon-pressure",
        "group": "about",
        "local_rel": "about/icon-pressure.png",
        "origin_url": "https://insoleace.com/wp-content/uploads/2025/12/Untitled-design-1-1.png",
    },
    {
        "id": "about-icon-support",
        "group": "about",
        "local_rel": "about/icon-support.png",
        "origin_url": "https://insoleace.com/wp-content/uploads/2025/12/Untitled-design-27.png",
    },
    {
        "id": "about-icon-alignment",
        "group": "about",
        "local_rel": "about/icon-alignment.webp",
        "origin_url": "https://insoleace.com/wp-content/uploads/2025/12/Untitled-design-28.webp",
    },
    {
        "id": "about-commitment-2-image",
        "group": "about",
        "local_rel": "about/commitment-2-image.jpg",
        "origin_url": "https://insoleace.com/wp-content/uploads/2025/12/2-Image.jpg",
    },
]


def load_blog_manifest() -> list[dict[str, str]]:
    posts_path = SNAPSHOT_ROOT / "wp-json_wp_v2_posts_per_page_100"
    media_1_path = SNAPSHOT_ROOT / "wp-json_wp_v2_media_per_page_100"
    media_2_path = SNAPSHOT_ROOT / "wp-json_wp_v2_media_per_page_100_page_2"

    posts = json.loads(posts_path.read_text(encoding="utf-8"))
    media_items = json.loads(media_1_path.read_text(encoding="utf-8")) + json.loads(
        media_2_path.read_text(encoding="utf-8")
    )
    media_by_id = {int(m["id"]): m for m in media_items}

    items: list[dict[str, str]] = []
    for post in posts:
        pid = int(post["id"])
        fmid = int(post.get("featured_media") or 0)
        media = media_by_id.get(fmid)
        origin_url = ""
        if media and media.get("source_url"):
            origin_url = html.unescape(str(media["source_url"]))
        elif post.get("jetpack_featured_media_url"):
            raw = html.unescape(str(post["jetpack_featured_media_url"]))
            origin_url = raw.replace("https://i0.wp.com/", "https://").split("?")[0]
        if not origin_url:
            raise RuntimeError(f"Missing featured image URL for blog post {pid}")

        parsed_path = urlparse(origin_url).path
        ext = pathlib.Path(parsed_path).suffix.lower() or ".png"
        fallback_url = html.unescape(str(post.get("jetpack_featured_media_url") or ""))
        items.append(
            {
                "id": f"blog-post-{pid}",
                "group": "blog",
                "post_id": str(pid),
                "local_rel": f"blog/post-{pid}{ext}",
                "origin_url": origin_url,
                "fallback_url": fallback_url,
            }
        )
    return items


def to_photon_fallback(origin_url: str, explicit_fallback: str = "") -> str:
    if explicit_fallback:
        return explicit_fallback
    if origin_url.startswith("https://insoleace.com/"):
        return origin_url.replace("https://insoleace.com/", "https://i0.wp.com/insoleace.com/") + "?ssl=1"
    return origin_url


def verify_image_file(path: pathlib.Path) -> tuple[int, int, str]:
    if not path.exists() or path.stat().st_size == 0:
        raise ValueError(f"Empty or missing file: {path}")
    with Image.open(path) as img:
        img.verify()
    with Image.open(path) as img:
        w, h = img.size
        fmt = str(img.format or "").upper()
    if w <= 0 or h <= 0 or fmt not in {"PNG", "JPEG", "WEBP", "GIF"}:
        raise ValueError(f"Invalid image {path}: {w}x{h} format={fmt}")
    return w, h, fmt


def download_with_retry(
    session: requests.Session, url: str, max_retries: int = 5
) -> bytes:
    backoff = 2.0
    last_exc: Exception | None = None
    for attempt in range(max_retries):
        try:
            resp = session.get(url, timeout=30)
            if resp.status_code == 200:
                ctype = resp.headers.get("Content-Type", "").lower()
                if "text/html" in ctype or resp.content[:15].lstrip().startswith(b"<"):
                    raise ValueError(f"HTML response instead of image for {url}")
                return resp.content
            if resp.status_code in (429, 500, 502, 503, 504):
                retry_after = resp.headers.get("Retry-After")
                wait_s = float(retry_after) if retry_after and retry_after.isdigit() else backoff
                print(
                    f"  [retry {attempt + 1}/{max_retries}] HTTP {resp.status_code} for {url}; sleeping {wait_s:.1f}s",
                    flush=True,
                )
                time.sleep(wait_s)
                backoff = min(backoff * 2.0, 32.0)
                continue
            resp.raise_for_status()
        except Exception as exc:  # noqa: BLE001
            last_exc = exc
            print(
                f"  [retry {attempt + 1}/{max_retries}] error for {url}: {exc}; sleeping {backoff:.1f}s",
                flush=True,
            )
            time.sleep(backoff)
            backoff = min(backoff * 2.0, 32.0)
    raise RuntimeError(f"Failed to download {url}: {last_exc}")


def main() -> int:
    blog_items = load_blog_manifest()
    all_items = STATIC_MANIFEST + blog_items
    if len(all_items) != 89:
        raise RuntimeError(f"Expected 89 manifest items, got {len(all_items)}")

    for item in all_items:
        url = item["origin_url"]
        if any(bad in url for bad in EXCLUDED_SUBSTRINGS):
            raise RuntimeError(f"Excluded asset found in manifest: {url}")

    OUT_ROOT.mkdir(parents=True, exist_ok=True)
    session = requests.Session()
    session.headers.update(
        {
            "User-Agent": (
                "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
                "AppleWebKit/537.36 (KHTML, like Gecko) "
                "Chrome/134.0.0.0 Safari/537.36"
            ),
            "Accept": "image/avif,image/webp,image/png,image/jpeg,*/*;q=0.8",
            "Referer": "https://insoleace.com/",
        }
    )

    manifest_records: list[dict[str, Any]] = []
    by_id: dict[str, str] = {}
    by_origin_url: dict[str, str] = {}

    for idx, item in enumerate(all_items, start=1):
        dest = OUT_ROOT / item["local_rel"]
        dest.parent.mkdir(parents=True, exist_ok=True)
        web_path = f"/assets/live/{item['local_rel']}"
        origin_url = item["origin_url"]
        fetched_from = "cached-local"

        already_valid = False
        if dest.exists():
            try:
                w, h, fmt = verify_image_file(dest)
                already_valid = True
            except Exception:
                already_valid = False

        if not already_valid:
            try:
                data = download_with_retry(session, origin_url)
                dest.write_bytes(data)
                w, h, fmt = verify_image_file(dest)
                fetched_from = origin_url
            except Exception as origin_err:
                fallback_url = to_photon_fallback(origin_url, item.get("fallback_url", ""))
                print(
                    f"  Origin failed ({origin_err}), trying fallback: {fallback_url}",
                    flush=True,
                )
                try:
                    data = download_with_retry(session, fallback_url)
                    dest.write_bytes(data)
                    w, h, fmt = verify_image_file(dest)
                    fetched_from = fallback_url
                except Exception as fb_err:
                    if item["id"] == "shared-size-guide" and (SNAPSHOT_ROOT / "size-guide.jpg").exists():
                        shutil.copy2(SNAPSHOT_ROOT / "size-guide.jpg", dest)
                        w, h, fmt = verify_image_file(dest)
                        fetched_from = "snapshot/size-guide.jpg"
                    else:
                        raise RuntimeError(
                            f"Both origin and fallback failed for {item['id']}: {fb_err}"
                        ) from fb_err
            time.sleep(0.35)
        else:
            w, h, fmt = verify_image_file(dest)

        raw_bytes = dest.read_bytes()
        sha256 = hashlib.sha256(raw_bytes).hexdigest()
        rec: dict[str, Any] = {
            "id": item["id"],
            "group": item["group"],
            "web_path": web_path,
            "local_rel": item["local_rel"],
            "origin_url": origin_url,
            "fetched_from": fetched_from,
            "width": w,
            "height": h,
            "format": fmt,
            "bytes": len(raw_bytes),
            "sha256": sha256,
        }
        if "post_id" in item:
            rec["post_id"] = int(item["post_id"])
        manifest_records.append(rec)
        by_id[item["id"]] = web_path
        by_origin_url[origin_url] = web_path
        print(
            f"[{idx:02d}/{len(all_items)}] OK {item['local_rel']} ({w}x{h} {fmt}, {len(raw_bytes)} B)",
            flush=True,
        )

    # Generate 32x32 favicon from brand/favicon.png
    favicon_src = OUT_ROOT / "brand" / "favicon.png"
    favicon_32 = OUT_ROOT / "brand" / "favicon-32x32.png"
    with Image.open(favicon_src) as img:
        resized = img.convert("RGBA").resize((32, 32), Image.Resampling.LANCZOS)
        resized.save(favicon_32, format="PNG")
    fw, fh, ffmt = verify_image_file(favicon_32)
    print(f"[bonus] OK brand/favicon-32x32.png ({fw}x{fh} {ffmt})", flush=True)

    manifest_out = {
        "total_assets": len(manifest_records),
        "favicon_32_web_path": "/assets/live/brand/favicon-32x32.png",
        "by_id": by_id,
        "by_origin_url": by_origin_url,
        "assets": manifest_records,
    }
    manifest_path = OUT_ROOT / "asset-manifest.json"
    manifest_path.write_text(json.dumps(manifest_out, indent=2), encoding="utf-8")
    print(f"Wrote {manifest_path} ({len(manifest_records)} assets).", flush=True)
    return 0


if __name__ == "__main__":
    sys.exit(main())
