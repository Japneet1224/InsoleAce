#!/usr/bin/env python3
"""
Bespoke studio-composited videography & scroll-scrubbed frame sequence pipeline
for InsoleAce (1280x720@30fps dual-format MP4/WebM reels + WebP scroll sequences).

Outputs:
  public/media/reels/{hero-reel,eva-flex,mcr-cushion,workshop-craft}.{mp4,webm}
  public/media/reels/{hero-reel,eva-flex,mcr-cushion,workshop-craft}-poster.webp
  public/media/frames/arch-explode/frame_0001.webp .. frame_0060.webp
  public/media/frames/pressure-stride/frame_0001.webp .. frame_0060.webp
"""

from __future__ import annotations

import math
import pathlib
import sys
from typing import Callable

import av
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

REPO_ROOT = pathlib.Path(__file__).resolve().parent.parent
HERO_DIR = REPO_ROOT / "public" / "assets" / "hero"
LIVE_ABOUT_DIR = REPO_ROOT / "public" / "assets" / "live" / "about"
REELS_DIR = REPO_ROOT / "public" / "media" / "reels"
FRAMES_DIR = REPO_ROOT / "public" / "media" / "frames"

W, H = 1280, 720
FPS = 30
REEL_FRAMES = 150
SEQ_FRAMES = 60
POSTER_FRAME_IDX = 45

COPPER = (255, 106, 49)
LIME = (216, 255, 114)
SAND = (226, 183, 132)
CREAM = (246, 243, 236)
TEAL = (78, 224, 184)
OBSIDIAN = (11, 12, 14)

FONT_PATHS = {
    "bold": r"C:\Windows\Fonts\segoeuib.ttf",
    "regular": r"C:\Windows\Fonts\segoeui.ttf",
    "mono": r"C:\Windows\Fonts\consolab.ttf",
    "serif": r"C:\Windows\Fonts\georgiab.ttf",
}

_FONT_CACHE: dict[tuple[str, int], ImageFont.FreeTypeFont] = {}


def load_font(style: str, size: int) -> ImageFont.FreeTypeFont:
    key = (style, size)
    if key not in _FONT_CACHE:
        path = FONT_PATHS.get(style, FONT_PATHS["regular"])
        _FONT_CACHE[key] = ImageFont.truetype(path, size=size)
    return _FONT_CACHE[key]


def smoothstep(x: float) -> float:
    c = max(0.0, min(1.0, x))
    return c * c * (3.0 - 2.0 * c)


def crop_rgba_tight(path: pathlib.Path) -> Image.Image:
    img = Image.open(path).convert("RGBA")
    bbox = img.getbbox()
    if bbox:
        img = img.crop(bbox)
    return img


def resize_fit(img: Image.Image, max_w: int, max_h: int) -> Image.Image:
    scale = min(max_w / img.width, max_h / img.height)
    nw = max(1, int(round(img.width * scale)))
    nh = max(1, int(round(img.height * scale)))
    return img.resize((nw, nh), Image.Resampling.LANCZOS)


def make_studio_backdrop(
    glow_xy: tuple[float, float],
    accent_rgb: tuple[int, int, int],
    intensity: float = 0.28,
    base_rgb: tuple[int, int, int] = (11, 12, 14),
    mid_rgb: tuple[int, int, int] = (24, 26, 31),
    grid_alpha: float = 0.035,
) -> np.ndarray:
    """Create a 1280x720x3 float32 studio backdrop with vignette, glow, and telemetry grid."""
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    cx, cy = W * 0.5, H * 0.5
    dist_center = np.sqrt(((xx - cx) / (W * 0.65)) ** 2 + ((yy - cy) / (H * 0.65)) ** 2)
    falloff = np.clip(1.0 - dist_center, 0.0, 1.0) ** 1.4

    bg = np.zeros((H, W, 3), dtype=np.float32)
    for c in range(3):
        bg[:, :, c] = base_rgb[c] + (mid_rgb[c] - base_rgb[c]) * falloff

    gx, gy = glow_xy
    gdist = ((xx - gx) / (W * 0.45)) ** 2 + ((yy - gy) / (H * 0.55)) ** 2
    glow = np.exp(-gdist * 1.8) * intensity
    for c in range(3):
        bg[:, :, c] += glow * accent_rgb[c]

    if grid_alpha > 0:
        grid = ((np.arange(W) % 64 == 0)[None, :] | (np.arange(H) % 64 == 0)[:, None]).astype(
            np.float32
        )
        bg += grid[:, :, None] * (255.0 * grid_alpha)

    return np.clip(bg, 0.0, 255.0)


def apply_rim_sweep(
    rgba: Image.Image,
    sweep_pos: float,
    accent_rgb: tuple[int, int, int],
    angle_rad: float = 0.58,
    band_w: float = 0.16,
    strength: float = 0.28,
) -> Image.Image:
    """Apply diagonal specular rim-light sweep across an RGBA cutout."""
    arr = np.asarray(rgba, dtype=np.float32)
    alpha = arr[:, :, 3] / 255.0
    hh, ww = alpha.shape
    yy, xx = np.mgrid[0:hh, 0:ww].astype(np.float32)
    nx = xx / max(1, ww) - 0.5
    ny = yy / max(1, hh) - 0.5
    u = nx * math.cos(angle_rad) + ny * math.sin(angle_rad) + 0.5
    band = np.exp(-((u - sweep_pos) / band_w) ** 2) * strength * alpha

    out = arr.copy()
    for c in range(3):
        out[:, :, c] = np.clip(out[:, :, c] + band * accent_rgb[c], 0.0, 255.0)
    return Image.fromarray(out.astype(np.uint8), mode="RGBA")


