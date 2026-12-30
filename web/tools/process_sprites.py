"""
KOHPITIAM — Studio Anime Background Removal, Asset Scanner & Sprite Sheet Pipeline
Usage:
  python tools/process_sprites.py                 -> Cut out all portraits + process assets/sprites/raw/ + rebuild manifest.json
  python tools/process_sprites.py --raw-only      -> Process only user-dropped images in assets/sprites/raw/ + rebuild manifest.json
  python tools/process_sprites.py --manifest-only -> Scan assets/art/ & existing sprites without loading rembg and update manifest.json
"""

import json
import sys
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
ART_DIR = ROOT / "assets" / "art"
SPRITES_DIR = ROOT / "assets" / "sprites"
RAW_DIR = SPRITES_DIR / "raw"

STORY_PORTRAIT_IDS = [
    "awen", "pakhok", "kaksiti", "bryan", "jukir",
    "ormas", "engkong", "ojol", "mafia", "ratna", "darto"
]

HR_PORTRAIT_IDS = [
    "budi_magang", "rina_kasir", "joko_roaster",
    "dinda_pelayan", "udin_logistik", "cici_mei"
]

VIP_PORTRAIT_IDS = [
    "vip_windah", "vip_miawaug", "vip_deankt",
    "vip_luthfi", "vip_tara", "vip_arap"
]

PORTRAIT_IDS = STORY_PORTRAIT_IDS + HR_PORTRAIT_IDS + VIP_PORTRAIT_IDS

KNOWN_BACKGROUNDS = {
    "bg_interior": "bg_kopitiam_interior.webp",
    "bg_street": "bg_cutscene_street.webp",
    "bg_dawn": "bg_cutscene_dawn.webp",
    "bg_bank": "bg_cutscene_bank.webp",
}

KNOWN_ANIM_SUFFIXES = ("idle", "walk", "run", "sheet")


def parse_sprite_stem(stem: str):
    """Parse '<char_id>[_<anim>]' safely even when char_id contains underscores (e.g. budi_magang_walk)."""
    clean = stem.lower().strip()
    for anim in KNOWN_ANIM_SUFFIXES:
        suffix = f"_{anim}"
        if clean.endswith(suffix) and len(clean) > len(suffix):
            return clean[: -len(suffix)], anim
    return clean, "idle"


def trim_and_pad_rgba(img: Image.Image, pad: int = 4) -> Image.Image:
    """Trim transparent borders while keeping bottom-center grounding clean."""
    img = img.convert("RGBA")
    alpha = img.getchannel("A")
    cleaned = alpha.point(lambda p: 0 if p < 18 else p)
    img.putalpha(cleaned)
    bbox = img.getbbox()
    if not bbox:
        return img
    cropped = img.crop(bbox)
    w, h = cropped.size
    out = Image.new("RGBA", (w + pad * 2, h + pad * 2), (0, 0, 0, 0))
    out.paste(cropped, (pad, pad))
    return out


def detect_strip_frames(img: Image.Image) -> int:
    """Detect whether a wide image is a multi-frame horizontal sprite sheet (e.g. 2, 4 or 6 frames)."""
    w, h = img.size
    if h <= 0:
        return 1
    aspect = w / h
    if aspect >= 5.2:
        return 6
    if aspect >= 3.2:
        return 4
    if aspect >= 1.85:
        return 2
    return 1


def scan_art_assets() -> dict:
    """Discover all real background, portrait, and cutout files present in assets/art/."""
    backgrounds = {}
    for key, filename in KNOWN_BACKGROUNDS.items():
        if (ART_DIR / filename).is_file():
            backgrounds[key] = f"./assets/art/{filename}"

    portraits = {}
    cutouts = {}
    if ART_DIR.is_dir():
        for p in sorted(ART_DIR.iterdir()):
            if not p.is_file():
                continue
            ext = p.suffix.lower()
            if p.name.startswith("portrait_") and ext in {".webp", ".png", ".jpg", ".jpeg"}:
                cid = p.stem[len("portrait_"):]
                # Prefer .webp if both .webp and .png exist
                if cid not in portraits or ext == ".webp":
                    portraits[cid] = f"./assets/art/{p.name}"
            elif p.name.startswith("cutout_") and ext in {".png", ".webp"}:
                cid = p.stem[len("cutout_"):]
                if cid not in cutouts or ext == ".png":
                    cutouts[cid] = f"./assets/art/{p.name}"

    return {
        "backgrounds": backgrounds,
        "portraits": portraits,
        "cutouts": cutouts,
    }


def scan_existing_processed_sprites() -> dict:
    """Scan already-processed sprite PNGs in assets/sprites/ when running --manifest-only."""
    characters = {}
    if not SPRITES_DIR.is_dir():
        return characters
    for p in sorted(SPRITES_DIR.iterdir()):
        if not p.is_file() or p.suffix.lower() not in {".png", ".webp"}:
            continue
        char_id, anim_type = parse_sprite_stem(p.stem)
        with Image.open(p) as im:
            frames = detect_strip_frames(im)
            fw = im.width // frames if frames > 1 else im.width
            fh = im.height
        entry = characters.setdefault(char_id, {})
        entry[anim_type] = {
            "src": f"./assets/sprites/{p.name}",
            "frames": frames,
            "frameW": fw,
            "frameH": fh,
        }
    return characters


