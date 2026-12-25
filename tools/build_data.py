#!/usr/bin/env python3
"""يبني ملفات بيانات الموقع (JavaScript) من مكتبة «المسلم» المحلية والأصول المضافة."""
from __future__ import annotations

import datetime as dt
import html
import json
import re
import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
LIB = ROOT.parent
DATA = ROOT / "data"

CATEGORY_NAMES = {
    "00_الفهرس_والمصادر": "الفهرس والمصادر",
    "01_القرآن_الكريم": "القرآن الكريم",
    "02_التفسير": "التفسير",
    "03_السنة_النبوية": "السنة النبوية",
    "04_الفقه_الطهارة_والطعام_والحلال": "الفقه والحلال",
    "05_السيرة_وقصص_الصحابة": "السيرة والصحابة",
    "06_خطب_يوم_الجمعة": "خطب الجمعة",
    "مخطوطات ونواد": "مخطوطات ونوادر",
    "بلغات أخرى": "بلغات أخرى",
    "الفقه": "الفقه والحلال",
    "الحديث": "السنة النبوية",
}

LICENSES = {
    "050201ZaadAlQasim": {
        "label": "CC BY-NC-SA 4.0 — غير تجاري",
        "url": "https://creativecommons.org/licenses/by-nc-sa/4.0/",
    },
    "tafsir_muyassar": {
        "label": "ملك عام (Public Domain Mark 1.0)",
        "url": "http://creativecommons.org/publicdomain/mark/1.0/",
    },
}


def write_js(name: str, var: str, value) -> None:
    DATA.mkdir(parents=True, exist_ok=True)
    text = json.dumps(value, ensure_ascii=False, separators=(",", ":"))
    (DATA / name).write_text(f"window.{var} = {text};\n", encoding="utf-8")
    print(name, round((DATA / name).stat().st_size / 1024), "KB")


def clean_text(text: str) -> str:
    text = html.unescape(text or "")
    text = re.sub(r"<script.*?</script>|<style.*?</style>", " ", text, flags=re.S | re.I)
    text = re.sub(r"<br\s*/?>|</p>|</div>|</li>", "\n", text, flags=re.I)
    text = re.sub(r"<[^>]+>", " ", text)
    text = text.replace("\u200b", "").replace("\ufeff", "")
    text = re.sub(r"[ \t]+", " ", text)
    text = re.sub(r"\n\s*\n+", "\n", text)
    return text.strip()


def parse_info(path: Path) -> dict[str, str]:
    raw = path.read_text(encoding="utf-8", errors="replace")
    labels = ["العنوان", "المؤلف/الناشر", "المؤلف", "الناشر", "التاريخ", "المصدر", "الوصف"]
    pattern = re.compile(r"^\s*(" + "|".join(map(re.escape, labels)) + r")\s*:\s*(.*)$", re.M)
    matches = list(pattern.finditer(raw))
    out: dict[str, str] = {}
    for i, m in enumerate(matches):
        key = m.group(1)
        start = m.end()
        end = matches[i + 1].start() if i + 1 < len(matches) else len(raw)
        val = (m.group(2) + "\n" + raw[start:end]).strip()
        out.setdefault(key, val)
    return {k: clean_text(v) for k, v in out.items()}


def human_size(n: int) -> str:
    if n >= 1 << 30:
        return f"{n / (1 << 30):.2f} GB"
    if n >= 1 << 20:
        return f"{n / (1 << 20):.1f} MB"
    if n >= 1 << 10:
        return f"{n / (1 << 10):.0f} KB"
    return f"{n} B"


def build_quran():
    src = LIB / "01_القرآن_الكريم" / "نص_القرآن_الكريم_بالرسم_العثماني.json"
    q = json.loads(src.read_text(encoding="utf-8"))
    chapters = []
    for c in q["chapters"]:
        chapters.append(
            {
                "id": c["id"],
                "name": c["name_arabic"],
                "name_en": c["name_simple"],
                "place": c["revelation_place"],
                "order": c["revelation_order"],
                "count": c["verses_count"],
                "bismillah": bool(c.get("bismillah_pre")),
                "pages": c.get("pages", []),
                "verses": [{"n": v["number"], "t": v["text"]} for v in c["verses"]],
            }
        )
    write_js("quran.js", "ALMUSLIM_QURAN", {"source": q.get("source", ""), "script": q.get("script", ""), "count": q.get("ayah_count", 6236), "chapters": chapters})
    return q


