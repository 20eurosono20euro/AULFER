#!/usr/bin/env python3
"""Genera le foto web (WebP) dal materiale verificato e le aggancia al dataset.

Sorgenti: research/photos/PHOTOS.json (foto Commons verificate) e
research/photos/raw/<slug>.jpg. Output: public/photos/<id>-1200.webp e <id>-640.webp,
piu i campi photo nei record di data/venues.json.
"""
from __future__ import annotations

import json
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
PHOTOS = ROOT / "research" / "photos" / "PHOTOS.json"
RAW = ROOT / "research" / "photos" / "raw"
OUT = ROOT / "public" / "photos"
DATASET = ROOT / "data" / "venues.json"

ALIASES = {
    "santa-maria-consolazione": "complessi-santa-maria",
    "duomo-ferrara": "duomo",
    "stazione-ferrara": "stazione",
}

CAPTIONS = {
    "biblioteca-architettura": "Interno di Palazzo Tassoni Estense, sede della Biblioteca di Architettura (ingresso da via Quartieri 8).",
    "dipartimento-architettura": "Palazzo Tassoni Estense in via della Ghiara 36, sede del Dipartimento di Architettura.",
    "biblioteca-chimico-biologica": "L'ex chiesa di Santa Maria delle Grazie, sede della Biblioteca Chimico-Biologica in piazzetta Sgarbi 2.",
    "biblioteca-economia": "Palazzo Bevilacqua Costabili in via Voltapaletto 11, sede della Biblioteca di Economia e Management.",
    "dipartimento-economia": "Palazzo Bevilacqua Costabili in via Voltapaletto 11, sede del Dipartimento di Economia e Management.",
    "biblioteca-giurisprudenza": "Palazzo Trotti-Mosti in corso Ercole I d'Este, sede della Biblioteca di Giurisprudenza.",
    "dipartimento-giurisprudenza": "Prospetto di Palazzo Trotti Mosti su corso Ercole I d'Este, sede del Dipartimento di Giurisprudenza.",
    "biblioteca-lettere": "Palazzo Tassoni Mirogli in via Savonarola 27, sede della Biblioteca di Lettere e Filosofia.",
    "santa-maria-consolazione": "Facciata della chiesa di Santa Maria della Consolazione, in via Mortara 94.",
    "darsena-city": "La residenza universitaria Darsena City, in via Darsena 73.",
    "duomo-ferrara": "La facciata del Duomo di Ferrara, cattedrale di San Giorgio.",
    "castello-estense": "Il Castello Estense, nel centro storico di Ferrara.",
    "stazione-ferrara": "L'edificio della stazione ferroviaria di Ferrara.",
}

WIDTHS = (1200, 640)


def variant(img: Image.Image, width: int, path: Path) -> None:
    ratio = width / img.width
    size = (width, max(1, round(img.height * ratio)))
    img.resize(size, Image.LANCZOS).save(path, "WEBP", quality=78, method=6)


def main() -> None:
    photos = json.loads(PHOTOS.read_text(encoding="utf-8"))
    records = photos["photos"] if isinstance(photos, dict) else photos
    dataset = json.loads(DATASET.read_text(encoding="utf-8"))
    known = {v["id"] for v in dataset["venues"]} | {p["id"] for p in dataset["pois"]}
    OUT.mkdir(parents=True, exist_ok=True)

    built: dict[str, dict] = {}
    log: list[str] = []
    for record in records:
        slug = record["venueSlug"]
        target_id = ALIASES.get(slug, slug)
        if target_id not in known:
            log.append(f"SCARTATA {slug}: nessuna sede con id {target_id}")
            continue
        source = RAW / f"{slug}.jpg"
        if not source.exists():
            log.append(f"MANCANTE {slug}")
            continue
        caption = CAPTIONS.get(slug)
        if not caption:
            raise SystemExit(f"didascalia mancante per {slug}")
        with Image.open(source) as img:
            img = img.convert("RGB")
            for width in WIDTHS:
                variant(img, width, OUT / f"{target_id}-{width}.webp")
            size = img.size
        built[target_id] = {
            "src": f"/photos/{target_id}-1200.webp",
            "thumb": f"/photos/{target_id}-640.webp",
            "width": size[0],
            "height": size[1],
            "author": record["author"],
            "license": record["license"],
            "licenseUrl": record["licenseUrl"],
            "sourceUrl": record["pageUrl"],
            "title": record["commonsTitle"],
            "caption": caption,
            "credit": f"{record['author']} — {record['license']}",
            "changes": "Ridimensionata e convertita in WebP per il web.",
        }
        log.append(f"OK {target_id} {size[0]}x{size[1]}")

    attached = 0
    for venue in dataset["venues"]:
        photo = built.get(venue["id"])
        if photo:
            venue["photo"] = photo
            attached += 1
    for poi in dataset["pois"]:
        poi["photo"] = built.get(poi["id"])

    dataset["meta"]["photoCount"] = len(built)
    DATASET.write_text(json.dumps(dataset, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print("\n".join(sorted(log)))
    print(f"allegate {attached} foto a {len(dataset['venues'])} sedi; foto totali {len(built)}")


if __name__ == "__main__":
    main()