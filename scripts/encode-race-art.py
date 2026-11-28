"""Rebuild web delivery copies from original art. Run locally with Python + Pillow.

No encoder or image service is needed on Netlify. PNG masters are not modified.
"""
from pathlib import Path
import hashlib
import json
from PIL import Image

root = Path(__file__).resolve().parents[1]
manifest = json.loads((root / "assets/manifest.json").read_text(encoding="utf-8-sig"))

def encode(source):
    with Image.open(source) as image:
        image.save(source.with_suffix(".webp"), "WEBP", quality=89, method=6)

def path_for(url):
    return root / url.split("?")[0]

def encode_mobile_valley():
    with Image.open(root / "assets/ui/adventure-valley.png") as image:
        image.thumbnail((800, 600), Image.Resampling.LANCZOS)
        image.save(root / "assets/ui/valley-mobile.webp", "WEBP", quality=80, method=6)

if __name__ == "__main__":
    for track in manifest["tracks"]:
        for url in filter(None, track["layers"].values()):
            delivered = path_for(url)
            if delivered.suffix == ".webp":
                encode(delivered.with_suffix(".png"))
    for character in manifest["characters"]:
        portrait = path_for(character["portrait"])
        if portrait.suffix != ".webp":
            continue
        original = portrait.with_suffix(".png")
        # Never silently substitute the portrait for a newly drawn pose.
        for pose, animation in character["animations"].items():
            if path_for(animation["file"]) == portrait:
                source = original.with_name(f"{character['id']}-{pose}.png")
                if hashlib.sha256(source.read_bytes()).digest() != hashlib.sha256(original.read_bytes()).digest():
                    raise ValueError(f"{source.name} changed: point its manifest state to its own WebP")
            else:
                encode(path_for(animation["file"]).with_suffix(".png"))
        encode(original)
    encode(root / "assets/ui/adventure-valley.png")
    encode_mobile_valley()