def build_translations(q):
    meta = {
        "19": {"lang": "en", "title": "الإنجليزية — محمد مارماديوك بيكثال", "short": "English — Pickthall", "dir": "ltr"},
        "234": {"lang": "ur", "title": "الأردية — فتح محمد جالندھری", "short": "اردو — جالندھری", "dir": "rtl"},
        "136": {"lang": "fr", "title": "الفرنسية — مؤسسة المنتدى الإسلامي", "short": "Français — Montada", "dir": "ltr"},
        "134": {"lang": "id", "title": "الإندونيسية — مجمع الملك فهد", "short": "Indonesia — KFSH", "dir": "ltr"},
        "83": {"lang": "es", "title": "الإسبانية — الشيخ عيسى غارسيا", "short": "Español — Isa García", "dir": "ltr"},
    }
    out = {}
    for eid, m in meta.items():
        p = DATA / "translations_raw" / f"{eid}.json"
        if not p.exists():
            print("missing translation", eid)
            continue
        raw = json.loads(p.read_text(encoding="utf-8"))
        chapters = {}
        for c in q["chapters"]:
            arr = raw.get(str(c["id"]), [])
            vals = [clean_text(x) for x in arr]
            # align to verse count (guard against off-by-one)
            vals = vals[: len(c["verses"])]
            chapters[str(c["id"])] = vals
        out[eid] = {**m, "id": eid, "chapters": chapters}
    write_js("translations.js", "ALMUSLIM_TRANSLATIONS", out)
    return out


def build_hadiths():
    src = LIB / "03_السنة_النبوية" / "الموسوعة_الحديثية_HadeethEnc" / "الموسوعة_الحديثية_عربي.json"
    h = json.loads(src.read_text(encoding="utf-8"))
    items = []
    for x in h["hadiths"]:
        items.append(
            {
                "id": x.get("id", ""),
                "title": x.get("title", ""),
                "text": x.get("hadeeth", ""),
                "grade": x.get("grade", ""),
                "attribution": x.get("attribution", ""),
                "explanation": x.get("explanation", ""),
                "hints": x.get("hints") or [],
                "reference": x.get("reference", ""),
                "intro": x.get("hadeeth_intro", ""),
                "meanings": x.get("words_meanings") or [],
                "categoryId": x.get("category_id", ""),
                "category": x.get("category_title", ""),
                "categories": x.get("categories") or [],
            }
        )
    cats = h.get("categories") or []
    # derive categories actually used by hadiths if needed
    used = {}
    for it in items:
        if it["categoryId"]:
            used[it["categoryId"]] = it["category"]
    categories = [{"id": str(c["id"]), "title": c["title"], "count": c.get("count", 0)} for c in cats]
    write_js(
        "hadiths.js",
        "ALMUSLIM_HADITHS",
        {
            "source": h.get("source", ""),
            "count": len(items),
            "categories": categories,
            "usedCategories": [{"id": k, "title": v} for k, v in used.items()],
            "hadiths": items,
        },
    )
    return items