def make_floor_shadow(
    rgba: Image.Image, squash_y: float = 0.28, blur_r: int = 22, opacity: float = 0.65
) -> Image.Image:
    alpha = rgba.getchannel("A")
    sw = max(1, int(rgba.width * 0.96))
    sh = max(1, int(rgba.height * squash_y))
    shadow_alpha = alpha.resize((sw, sh), Image.Resampling.BILINEAR)
    pad = blur_r * 2
    canvas = Image.new("RGBA", (sw + pad * 2, sh + pad * 2), (0, 0, 0, 0))
    black = Image.new("RGBA", (sw, sh), (0, 0, 0, 255))
    scaled_alpha = shadow_alpha.point(lambda p: int(p * opacity))
    black.putalpha(scaled_alpha)
    canvas.paste(black, (pad, pad))
    return canvas.filter(ImageFilter.GaussianBlur(radius=blur_r))


def draw_pill(
    draw: ImageDraw.ImageDraw,
    xy: tuple[int, int],
    text: str,
    font: ImageFont.FreeTypeFont,
    bg_rgba: tuple[int, int, int, int] = (20, 22, 27, 210),
    border_rgba: tuple[int, int, int, int] = (255, 255, 255, 42),
    text_rgba: tuple[int, int, int, int] = (246, 243, 236, 255),
    dot_rgb: tuple[int, int, int] | None = None,
    pad_x: int = 16,
    pad_y: int = 8,
) -> tuple[int, int, int, int]:
    bbox = draw.textbbox((0, 0), text, font=font)
    tw = bbox[2] - bbox[0]
    th = bbox[3] - bbox[1]
    dot_offset = 18 if dot_rgb is not None else 0
    x0, y0 = xy
    x1 = x0 + tw + pad_x * 2 + dot_offset
    y1 = y0 + th + pad_y * 2 + 2
    draw.rounded_rectangle([x0, y0, x1, y1], radius=(y1 - y0) // 2, fill=bg_rgba, outline=border_rgba, width=1)
    if dot_rgb is not None:
        dy = (y0 + y1) // 2
        draw.ellipse([x0 + pad_x - 2, dy - 4, x0 + pad_x + 6, dy + 4], fill=(*dot_rgb, 255))
    draw.text((x0 + pad_x + dot_offset, y0 + pad_y - bbox[1]), text, font=font, fill=text_rgba)
    return (x0, y0, x1, y1)


def encode_dual_reel(
    name: str,
    render_frame: Callable[[int], Image.Image],
) -> None:
    REELS_DIR.mkdir(parents=True, exist_ok=True)
    mp4_path = REELS_DIR / f"{name}.mp4"
    webm_path = REELS_DIR / f"{name}.webm"
    poster_path = REELS_DIR / f"{name}-poster.webp"

    with (
        av.open(str(mp4_path), mode="w", options={"movflags": "+faststart"}) as mp4_ct,
        av.open(str(webm_path), mode="w", format="webm") as webm_ct,
    ):
        mp4_stream = mp4_ct.add_stream("libx264", rate=FPS)
        mp4_stream.width = W
        mp4_stream.height = H
        mp4_stream.pix_fmt = "yuv420p"
        mp4_stream.options = {
            "crf": "22",
            "preset": "medium",
            "profile": "high",
            "g": "60",
            "bf": "2",
        }

        webm_stream = webm_ct.add_stream("libvpx-vp9", rate=FPS)
        webm_stream.width = W
        webm_stream.height = H
        webm_stream.pix_fmt = "yuv420p"
        webm_stream.options = {
            "crf": "31",
            "b:v": "0",
            "deadline": "good",
            "cpu-used": "4",
            "row-mt": "1",
            "g": "60",
        }

        for idx in range(REEL_FRAMES):
            img = render_frame(idx).convert("RGB")
            if idx == POSTER_FRAME_IDX:
                img.save(poster_path, format="WEBP", quality=88, method=6)
            arr = np.asarray(img, dtype=np.uint8)
            frame = av.VideoFrame.from_ndarray(arr, format="rgb24")
            for pkt in mp4_stream.encode(frame):
                mp4_ct.mux(pkt)
            for pkt in webm_stream.encode(frame):
                webm_ct.mux(pkt)

        for pkt in mp4_stream.encode():
            mp4_ct.mux(pkt)
        for pkt in webm_stream.encode():
            webm_ct.mux(pkt)

    print(
        f"Encoded reel {name}: MP4={mp4_path.stat().st_size // 1024}KB, "
        f"WebM={webm_path.stat().st_size // 1024}KB, Poster={poster_path.stat().st_size // 1024}KB",
        flush=True,
    )


def build_hero_reel() -> None:
    hero_src = Image.open(HERO_DIR / "insoleace-hero.png").convert("RGB")
    eva_cut = resize_fit(crop_rgba_tight(HERO_DIR / "eva-insole.png"), 540, 320)
    mcr_cut = resize_fit(crop_rgba_tight(HERO_DIR / "mcr-insole.png"), 470, 310)
    eva_shadow = make_floor_shadow(eva_cut, squash_y=0.25, blur_r=22, opacity=0.65)
    mcr_shadow = make_floor_shadow(mcr_cut, squash_y=0.25, blur_r=20, opacity=0.55)

    font_mono = load_font("mono", 14)
    font_bold = load_font("bold", 20)
    font_sub = load_font("regular", 14)
    labels = [
        "HANDCRAFTED IN MEERUT",
        "3-LAYER ORTHOTIC ARCHITECTURE",
        "EVA & MCR MEDICAL-GRADE",
    ]

    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)

    def render(idx: int) -> Image.Image:
        t = idx / REEL_FRAMES
        ang = 2.0 * math.pi * t
        zoom = 1.0 + 0.025 * (1.0 - math.cos(ang))
        cw = int(round(W * zoom))
        ch = int(round(H * zoom))
        bg_resized = hero_src.resize((cw, ch), Image.Resampling.BILINEAR)
        x0 = (cw - W) // 2
        y0 = (ch - H) // 2
        bg_crop = bg_resized.crop((x0, y0, x0 + W, y0 + H))
        bg_arr = np.asarray(bg_crop, dtype=np.float32) * 0.52

        gx = W * 0.62 + 120.0 * math.cos(ang)
        gy = H * 0.38 + 65.0 * math.sin(ang)
        glow = np.exp(-(((xx - gx) / (W * 0.42)) ** 2 + ((yy - gy) / (H * 0.48)) ** 2) * 1.9) * 0.24
        for c in range(3):
            bg_arr[:, :, c] = np.clip(bg_arr[:, :, c] + glow * COPPER[c], 0.0, 255.0)

        stage = Image.fromarray(bg_arr.astype(np.uint8), mode="RGB").convert("RGBA")

        # Background MCR insole
        mcr_dy = int(round(10.0 * math.sin(ang + 1.2)))
        mcr_rot = 1.4 * math.cos(ang + 0.7)
        mcr_lit = apply_rim_sweep(mcr_cut, 0.5 + 0.55 * math.sin(ang + 1.0), SAND, strength=0.26)
        mcr_r = mcr_lit.rotate(mcr_rot, resample=Image.Resampling.BICUBIC, expand=True)
        mcr_cx, mcr_cy = 875, 315 + mcr_dy
        stage.alpha_composite(mcr_shadow, (mcr_cx - mcr_shadow.width // 2, 470))
        stage.alpha_composite(mcr_r, (mcr_cx - mcr_r.width // 2, mcr_cy - mcr_r.height // 2))

        # Foreground EVA insole
        eva_dy = int(round(12.0 * math.sin(ang)))
        eva_rot = 1.6 * math.sin(ang)
        eva_lit = apply_rim_sweep(eva_cut, 0.5 + 0.55 * math.sin(ang), COPPER, strength=0.30)
        eva_r = eva_lit.rotate(eva_rot, resample=Image.Resampling.BICUBIC, expand=True)
        eva_cx, eva_cy = 435, 385 + eva_dy
        stage.alpha_composite(eva_shadow, (eva_cx - eva_shadow.width // 2, 535))
        stage.alpha_composite(eva_r, (eva_cx - eva_r.width // 2, eva_cy - eva_r.height // 2))

        # Telemetry HUD
        overlay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        draw = ImageDraw.Draw(overlay)
        draw_pill(
            draw,
            (W - 335, 34),
            "INSOLEACE LAB • 7K+ SOLES HEALED",
            font_mono,
            dot_rgb=COPPER,
        )
        phase_idx = int((t * len(labels)) % len(labels))
        draw.text((48, H - 102), labels[phase_idx], font=font_mono, fill=(*COPPER, 240))
        draw.text((48, H - 78), "Corrective Arch & Heel Cradle", font=font_bold, fill=(*CREAM, 250))
        draw.rounded_rectangle([48, H - 44, 348, H - 38], radius=3, fill=(255, 255, 255, 40))
        bar_w = max(14, int(300 * t))
        draw.rounded_rectangle([48, H - 44, 48 + bar_w, H - 38], radius=3, fill=(*COPPER, 255))
        draw.text((362, H - 51), f"CYCLE {int(t * 100):02d}%", font=font_sub, fill=(200, 198, 192, 210))

        return Image.alpha_composite(stage, overlay).convert("RGB")

    encode_dual_reel("hero-reel", render)


def build_eva_flex_reel() -> None:
    eva_raw = resize_fit(crop_rgba_tight(HERO_DIR / "eva-insole.png"), 690, 380)
    eva_shadow = make_floor_shadow(eva_raw, squash_y=0.22, blur_r=20, opacity=0.62)
    base_bg = make_studio_backdrop((W * 0.45, H * 0.48), COPPER, intensity=0.22)

    font_mono = load_font("mono", 14)
    font_bold = load_font("bold", 22)
    font_sm = load_font("regular", 13)

    def render(idx: int) -> Image.Image:
        t = idx / REEL_FRAMES
        ang = 2.0 * math.pi * t
        # Seamless two-phase compression wave (heel -> forefoot)
        heel_pulse = math.exp(-(((t - 0.25) % 1.0 - 0.5) if False else 0.0))
        heel_imp = math.exp(-((math.sin(math.pi * (t - 0.22))) ** 2) / 0.04)
        fore_imp = math.exp(-((math.sin(math.pi * (t - 0.72))) ** 2) / 0.04)
        squash = 1.0 - 0.045 * max(heel_imp, fore_imp)

        stage = Image.fromarray(base_bg.astype(np.uint8), mode="RGB").convert("RGBA")

        # Concentric shock ripples
        ripple_layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        rdraw = ImageDraw.Draw(ripple_layer)
        # Heel cup area (top-right of angled cutout) & forefoot area (bottom-left)
        heel_xy = (690, 315)
        fore_xy = (330, 445)
        for ring_i in range(4):
            phase_h = (t * 2.0 + ring_i * 0.25) % 1.0
            rad_h = int(28 + phase_h * 130)
            alpha_h = int(175 * (1.0 - phase_h) * (0.45 + 0.55 * heel_imp))
            rdraw.ellipse(
                [heel_xy[0] - rad_h, heel_xy[1] - int(rad_h * 0.45), heel_xy[0] + rad_h, heel_xy[1] + int(rad_h * 0.45)],
                outline=(*COPPER, alpha_h),
                width=2,
            )
            phase_f = (t * 2.0 + 0.5 + ring_i * 0.25) % 1.0
            rad_f = int(24 + phase_f * 115)
            alpha_f = int(165 * (1.0 - phase_f) * (0.45 + 0.55 * fore_imp))
            rdraw.ellipse(
                [fore_xy[0] - rad_f, fore_xy[1] - int(rad_f * 0.45), fore_xy[0] + rad_f, fore_xy[1] + int(rad_f * 0.45)],
                outline=(*LIME, alpha_f),
                width=2,
            )
        stage = Image.alpha_composite(stage, ripple_layer)

        # Scaled EVA cutout
        scaled_h = max(1, int(round(eva_raw.height * squash)))
        eva_sq = eva_raw.resize((eva_raw.width, scaled_h), Image.Resampling.LANCZOS)
        eva_lit = apply_rim_sweep(eva_sq, 0.5 + 0.52 * math.sin(ang), LIME, strength=0.22)
        dy = int(round(8.0 * math.sin(ang) + (eva_raw.height - scaled_h) * 0.5))
        cx, cy = 505, 360 + dy
        stage.alpha_composite(eva_shadow, (cx - eva_shadow.width // 2, 515))
        stage.alpha_composite(eva_lit, (cx - eva_lit.width // 2, cy - eva_lit.height // 2))

        # Telemetry HUD + Waveform Card
        hud = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        draw = ImageDraw.Draw(hud)
        draw_pill(draw, (44, 34), "CLOSED-CELL EVA FOAM • ₹1,999", font_mono, dot_rgb=LIME)
        draw_pill(draw, (44, 80), "WATERPROOF • SWEAT-WICKING • SPORT", font_mono, dot_rgb=COPPER)
        draw.text((44, H - 96), "EVA IMPACT REBOUND", font=font_bold, fill=(*CREAM, 255))
        draw.text((44, H - 66), "Medium-density athletic shock absorption without flattening", font=font_sm, fill=(195, 193, 188, 220))

        # Waveform card bottom-right
        gx0, gy0, gx1, gy1 = W - 390, H - 205, W - 44, H - 44
        draw.rounded_rectangle([gx0, gy0, gx1, gy1], radius=16, fill=(18, 20, 25, 220), outline=(255, 255, 255, 35), width=1)
        draw.text((gx0 + 18, gy0 + 14), "SHOCK ABSORPTION / REBOUND", font=font_mono, fill=(*LIME, 240))
        pts = []
        plot_w = gx1 - gx0 - 36
        mid_y = gy0 + 96
        for px in range(0, plot_w + 1, 4):
            u = px / plot_w
            val = math.sin(2.0 * math.pi * (u * 2.0 - t)) * math.exp(-((u - 0.5) ** 2) * 1.2)
            pts.append((gx0 + 18 + px, mid_y - val * 34.0))
        draw.line([(gx0 + 18, mid_y), (gx1 - 18, mid_y)], fill=(255, 255, 255, 35), width=1)
        draw.line(pts, fill=(*COPPER, 255), width=3)
        rebound_pct = int(round(92 + 6 * math.sin(ang)))
        draw.text((gx0 + 18, gy1 - 32), f"ELASTIC RECOVERY: {rebound_pct}%", font=font_mono, fill=(*CREAM, 230))

        return Image.alpha_composite(stage, hud).convert("RGB")

    encode_dual_reel("eva-flex", render)


def build_mcr_cushion_reel() -> None:
    mcr_raw = resize_fit(crop_rgba_tight(HERO_DIR / "mcr-insole.png"), 650, 410)
    mcr_shadow = make_floor_shadow(mcr_raw, squash_y=0.22, blur_r=22, opacity=0.58)
    base_bg = make_studio_backdrop(
        (W * 0.52, H * 0.45),
        SAND,
        intensity=0.24,
        base_rgb=(18, 17, 16),
        mid_rgb=(36, 29, 23),
    )

    font_mono = load_font("mono", 14)
    font_bold = load_font("bold", 22)
    font_sm = load_font("regular", 13)
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)

    def render(idx: int) -> Image.Image:
        t = idx / REEL_FRAMES
        ang = 2.0 * math.pi * t
        disp = 0.5 + 0.5 * math.sin(ang)

        arr = base_bg.copy()
        # Pressure-dispersion aura smoothly spreading from heel + metatarsal into calm uniform field
        spread = 55.0 + 95.0 * disp
        heel_field = np.exp(-(((xx - 730) ** 2 + (yy - 340) ** 2) / (2.0 * spread ** 2)))
        meta_field = np.exp(-(((xx - 390) ** 2 + (yy - 445) ** 2) / (2.0 * spread ** 2)))
        field = np.clip(heel_field + meta_field, 0.0, 1.0) * (0.35 - 0.12 * disp)
        for c, col in enumerate(TEAL):
            arr[:, :, c] = np.clip(arr[:, :, c] + field * col, 0.0, 255.0)

        stage = Image.fromarray(arr.astype(np.uint8), mode="RGB").convert("RGBA")

        dy = int(round(9.0 * math.sin(ang)))
        mcr_lit = apply_rim_sweep(mcr_raw, 0.5 + 0.5 * math.cos(ang), SAND, strength=0.26)
        cx, cy = 585, 365 + dy
        stage.alpha_composite(mcr_shadow, (cx - mcr_shadow.width // 2, 520))
        stage.alpha_composite(mcr_lit, (cx - mcr_lit.width // 2, cy - mcr_lit.height // 2))

        hud = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        draw = ImageDraw.Draw(hud)
        draw_pill(draw, (44, 34), "MICRO CELLULAR RUBBER • DIABETIC SAFE • ₹2,199", font_mono, dot_rgb=TEAL)

        # 3 Clinical leader pins
        pins = [
            ((745, 295 + dy), (915, 165), "DEEP HEEL CRADLE", "Absorbs calcaneal impact"),
            ((575, 365 + dy), (915, 315), "CONTOURED ARCH ZONE", "Zero pressure spikes"),
            ((390, 445 + dy), (44, 185), "METATARSAL PAD ZONE", "Protects ball of foot"),
        ]
        for target_xy, card_xy, title, sub in pins:
            draw.ellipse([target_xy[0] - 6, target_xy[1] - 6, target_xy[0] + 6, target_xy[1] + 6], fill=(*TEAL, 255), outline=(255, 255, 255, 255), width=2)
            anchor_x = card_xy[0] if card_xy[0] > target_xy[0] else card_xy[0] + 245
            draw.line([target_xy, (anchor_x, card_xy[1] + 24)], fill=(*TEAL, 200), width=2)
            draw.rounded_rectangle([card_xy[0], card_xy[1], card_xy[0] + 270, card_xy[1] + 54], radius=10, fill=(18, 18, 18, 215), outline=(*TEAL, 120), width=1)
            draw.text((card_xy[0] + 14, card_xy[1] + 10), title, font=font_mono, fill=(*CREAM, 255))
            draw.text((card_xy[0] + 14, card_xy[1] + 29), sub, font=font_sm, fill=(200, 198, 190, 220))

        draw.text((44, H - 96), "MCR PRESSURE DISPERSION", font=font_bold, fill=(*CREAM, 255))
        draw.text((44, H - 66), "Soft closed-cell natural rubber engineered for diabetic & arthritic relief", font=font_sm, fill=(205, 200, 192, 225))
        return Image.alpha_composite(stage, hud).convert("RGB")

    encode_dual_reel("mcr-cushion", render)


def cover_crop(img: Image.Image, target_w: int, target_h: int, zoom: float, pan_x: float, pan_y: float) -> Image.Image:
    scale = max(target_w / img.width, target_h / img.height) * zoom
    nw = int(round(img.width * scale))
    nh = int(round(img.height * scale))
    resized = img.resize((nw, nh), Image.Resampling.BILINEAR)
    max_dx = max(0, nw - target_w)
    max_dy = max(0, nh - target_h)
    x0 = int(round(max_dx * max(0.0, min(1.0, pan_x))))
    y0 = int(round(max_dy * max(0.0, min(1.0, pan_y))))
    return resized.crop((x0, y0, x0 + target_w, y0 + target_h))


def build_workshop_craft_reel() -> None:
    photo_names = [
        "workshop-2147.jpg",
        "workshop-2146.jpg",
        "workshop-2148.jpg",
        "commitment-2-image.jpg",
    ]
    photos: list[Image.Image] = []
    for name in photo_names:
        p = LIVE_ABOUT_DIR / name
        if p.exists():
            photos.append(Image.open(p).convert("RGB"))
    if len(photos) < 2:
        photos = [
            Image.open(HERO_DIR / "insoleace-hero.png").convert("RGB"),
            Image.open(HERO_DIR / "eva-insole.png").convert("RGB"),
            Image.open(HERO_DIR / "mcr-insole.png").convert("RGB"),
            Image.open(HERO_DIR / "insoleace-hero.png").convert("RGB"),
        ]

    n_shots = len(photos)
    shot_len = REEL_FRAMES / n_shots
    xfade = 12.0

    font_mono = load_font("mono", 14)
    font_bold = load_font("bold", 22)
    font_sm = load_font("regular", 13)

    # Precompute dark vignette mask
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    dist = np.sqrt(((xx - W * 0.5) / (W * 0.58)) ** 2 + ((yy - H * 0.5) / (H * 0.58)) ** 2)
    vig = np.clip(1.0 - 0.55 * (dist ** 2), 0.35, 1.0)[:, :, None]

    shot_captions = [
        "01 / MEERUT HAND-SHAPED CORE",
        "02 / PRECISION ARCH LAMINATION",
        "03 / BREATHABLE COMFORT TOP",
        "04 / PRESSURE-TESTED PAIR BY PAIR",
    ]

    def render(idx: int) -> Image.Image:
        pos = idx / shot_len
        s0 = int(math.floor(pos)) % n_shots
        local = pos - math.floor(pos)
        s1 = (s0 + 1) % n_shots

        # Seamless Ken Burns pan/zoom per shot
        z0 = 1.05 + 0.08 * local
        px0 = 0.2 + 0.6 * local if s0 % 2 == 0 else 0.8 - 0.6 * local
        im0 = np.asarray(cover_crop(photos[s0], W, H, z0, px0, 0.45), dtype=np.float32)

        blend_start = 1.0 - (xfade / shot_len)
        if local >= blend_start:
            alpha = smoothstep((local - blend_start) / (1.0 - blend_start))
            z1 = 1.05
            px1 = 0.2 if s1 % 2 == 0 else 0.8
            im1 = np.asarray(cover_crop(photos[s1], W, H, z1, px1, 0.45), dtype=np.float32)
            comp = im0 * (1.0 - alpha) + im1 * alpha
        else:
            comp = im0

        comp = np.clip(comp * vig, 0.0, 255.0).astype(np.uint8)
        frame = Image.fromarray(comp, mode="RGB").convert("RGBA")

        hud = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        draw = ImageDraw.Draw(hud)
        # Editorial letterbox bars & trim guides
        draw.rectangle([0, 0, W, 42], fill=(11, 12, 14, 215))
        draw.rectangle([0, H - 96, W, H], fill=(11, 12, 14, 220))
        draw.line([(44, 62), (104, 62)], fill=(255, 255, 255, 110), width=1)
        draw.line([(44, 62), (44, 122)], fill=(255, 255, 255, 110), width=1)
        draw.line([(W - 104, 62), (W - 44, 62)], fill=(255, 255, 255, 110), width=1)
        draw.line([(W - 44, 62), (W - 44, 122)], fill=(255, 255, 255, 110), width=1)

        draw.text((44, 13), "INSOLEACE WORKSHOP • DIRECT FROM THE MAKERS", font=font_mono, fill=(*SAND, 240))
        draw.text((W - 220, 13), "TRIM-TO-FIT UK 3–12", font=font_mono, fill=(*COPPER, 240))

        draw.text((44, H - 76), "HAND-CUT, LAYERED & FINISHED IN MEERUT, UP", font=font_bold, fill=(*CREAM, 255))
        draw.text((44, H - 44), shot_captions[s0], font=font_mono, fill=(*COPPER, 235))
        draw.text((W - 310, H - 44), "NO MIDDLEMEN • NO RETAIL MARKUP", font=font_sm, fill=(190, 188, 182, 220))

        return Image.alpha_composite(frame, hud).convert("RGB")

    encode_dual_reel("workshop-craft", render)


def make_pp_shell_layer(eva_cut: Image.Image, sweep_pos: float) -> Image.Image:
    """Create sculpted anatomical PP Shell Support layer derived from the real cutout silhouette."""
    alpha = np.asarray(eva_cut.getchannel("A"), dtype=np.float32) / 255.0
    hh, ww = alpha.shape
    yy, xx = np.mgrid[0:hh, 0:ww].astype(np.float32)
    nx = xx / max(1, ww)
    ny = yy / max(1, hh)

    # Sculpted medial/calcaneal PP shell zone (x from 28%..96%, smooth curved taper)
    shell_mask = np.clip((nx - 0.24) / 0.14, 0.0, 1.0) * alpha
    # Soft beveled rim & arch ridge shading
    arch_ridge = np.exp(-(((nx - 0.58) / 0.22) ** 2 + ((ny - 0.44) / 0.18) ** 2))
    heel_cradle = np.exp(-(((nx - 0.82) / 0.14) ** 2 + ((ny - 0.28) / 0.18) ** 2))
    highlight = np.clip(0.35 + 0.55 * arch_ridge + 0.45 * heel_cradle, 0.0, 1.0)

    rgba = np.zeros((hh, ww, 4), dtype=np.float32)
    rgba[:, :, 0] = 215.0 + 40.0 * highlight
    rgba[:, :, 1] = 72.0 + 95.0 * highlight
    rgba[:, :, 2] = 28.0 + 70.0 * highlight
    rgba[:, :, 3] = shell_mask * (170.0 + 65.0 * highlight)

    layer = Image.fromarray(np.clip(rgba, 0, 255).astype(np.uint8), mode="RGBA")
    return apply_rim_sweep(layer, sweep_pos, (255, 240, 210), strength=0.35)


def build_arch_explode_sequence() -> None:
    out_dir = FRAMES_DIR / "arch-explode"
    out_dir.mkdir(parents=True, exist_ok=True)

    eva_cut = resize_fit(crop_rgba_tight(HERO_DIR / "eva-insole.png"), 640, 340)
    arr = np.asarray(eva_cut, dtype=np.float32)
    top_arr = arr.copy()
    top_arr[:, :, 0] = np.clip(top_arr[:, :, 0] * 1.12, 0, 255)
    top_arr[:, :, 1] = np.clip(top_arr[:, :, 1] * 1.10, 0, 255)
    top_arr[:, :, 2] = np.clip(top_arr[:, :, 2] * 1.08, 0, 255)
    top_layer_img = Image.fromarray(top_arr.astype(np.uint8), mode="RGBA")

    base_arr = arr.copy()
    base_arr[:, :, :3] = np.clip(base_arr[:, :, :3] * 0.82, 0, 255)
    base_layer_img = Image.fromarray(base_arr.astype(np.uint8), mode="RGBA")

    floor_shadow = make_floor_shadow(eva_cut, squash_y=0.22, blur_r=22, opacity=0.60)
    font_mono = load_font("mono", 14)
    font_sm = load_font("regular", 13)

    for idx in range(SEQ_FRAMES):
        p = idx / (SEQ_FRAMES - 1)
        rot_deg = -6.0 * (1.0 - smoothstep(p / 0.30)) + 1.8 * p
        sep = smoothstep((p - 0.08) / 0.74)
        sweep = 0.05 + 0.90 * p
        label_alpha = int(round(255 * smoothstep((p - 0.42) / 0.35)))

        backdrop = make_studio_backdrop((W * (0.38 + 0.26 * p), H * (0.48 - 0.08 * p)), COPPER, intensity=0.22 + 0.06 * p)
        stage = Image.fromarray(backdrop.astype(np.uint8), mode="RGB").convert("RGBA")
        cx, cy = 470, 368

        dy_top = int(round(-148.0 * sep))
        dy_mid = 0
        dy_bot = int(round(148.0 * sep))

        stage.alpha_composite(floor_shadow, (cx - floor_shadow.width // 2, cy + dy_bot + 100))

        if sep > 0.04:
            axes = Image.new("RGBA", (W, H), (0, 0, 0, 0))
            adraw = ImageDraw.Draw(axes)
            axis_alpha = int(175 * sep)
            for ax_x in (cx - 170, cx, cx + 175):
                for y_dash in range(cy + dy_top - 10, cy + dy_bot + 50, 14):
                    adraw.line([(ax_x, y_dash), (ax_x, y_dash + 7)], fill=(*SAND, axis_alpha), width=2)
            stage = Image.alpha_composite(stage, axes)

        bot_lit = apply_rim_sweep(base_layer_img, sweep, SAND, strength=0.24)
        bot_r = bot_lit.rotate(rot_deg, resample=Image.Resampling.BICUBIC, expand=True)
        stage.alpha_composite(bot_r, (cx - bot_r.width // 2, cy + dy_bot - bot_r.height // 2))

        if sep > 0.02:
            pp_lit = make_pp_shell_layer(eva_cut, sweep)
            pp_alpha = pp_lit.getchannel("A").point(lambda a: int(a * min(1.0, sep * 1.45)))
            pp_lit.putalpha(pp_alpha)
            pp_r = pp_lit.rotate(rot_deg, resample=Image.Resampling.BICUBIC, expand=True)
            stage.alpha_composite(pp_r, (cx - pp_r.width // 2, cy + dy_mid - pp_r.height // 2))

        top_lit = apply_rim_sweep(top_layer_img, sweep, COPPER, strength=0.32)
        top_r = top_lit.rotate(rot_deg, resample=Image.Resampling.BICUBIC, expand=True)
        stage.alpha_composite(top_r, (cx - top_r.width // 2, cy + dy_top - top_r.height // 2))

        hud = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        draw = ImageDraw.Draw(hud)
        draw_pill(draw, (44, 30), f"3-LAYER ORTHOTIC ANATOMY • EXPLODE {int(sep * 100):02d}%", font_mono, dot_rgb=COPPER)

        if label_alpha > 8:
            cards = [
                (cy + dy_top - 36, "01 / COMFORT TOP LAYER", "Soft Fabric / Antimicrobial MCR Cover", CREAM, (cx + 170, cy + dy_top - 10)),
                (cy + dy_mid - 28, "02 / SUPPORT SYSTEM", "Medical-Grade PP Shell Arch & Heel Cradle", COPPER, (cx + 155, cy + dy_mid)),
                (cy + dy_bot - 16, "03 / FOUNDATION LAYER", "Shock-Absorbing EVA / MCR Grip Base", SAND, (cx + 170, cy + dy_bot + 10)),
            ]
            for card_y, title, desc, col, target_xy in cards:
                bx0, bx1 = 805, 1236
                draw.line([target_xy, (bx0, card_y + 32)], fill=(*col, label_alpha), width=2)
                draw.ellipse([target_xy[0] - 5, target_xy[1] - 5, target_xy[0] + 5, target_xy[1] + 5], fill=(*col, label_alpha))
                draw.rounded_rectangle(
                    [bx0, card_y, bx1, card_y + 66],
                    radius=12,
                    fill=(18, 20, 25, int(220 * label_alpha / 255)),
                    outline=(*col, int(130 * label_alpha / 255)),
                    width=1,
                )
                draw.text((bx0 + 16, card_y + 12), title, font=font_mono, fill=(*col, label_alpha))
                draw.text((bx0 + 16, card_y + 34), desc, font=font_sm, fill=(*CREAM, label_alpha))

        draw.text((44, H - 52), "THREE-LAYER TECHNOLOGY: EVA FOAM BASE + PP SHELL CUP + MCR/EVA UPPER", font=font_mono, fill=(190, 188, 182, 210))
        out_img = Image.alpha_composite(stage, hud).convert("RGB")
        out_img.save(out_dir / f"frame_{idx + 1:04d}.webp", format="WEBP", quality=84, method=4)

    print(f"Generated {SEQ_FRAMES} frames in {out_dir}", flush=True)


def build_pressure_stride_sequence() -> None:
    out_dir = FRAMES_DIR / "pressure-stride"
    out_dir.mkdir(parents=True, exist_ok=True)

    font_mono = load_font("mono", 14)
    font_bold = load_font("bold", 20)
    font_sm = load_font("regular", 13)

    fw, fh = 360, 500
    ly, lx = np.mgrid[0:fh, 0:fw].astype(np.float32)

    def foot_mask() -> tuple[np.ndarray, np.ndarray]:
        x = lx
        heel = (((x - 180) / 56) ** 2 + ((ly - 405) / 68) ** 2) <= 1.0
        mid = (((x - 188) / 52) ** 2 + ((ly - 295) / 92) ** 2) <= 1.0
        fore = (((x - 175) / 86) ** 2 + ((ly - 175) / 76) ** 2) <= 1.0
        hallux = (((x - 120) / 26) ** 2 + ((ly - 78) / 34) ** 2) <= 1.0
        t2 = (((x - 166) / 18) ** 2 + ((ly - 86) / 28) ** 2) <= 1.0
        t3 = (((x - 202) / 16) ** 2 + ((ly - 98) / 25) ** 2) <= 1.0
        t4 = (((x - 232) / 14) ** 2 + ((ly - 114) / 22) ** 2) <= 1.0
        t5 = (((x - 255) / 12) ** 2 + ((ly - 134) / 19) ** 2) <= 1.0
        raw = (heel | mid | fore | hallux | t2 | t3 | t4 | t5).astype(np.float32)
        mask_img = Image.fromarray((raw * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(radius=5))
        mask = np.asarray(mask_img, dtype=np.float32) / 255.0
        edge = np.clip(mask - np.clip(mask - 0.35, 0.0, 1.0) * 1.5, 0.0, 1.0)
        return mask, edge

    mask_foot, edge_foot = foot_mask()

    def thermal_lut(val: np.ndarray, mode: str) -> np.ndarray:
        v = np.clip(val, 0.0, 1.0)
        rgb = np.zeros((fh, fw, 3), dtype=np.float32)
        if mode == "uncorrected":
            # Crisp dark-navy floor -> electric blue -> bright amber -> intense crimson-orange spike
            r = 25.0 + np.clip((v - 0.22) / 0.42, 0.0, 1.0) * 230.0
            g = 45.0 + np.where(v < 0.58, np.clip(v / 0.55, 0.0, 1.0) * 200.0, np.clip(1.0 - (v - 0.58) / 0.42, 0.22, 1.0) * 200.0)
            b = 95.0 + np.where(v < 0.38, (v / 0.38) * 145.0, np.clip(1.0 - (v - 0.38) / 0.30, 0.0, 1.0) * 145.0)
        else:
            # Vibrant slate-teal -> emerald -> luminous lime (#D8FF72)
            r = 28.0 + np.clip((v - 0.30) / 0.65, 0.0, 1.0) * 188.0
            g = 95.0 + np.clip(v / 0.72, 0.0, 1.0) * 160.0
            b = 140.0 + np.where(v < 0.55, v * 120.0, (1.0 - v) * 90.0)
        rgb[:, :, 0] = r
        rgb[:, :, 1] = g
        rgb[:, :, 2] = b
        return rgb

    def gauss(cx: float, cy: float, sx: float, sy: float) -> np.ndarray:
        return np.exp(-(((lx - cx) / sx) ** 2 + ((ly - cy) / sy) ** 2))

    k_heel = gauss(180, 410, 36, 42)
    k_collapsed_arch = gauss(148, 290, 34, 62)
    k_met_overload = gauss(162, 175, 52, 36)
    k_hallux = gauss(120, 82, 24, 26)

    k_ortho_heel = gauss(180, 405, 52, 54)
    k_ortho_arch = gauss(176, 290, 48, 76)
    k_ortho_fore = gauss(178, 178, 72, 50)
    k_ortho_toes = gauss(168, 98, 52, 34)

    for idx in range(SEQ_FRAMES):
        p = idx / (SEQ_FRAMES - 1)
        w_heel = math.exp(-((p - 0.18) ** 2) / 0.09)
        w_mid = math.exp(-((p - 0.52) ** 2) / 0.10)
        w_toe = math.exp(-((p - 0.85) ** 2) / 0.09)

        backdrop = make_studio_backdrop((W * (0.35 + 0.30 * p), H * 0.52), TEAL, intensity=0.14 + 0.04 * math.sin(math.pi * p))

        p_left = (0.18 + 0.92 * w_heel * k_heel + 0.88 * w_mid * k_collapsed_arch + 0.94 * w_toe * (k_met_overload + 0.65 * k_hallux)) * mask_foot
        p_right = (0.24 + 0.50 * w_heel * k_ortho_heel + 0.54 * w_mid * k_ortho_arch + 0.48 * w_toe * (k_ortho_fore + 0.45 * k_ortho_toes)) * mask_foot

        rgb_left = thermal_lut(p_left, "uncorrected")
        rgb_right = thermal_lut(p_right, "orthotic")
        # Subtle crisp contour outline
        rgb_left[:, :, 0] = np.clip(rgb_left[:, :, 0] + edge_foot * 120.0, 0, 255)
        rgb_left[:, :, 1] = np.clip(rgb_left[:, :, 1] + edge_foot * 60.0, 0, 255)
        rgb_right[:, :, 1] = np.clip(rgb_right[:, :, 1] + edge_foot * 110.0, 0, 255)
        rgb_right[:, :, 2] = np.clip(rgb_right[:, :, 2] + edge_foot * 90.0, 0, 255)

        rgba_left = np.zeros((fh, fw, 4), dtype=np.uint8)
        rgba_left[:, :, :3] = np.clip(rgb_left, 0, 255).astype(np.uint8)
        rgba_left[:, :, 3] = np.clip(mask_foot * 245, 0, 255).astype(np.uint8)

        rgba_right = np.zeros((fh, fw, 4), dtype=np.uint8)
        rgba_right[:, :, :3] = np.clip(rgb_right, 0, 255).astype(np.uint8)
        rgba_right[:, :, 3] = np.clip(mask_foot * 245, 0, 255).astype(np.uint8)

        stage = Image.fromarray(backdrop.astype(np.uint8), mode="RGB").convert("RGBA")
        hud = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        draw = ImageDraw.Draw(hud)

        draw.rounded_rectangle([44, 96, 622, 622], radius=18, fill=(18, 20, 25, 200), outline=(255, 106, 49, 95), width=1)
        draw.rounded_rectangle([658, 96, 1236, 622], radius=18, fill=(18, 20, 25, 200), outline=(78, 224, 184, 105), width=1)

        stage.alpha_composite(Image.fromarray(rgba_left, mode="RGBA"), (153, 120))
        stage.alpha_composite(Image.fromarray(rgba_right, mode="RGBA"), (767, 120))

        phases = [
            ("01 HEEL STRIKE", p < 0.36),
            ("02 MIDSTANCE", 0.32 <= p <= 0.70),
            ("03 TOE-OFF", p > 0.66),
        ]
        px_cur = 44
        for plabel, active in phases:
            box = draw_pill(
                draw,
                (px_cur, 32),
                plabel,
                font_mono,
                bg_rgba=(255, 106, 49, 225) if active else (22, 24, 30, 210),
                text_rgba=(11, 12, 14, 255) if active else (180, 178, 172, 200),
            )
            px_cur = box[2] + 14

        draw_pill(draw, (W - 320, 32), "GAIT BIOMECHANICS LAB • kPa", font_mono, dot_rgb=TEAL)

        draw.text((70, 118), "UNCORRECTED FLAT SOLE", font=font_bold, fill=(255, 128, 96, 255))
        peak_left_kpa = int(round(240 + 100 * max(w_heel, w_mid, w_toe)))
        draw.text((70, 148), f"PEAK SPIKE: {peak_left_kpa} kPa (OVERPRONATION)", font=font_mono, fill=(255, 170, 140, 230))

        draw.text((684, 118), "INSOLEACE ORTHOTIC", font=font_bold, fill=(*LIME, 255))
        peak_right_kpa = int(round(135 + 30 * max(w_heel, w_mid, w_toe)))
        draw.text((684, 148), f"BALANCED LOAD: {peak_right_kpa} kPa (-51% SPIKE)", font=font_mono, fill=(*TEAL, 235))

        # Smooth continuous CoP spline path using floating u up to p
        steps = 30
        cop_l, cop_r = [], []
        for s in range(steps):
            u = (s / (steps - 1)) * max(0.03, p)
            cy_s = 530 - u * 315
            cx_l = 153 + 180 - 34 * math.sin(math.pi * u) - 24 * (u ** 2)
            cx_r = 767 + 180 + 12 * math.sin(math.pi * u) - 18 * (u ** 2)
            cop_l.append((cx_l, cy_s))
            cop_r.append((cx_r, cy_s))
        draw.line(cop_l, fill=(255, 255, 255, 235), width=3)
        draw.ellipse([cop_l[-1][0] - 6, cop_l[-1][1] - 6, cop_l[-1][0] + 6, cop_l[-1][1] + 6], fill=(255, 72, 48, 255), outline=(255, 255, 255, 255), width=2)
        draw.line(cop_r, fill=(255, 255, 255, 235), width=3)
        draw.ellipse([cop_r[-1][0] - 6, cop_r[-1][1] - 6, cop_r[-1][0] + 6, cop_r[-1][1] + 6], fill=(*LIME, 255), outline=(255, 255, 255, 255), width=2)

        draw.rounded_rectangle([44, H - 72, W - 44, H - 24], radius=12, fill=(18, 20, 25, 230), outline=(255, 255, 255, 35), width=1)
        draw.text((70, H - 56), "PEAK PLANTAR SPIKE: -51% WITH INSOLEACE ARCH & HEEL SUPPORT", font=font_mono, fill=(*LIME, 255))
        draw.text((W - 340, H - 55), "COP PATH: NEUTRAL ALIGNMENT", font=font_sm, fill=(*CREAM, 220))

        out_img = Image.alpha_composite(stage, hud).convert("RGB")
        out_img.save(out_dir / f"frame_{idx + 1:04d}.webp", format="WEBP", quality=84, method=4)

    print(f"Generated {SEQ_FRAMES} frames in {out_dir}", flush=True)


def main() -> int:
    frames_only = "--frames-only" in sys.argv[1:]
    print("Starting InsoleAce media generation pipeline...", flush=True)
    if not frames_only:
        build_hero_reel()
        build_eva_flex_reel()
        build_mcr_cushion_reel()
        build_workshop_craft_reel()
    build_arch_explode_sequence()
    build_pressure_stride_sequence()
    print("All reels and scroll-frame sequences generated successfully.", flush=True)
    return 0


if __name__ == "__main__":
    sys.exit(main())