def process_portraits(session, remove_fn):
    print("=== [1/2] Cutting out Studio Anime Portraits (birefnet-portrait) ===")
    for cid in PORTRAIT_IDS:
        src = None
        for ext in (".webp", ".png", ".jpg", ".jpeg"):
            cand = ART_DIR / f"portrait_{cid}{ext}"
            if cand.exists():
                src = cand
                break
        if not src:
            continue
        dst = ART_DIR / f"cutout_{cid}.png"
        with Image.open(src) as im:
            im_rgba = im.convert("RGBA")
            cut = remove_fn(im_rgba, session=session, post_process_mask=True)
            alpha = cut.getchannel("A").point(lambda p: 0 if p < 95 else (255 if p > 215 else p))
            cut.putalpha(alpha)
            bbox = cut.getbbox()
            if bbox:
                cut = cut.crop((bbox[0], bbox[1], bbox[2], bbox[3]))
            cut.save(dst, "PNG", optimize=True)
            print(f"  [OK] {dst.name} ({cut.size[0]}x{cut.size[1]})")


def process_raw_sprites(session=None, remove_fn=None) -> dict:
    print("=== [2/2] Processing User Full-Body Sprites & Sprite Sheets (assets/sprites/raw/) ===")
    RAW_DIR.mkdir(parents=True, exist_ok=True)
    characters = {}

    supported = {".png", ".jpg", ".jpeg", ".webp"}
    files = sorted([p for p in RAW_DIR.iterdir() if p.is_file() and p.suffix.lower() in supported])
    if not files:
        print("  (Belum ada file di assets/sprites/raw/ — siap menerima gambar kapan saja!)")
        return characters

    for src in files:
        char_id, anim_type = parse_sprite_stem(src.stem)

        with Image.open(src) as im:
            im_rgba = im.convert("RGBA")
            extrema = im_rgba.getchannel("A").getextrema()
            if extrema and extrema[0] < 10:
                cut = im_rgba
            elif remove_fn is not None and session is not None:
                cut = remove_fn(im_rgba, session=session, alpha_matting=False)
            else:
                cut = im_rgba

            frames = detect_strip_frames(cut)
            if frames > 1:
                fw = cut.width // frames
                fh = cut.height
                cells = []
                max_cw, max_ch = 1, 1
                for i in range(frames):
                    cell = cut.crop((i * fw, 0, (i + 1) * fw, fh))
                    cell = trim_and_pad_rgba(cell, pad=2)
                    cells.append(cell)
                    max_cw = max(max_cw, cell.width)
                    max_ch = max(max_ch, cell.height)
                sheet = Image.new("RGBA", (max_cw * frames, max_ch), (0, 0, 0, 0))
                for i, cell in enumerate(cells):
                    ox = i * max_cw + (max_cw - cell.width) // 2
                    oy = max_ch - cell.height
                    sheet.paste(cell, (ox, oy))
                out_name = f"{char_id}_{anim_type}.png"
                sheet.save(SPRITES_DIR / out_name, "PNG", optimize=True)
                entry = characters.setdefault(char_id, {})
                entry[anim_type] = {
                    "src": f"./assets/sprites/{out_name}",
                    "frames": frames,
                    "frameW": max_cw,
                    "frameH": max_ch,
                }
                print(f"  [OK] Sheet {out_name}: {frames} frames ({max_cw}x{max_ch} each)")
            else:
                single = trim_and_pad_rgba(cut, pad=2)
                out_name = f"{char_id}_{anim_type}.png"
                single.save(SPRITES_DIR / out_name, "PNG", optimize=True)
                entry = characters.setdefault(char_id, {})
                entry[anim_type] = {
                    "src": f"./assets/sprites/{out_name}",
                    "frames": 1,
                    "frameW": single.width,
                    "frameH": single.height,
                }
                print(f"  [OK] Full-Body {out_name}: ({single.width}x{single.height})")

    return characters


def write_manifest(characters: dict):
    SPRITES_DIR.mkdir(parents=True, exist_ok=True)
    art = scan_art_assets()
    manifest = {
        "schemaVersion": 2,
        "art": art,
        "characters": characters,
    }
    manifest_path = SPRITES_DIR / "manifest.json"
    manifest_path.write_text(json.dumps(manifest, indent=2), encoding="utf-8")
    print(
        f"  [OK] Updated {manifest_path.relative_to(ROOT)} "
        f"(bg={len(art['backgrounds'])}, portraits={len(art['portraits'])}, "
        f"cutouts={len(art['cutouts'])}, sprites={len(characters)})"
    )


def main():
    manifest_only = "--manifest-only" in sys.argv
    raw_only = "--raw-only" in sys.argv

    if manifest_only:
        print("=== Scanning assets/art/ & assets/sprites/ (--manifest-only) ===")
        RAW_DIR.mkdir(parents=True, exist_ok=True)
        characters = scan_existing_processed_sprites()
        write_manifest(characters)
        print("DONE!")
        return

    try:
        from rembg import new_session, remove
    except ImportError:
        print("[WARN] Paket 'rembg' belum terpasang — memproses sprite transparan & membangun manifest saja.")
        characters = process_raw_sprites(None, None)
        write_manifest(characters)
        print("DONE!")
        return

    if not raw_only:
        print("Loading rembg model 'birefnet-portrait' (khusus cutout potret studio presisi tinggi)...")
        portrait_session = new_session("birefnet-portrait")
        process_portraits(portrait_session, remove)
    print("Loading rembg model 'isnet-anime' (untuk sprite sheet karakter penuh)...")
    sprite_session = new_session("isnet-anime")
    characters = process_raw_sprites(sprite_session, remove)
    write_manifest(characters)
    print("DONE!")


if __name__ == "__main__":
    main()