def build_library(q_chapters_count):
    manifest = json.loads((LIB / "00_الفهرس_والمصادر" / "manifest.json").read_text(encoding="utf-8"))
    files = manifest["files"]
    (DATA / "manifest.json").write_text(json.dumps(manifest, ensure_ascii=False), encoding="utf-8")
    shutil.copyfile(LIB / "00_الفهرس_والمصادر" / "manifest.csv", DATA / "manifest.csv")

    collections = []
    seen_folders = set()
    for cat_dir in sorted(p for p in LIB.iterdir() if p.is_dir() and p.name[:2].isdigit() and p.name[:2] != "00"):
        cat_name = CATEGORY_NAMES.get(cat_dir.name, cat_dir.name.replace("_", " "))
        for sub in sorted(p for p in cat_dir.iterdir() if p.is_dir()):
            info_file = sub / "_معلومات_الكتاب.txt"
            if not info_file.exists():
                continue
            seen_folders.add((cat_dir.name, sub.name))
            info = parse_info(info_file)
            prefix = f"{cat_dir.name}/{sub.name}/"
            its = [f for f in files if f.get("rel", "").startswith(prefix)]
            source = info.get("المصدر", "")
            if not source.startswith("http"):
                sid = next((f.get("source", "") for f in its if str(f.get("source", "")).startswith("http")), "")
                source = sid or source
            src_id = ""
            m = re.search(r"archive\.org/details/([^/\s?]+)", source)
            if m:
                src_id = m.group(1)
            lic = LICENSES.get(src_id)
            pdfs = [f for f in its if f["ext"].lower() == ".pdf"]
            mp3s = [f for f in its if f["ext"].lower() == ".mp3"]
            txts = [f for f in its if f["ext"].lower() == ".txt" and f["name"].endswith("_djvu.txt")]
            collections.append(
                {
                    "id": f"{cat_dir.name}/{sub.name}",
                    "kind": "collection",
                    "hosted": False,
                    "title": info.get("العنوان") or sub.name.replace("_", " "),
                    "author": info.get("المؤلف/الناشر") or info.get("المؤلف") or "",
                    "year": info.get("التاريخ", ""),
                    "category": cat_name,
                    "categoryRaw": cat_dir.name,
                    "description": info.get("الوصف", ""),
                    "source": source,
                    "sourceId": src_id,
                    "license": lic["label"] if lic else "نسخة للاستخدام الشخصي — الحقوق لأصحابها",
                    "licenseUrl": lic["url"] if lic else "",
                    "licenseKind": "open" if lic else "personal",
                    "bytes": sum(int(f.get("size", 0)) for f in its),
                    "filesCount": len(its),
                    "pdfCount": len(pdfs),
                    "audioCount": len(mp3s),
                    "textCount": len(txts),
                    "localPath": f"E:\\المسلم\\{cat_dir.name}\\{sub.name}",
                    "files": [
                        {
                            "name": f["name"],
                            "size": int(f.get("size", 0)),
                            "ext": f.get("ext", ""),
                            "sha256": f.get("sha256", ""),
                            "source": f.get("source", ""),
                        }
                        for f in its
                    ],
                }
            )

    # مجلدات بلا ملف معلومات: التلاوة والموسوعة الحديثية
    specials = [
        (
            "01_القرآن_الكريم/تلاوة_ماهر_المعيقلي_مرتل",
            "تلاوة القرآن الكريم كاملًا — الشيخ ماهر المعيقلي",
            "الشيخ ماهر المعيقلي",
            "114 ملف MP3 مرتل لكل سور القرآن الكريم.",
            "https://mp3quran.net/ar/maher",
            "01_القرآن_الكريم",
        ),
        (
            "03_السنة_النبوية/الموسوعة_الحديثية_HadeethEnc",
            "الموسوعة الحديثية — HadeethEnc",
            "HadeethEnc.com",
            "3,574 حديثًا فريدًا بالعربية مع التخريج ودرجة الحديث والشرح، وملفات موضوعية إضافية.",
            "https://hadeethenc.com/ar/",
            "03_السنة_النبوية",
        ),
        (
            "06_خطب_يوم_الجمعة/خطب_الحرمين_الصوتية",
            "خطب الحرمين الشريفين الصوتية",
            "أئمة الحرمين الشريفين",
            "24 خطبة جمعة حديثة من المسجد الحرام والمسجد النبوي مع فهرس بالتواريخ والأئمة والمصدر.",
            "https://haramain.info/library/?k=khutbah-friday",
            "06_خطب_يوم_الجمعة",
        ),
    ]
    for folder, title, author, desc, source, cat_raw in specials:
        prefix = folder + "/"
        its = [f for f in files if f.get("rel", "").startswith(prefix)]
        cat_name = CATEGORY_NAMES.get(cat_raw, cat_raw)
        collections.append(
            {
                "id": folder.replace("/", "__"),
                "kind": "collection",
                "hosted": False,
                "title": title,
                "author": author,
                "year": "",
                "category": cat_name,
                "categoryRaw": cat_raw,
                "description": desc,
                "source": source,
                "sourceId": "",
                "license": "حسب شروط المصدر مع الإسناد",
                "licenseUrl": "",
                "licenseKind": "source",
                "bytes": sum(int(f.get("size", 0)) for f in its),
                "filesCount": len(its),
                "pdfCount": sum(1 for f in its if f["ext"].lower() == ".pdf"),
                "audioCount": sum(1 for f in its if f["ext"].lower() == ".mp3"),
                "textCount": sum(1 for f in its if f["ext"].lower() in (".json", ".md", ".txt")),
                "localPath": "E:\\المسلم\\" + folder.replace("/", "\\"),
                "files": [
                    {"name": f["name"], "size": int(f.get("size", 0)), "ext": f.get("ext", ""), "sha256": f.get("sha256", ""), "source": f.get("source", "")}
                    for f in its
                ],
            }
        )
        seen_folders.add(tuple(folder.split("/", 1)))

    # موارد رقمية في جذر الأقسام
    loose_files = [f for f in files if f.get("rel", "").count("/") == 1 and f.get("ext", "").lower() in (".json", ".txt", ".md", ".csv")]
    resources = []
    for f in loose_files:
        if f["cat"] == "00_الفهرس_والمصادر":
            continue
        resources.append(
            {
                "name": f["name"],
                "category": CATEGORY_NAMES.get(f["cat"], f["cat"]),
                "size": int(f.get("size", 0)),
                "ext": f.get("ext", ""),
                "sha256": f.get("sha256", ""),
                "source": f.get("source", ""),
                "path": f.get("rel", ""),
            }
        )

    # الكتب المضافة المستضافة في المستودع
    open_path = DATA / "open_books.json"
    open_books = []
    if open_path.exists():
        for b in json.loads(open_path.read_text(encoding="utf-8")):
            cat = b.get("category", "")
            if cat == "بلغات أخرى":
                cat_name = "بلغات أخرى"
            else:
                cat_name = CATEGORY_NAMES.get(cat, cat)
            open_books.append(
                {
                    **b,
                    "kind": "open",
                    "hosted": True,
                    "category": cat_name,
                    "categoryRaw": "open",
                    "pdfCount": 1 if b.get("file", "").lower().endswith(".pdf") else 0,
                    "filesCount": 1,
                    "localPath": "الموقع/" + b.get("file", ""),
                    "licenseKind": "open",
                }
            )
    # التفسير الميسر: نسخة الملك العام تُرفع كأصل إصدار (أكبر من حد Git العادي)
    tafsir_pdf = LIB / "02_التفسير" / "التفسير_الميسر" / "tafsir_muyassar.pdf"
    if tafsir_pdf.exists():
        import hashlib

        h = hashlib.sha256()
        with tafsir_pdf.open("rb") as f:
            for chunk in iter(lambda: f.read(1024 * 1024), b""):
                h.update(chunk)
        open_books.append(
            {
                "slug": "tafsir-al-muyassar",
                "title": "التفسير الميسر (نسخة كاملة عالية الجودة)",
                "author": "مجموعة من العلماء — مجمع الملك فهد",
                "year": "",
                "category": "التفسير",
                "categoryRaw": "open",
                "kind": "open",
                "hosted": True,
                "note": "التفسير الميسر كاملًا بملف PDF واحد عالي الجودة، متاح ضمن إصدار المستودع لأنه يتجاوز حد Git العادي.",
                "file": "https://github.com/rzaeen/AlMuslim/releases/download/library-v1/tafsir-al-muyassar.pdf",
                "size": tafsir_pdf.stat().st_size,
                "sha256": h.hexdigest(),
                "source": "https://archive.org/details/tafsir_muyassar",
                "sourceLabel": "Internet Archive",
                "license": "ملك عام (Public Domain Mark 1.0)",
                "licenseUrl": "http://creativecommons.org/publicdomain/mark/1.0/",
                "licenseKind": "open",
                "language": "ar",
                "filesCount": 1,
                "pdfCount": 1,
                "localPath": "E:\\المسلم\\02_التفسير\\التفسير_الميسر\\tafsir_muyassar.pdf",
            }
        )

    items = collections + open_books
    cat_counts: dict[str, dict] = {}
    for it in items:
        c = cat_counts.setdefault(it["category"], {"name": it["category"], "count": 0, "bytes": 0, "open": 0})
        c["count"] += 1
        c["bytes"] += int(it.get("bytes") or it.get("size") or 0)
        c["open"] += 1 if it.get("hosted") else 0

    payload = {
        "generatedAt": dt.datetime.now().strftime("%Y-%m-%d"),
        "totalFiles": manifest.get("file_count", len(files)),
        "totalBytes": manifest.get("total_bytes", 0),
        "collectionCount": len(collections),
        "hostedCount": len(open_books),
        "categories": list(cat_counts.values()),
        "items": items,
        "resources": resources,
        "manifest": {"csv": "data/manifest.csv", "json": "data/manifest.json"},
    }
    write_js("library.js", "ALMUSLIM_LIBRARY", payload)
    return payload


def build_khutbah():
    manifest = json.loads((LIB / "00_الفهرس_والمصادر" / "manifest.json").read_text(encoding="utf-8"))
    by_name = {}
    for f in manifest["files"]:
        by_name.setdefault(f["name"], f)
    audio = []
    p = LIB / "06_خطب_يوم_الجمعة" / "خطب_الحرمين_الصوتية" / "فهرس_الخطب_الصوتية.md"
    if p.exists():
        for line in p.read_text(encoding="utf-8").splitlines():
            if not line.startswith("|"):
                continue
            cells = [c.strip() for c in line.strip().strip("|").split("|")]
            if len(cells) < 6 or not cells[0].isdigit():
                continue
            num, date, mosque, imam, file_cell, source_id = cells[:6]
            fname = file_cell.strip("`")
            info = by_name.get(fname, {})
            audio.append(
                {
                    "num": int(num),
                    "date": date,
                    "mosque": mosque,
                    "imam": imam,
                    "file": fname,
                    "sourceId": source_id,
                    "size": int(info.get("size", 0)),
                    "localPath": f"E:\\المسلم\\06_خطب_يوم_الجمعة\\خطب_الحرمين_الصوتية\\{fname}",
                }
            )
    written = []
    for f in manifest["files"]:
        if f["cat"] == "06_خطب_يوم_الجمعة" and f["name"].lower().endswith(".pdf") and "خطب_الجمعة_الحرم_المدني_1435" in f.get("rel", ""):
            written.append({"name": f["name"], "size": int(f.get("size", 0)), "sha256": f.get("sha256", ""), "source": f.get("source", ""), "localPath": "E:\\المسلم\\" + f["rel"].replace("/", "\\")})
    written.sort(key=lambda x: x["name"])
    write_js(
        "khutbah.js",
        "ALMUSLIM_KHUTBAH",
        {
            "source": "https://haramain.info/library/?k=khutbah-friday",
            "audio": audio,
            "written": written,
            "writtenSource": "https://archive.org/details/1435----pdf---alharam---alnabawy-----khotb----algom3ah_562",
        },
    )
    return audio, written


def build_daily(q, hadiths, library):
    picks = ["1:5", "1:6", "2:152", "2:186", "3:8", "3:159", "3:200", "4:58", "4:86", "7:199", "9:129", "12:87", "13:28", "14:7", "16:90", "17:9", "25:74", "31:17", "39:53", "40:60", "41:34", "42:11", "49:13", "55:13", "65:2", "65:3", "93:4", "94:5", "94:6", "97:5", "103:3", "112:1"]
    ayahs = []
    lookup = {}
    for c in q["chapters"]:
        for v in c["verses"]:
            lookup[v["number"]] = (c, v["text"])
    for num in picks:
        if num in lookup:
            c, text = lookup[num]
            if len(text) <= 150:
                ayahs.append({"ref": num, "surah": c["name_arabic"], "text": text})
    h_picks = hadiths[:: max(1, len(hadiths) // 24)][:24]
    hs = [{"id": h["id"], "title": h["title"], "text": h["text"], "grade": h["grade"], "category": h["category"], "explanation": h["explanation"]} for h in h_picks]
    write_js(
        "daily.js",
        "ALMUSLIM_DAILY",
        {
            "ayahs": ayahs,
            "hadiths": hs,
            "stats": {
                "ayahCount": q.get("ayah_count", 6236),
                "surahCount": len(q["chapters"]),
                "hadithCount": len(hadiths),
                "collectionCount": library["collectionCount"],
                "fileCount": library["totalFiles"],
                "totalBytes": library["totalBytes"],
                "hostedCount": library["hostedCount"],
                "generatedAt": library["generatedAt"],
            },
        },
    )


def main():
    DATA.mkdir(exist_ok=True)
    q = build_quran()
    build_translations(q)
    hadiths = build_hadiths()
    library = build_library(len(q["chapters"]))
    build_khutbah()
    build_daily(q, hadiths, library)
    print("DATA DONE")


if __name__ == "__main__":
    main()
