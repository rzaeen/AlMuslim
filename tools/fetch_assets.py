#!/usr/bin/env python3
"""جلب الأصول المفتوحة/العامة الملك والترجمات والخطوط إلى مستودع الموقع.

يعيد التشغيل بأمان: يتخطى أي ملف موجود بالحجم الصحيح.
"""
from __future__ import annotations

import concurrent.futures
import hashlib
import json
import shutil
import sys
import time
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
LIB = ROOT.parent
UA = {"User-Agent": "AlMuslim-Library/1.0 (https://github.com/rzaeen/AlMuslim)"}


def get(url: str, timeout: int = 90) -> bytes:
    last = None
    for attempt in range(4):
        try:
            req = urllib.request.Request(url, headers=UA)
            with urllib.request.urlopen(req, timeout=timeout) as r:
                return r.read()
        except Exception as exc:  # noqa: BLE001
            last = exc
            time.sleep(1.5 * (attempt + 1))
    raise RuntimeError(f"failed {url}: {last}")


def download(url: str, dest: Path, min_size: int = 100, timeout: int = 240) -> None:
    dest.parent.mkdir(parents=True, exist_ok=True)
    if dest.exists() and dest.stat().st_size > min_size:
        print("skip", dest.relative_to(ROOT), dest.stat().st_size)
        return
    tmp = dest.with_suffix(dest.suffix + ".part")
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=timeout) as r, tmp.open("wb") as f:
        shutil.copyfileobj(r, f, 1024 * 128)
    if tmp.stat().st_size <= min_size:
        tmp.unlink(missing_ok=True)
        raise RuntimeError(f"too small: {url}")
    tmp.replace(dest)
    print("ok", dest.relative_to(ROOT), dest.stat().st_size)


def sha256(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(1024 * 1024), b""):
            h.update(chunk)
    return h.hexdigest()


ARCHIVE_BOOKS = [
    {
        "id": "kcajs_rar_ms150",
        "slug": "ihya-ulum-al-din-ms150",
        "title": "إحياء علوم الدين (مخطوط 1689م)",
        "author": "أبو حامد الغزالي (ت 505هـ)",
        "year": "1689م",
        "category": "مخطوطات ونوادر",
        "note": "مختارات من ربع المهلكات بخط نسخي أنيق، من مجموعة مكتبة هربرت كاتز للمخطوطات النادرة بجامعة بنسلفانيا (CAJS Rar Ms 150).",
    },
    {
        "id": "kcajs_rar_ms126",
        "slug": "al-shifa-qadi-iyad-ms126",
        "title": "الشفا بتعريف حقوق المصطفى (مخطوط 1428م)",
        "author": "القاضي عياض (ت 544هـ)",
        "year": "1428م",
        "category": "مخطوطات ونوادر",
        "note": "نسخة مخطوطة نادرة تصف سيرة النبي ﷺ وشمائله ومعجزاته بتفصيل (CAJS Rar Ms 126).",
    },
    {
        "id": "mscodex44",
        "slug": "dalail-al-khayrat-ms44",
        "title": "دلائل الخيرات (مخطوط 1810م)",
        "author": "محمد بن سليمان الجزولي (ت 870هـ)",
        "year": "1810م",
        "category": "مخطوطات ونوادر",
        "note": "مجموعة أذكار وصلوات على النبي ﷺ في ستين قسمًا، من مكتبة الكتب النادرة والمخطوطات بجامعة بنسلفانيا (Ms. Codex 44).",
    },
    {
        "id": "harris_073",
        "slug": "mashariq-al-anwar-harris73",
        "title": "مشارق الأنوار القدسية (مخطوط 1852م)",
        "author": "عبد الوهاب الشعراني (ت 973هـ)",
        "year": "1852م",
        "category": "مخطوطات ونوادر",
        "note": "الجزء الأول من كتاب العهود المحمدية في التصوف والحياة الدينية، من مجموعة رندل هاريس بمكتبة هافرفورد (Rendel Harris 73).",
    },
    {
        "id": "Minhaj-al-thalibin-Al-nawawi",
        "slug": "minhaj-al-talibin-nawawi",
        "title": "منهاج الطالبين وعمدة المفتين",
        "author": "الإمام يحيى النووي (ت 676هـ)",
        "year": "",
        "category": "الفقه",
        "note": "متن فقهي شافعي معتمد، نسخة مصوّرة عالية الجودة.",
    },
    {
        "id": "Irshad-Sari-1859",
        "slug": "irshad-al-sari-qastallani-1859",
        "title": "إرشاد الساري لشرح صحيح البخاري (طبعة 1859م)",
        "author": "شهاب الدين القسطلاني (ت 923هـ)",
        "year": "1859م",
        "category": "الحديث",
        "note": "طبعة مطبعة دار الطباعة المصرية سنة 1859م، نسخة تاريخية نادرة من شرح صحيح البخاري.",
    },
]

GUTENBERG = [
    (16955, "Three Translations of the Koran (Al-Qur'an) Side by Side", "Abdullah Yusuf Ali, Marmaduke Pickthall, George Sale", "ثلاث ترجمات إنجليزية لمعاني القرآن الكريم جنبًا إلى جنب، مع مقدمة وفهرس."),
    (7440, "The Koran (Al-Qur'an)", "George Sale", "ترجمة جورج سيل الكلاسيكية لمعاني القرآن الكريم إلى الإنجليزية (1734م)."),
    (58977, "The Confessions of Al Ghazzali", "Abu Hamid al-Ghazali", "المنقذ من الضلال للإمام الغزالي مترجمًا إلى الإنجليزية."),
    (66960, "The Preaching of Islam", "Sir Thomas Walker Arnold", "تاريخ نشر الدعوة الإسلامية، دراسة تاريخية كلاسيكية بالإنجليزية."),
    (61526, "A Dictionary of Islam", "Thomas Patrick Hughes", "قاموس إنجليزي موسّع للمصطلحات والأعلام الإسلامية."),
    (20660, "The Faith of Islam", "Edward Sell", "مدخل إنجليزي كلاسيكي إلى عقائد الإسلام وأركانه."),
    (16831, "The Improvement of Human Reason (Hayy ibn Yaqzan)", "Ibn Tufayl", "حي بن يقظان لابن طفيل مترجمًا إلى الإنجليزية."),
]

TRANSLATIONS = {
    19: {"lang": "en", "title": "الإنجليزية — محمد مارماديوك بيكثال", "short": "English — Pickthall", "dir": "ltr"},
    234: {"lang": "ur", "title": "الأردية — فتح محمد جالندھری", "short": "اردو — جالندھری", "dir": "rtl"},
    136: {"lang": "fr", "title": "الفرنسية — مؤسسة المنتدى الإسلامي", "short": "Français — Montada", "dir": "ltr"},
    134: {"lang": "id", "title": "الإندونيسية — مجمع الملك فهد", "short": "Indonesia — KFSH", "dir": "ltr"},
    83: {"lang": "es", "title": "الإسبانية — الشيخ عيسى غارسيا", "short": "Español — Isa García", "dir": "ltr"},
}

FONTS = {
    "amiri-400.woff2": "https://cdn.jsdelivr.net/npm/@fontsource/amiri/files/amiri-arabic-400-normal.woff2",
    "amiri-700.woff2": "https://cdn.jsdelivr.net/npm/@fontsource/amiri/files/amiri-arabic-700-normal.woff2",
    "plex-arabic-400.woff2": "https://cdn.jsdelivr.net/npm/@fontsource/ibm-plex-sans-arabic/files/ibm-plex-sans-arabic-arabic-400-normal.woff2",
    "plex-arabic-500.woff2": "https://cdn.jsdelivr.net/npm/@fontsource/ibm-plex-sans-arabic/files/ibm-plex-sans-arabic-arabic-500-normal.woff2",
    "plex-arabic-600.woff2": "https://cdn.jsdelivr.net/npm/@fontsource/ibm-plex-sans-arabic/files/ibm-plex-sans-arabic-arabic-600-normal.woff2",
    "plex-arabic-700.woff2": "https://cdn.jsdelivr.net/npm/@fontsource/ibm-plex-sans-arabic/files/ibm-plex-sans-arabic-arabic-700-normal.woff2",
    "plex-latin-400.woff2": "https://cdn.jsdelivr.net/npm/@fontsource/ibm-plex-sans-arabic/files/ibm-plex-sans-arabic-latin-400-normal.woff2",
    "plex-latin-600.woff2": "https://cdn.jsdelivr.net/npm/@fontsource/ibm-plex-sans-arabic/files/ibm-plex-sans-arabic-latin-600-normal.woff2",
}


def fetch_archive(book: dict) -> dict:
    meta = json.loads(get(f"https://archive.org/metadata/{book['id']}", timeout=60))
    md = meta.get("metadata", {})
    lic = md.get("licenseurl", "")
    if not any(x in lic for x in ("publicdomain", "public/domain", "zero")):
        raise RuntimeError(f"license not open enough for {book['id']}: {lic}")
    pdfs = [f for f in meta.get("files", []) if f.get("name", "").lower().endswith(".pdf")]
    if not pdfs:
        raise RuntimeError("no pdf for " + book["id"])
    pdfs.sort(key=lambda f: int(f.get("size", 0)))
    chosen = pdfs[0]
    name = urllib.parse.quote(chosen["name"])
    url = f"https://archive.org/download/{book['id']}/{name}"
    dest = ROOT / "library" / "open" / f"{book['slug']}.pdf"
    download(url, dest, min_size=500_000, timeout=300)
    return {
        "slug": book["slug"],
        "title": book["title"],
        "author": book["author"],
        "year": book["year"],
        "category": book["category"],
        "note": book["note"],
        "file": dest.relative_to(ROOT).as_posix(),
        "size": dest.stat().st_size,
        "sha256": sha256(dest),
        "source": f"https://archive.org/details/{book['id']}",
        "source_label": "Internet Archive",
        "license": "ملك عام (Public Domain Mark 1.0)",
        "license_url": lic,
        "language": "ar",
    }


def fetch_gutenberg(item: tuple[int, str, str, str]) -> dict:
    gid, title, author, note = item
    dest = ROOT / "library" / "intl" / "en" / f"pg{gid}.epub"
    download(f"https://www.gutenberg.org/ebooks/{gid}.epub3.images", dest, min_size=20_000, timeout=120)
    return {
        "slug": f"pg{gid}",
        "title": title,
        "author": author,
        "year": "",
        "category": "بلغات أخرى",
        "note": note,
        "file": dest.relative_to(ROOT).as_posix(),
        "size": dest.stat().st_size,
        "sha256": sha256(dest),
        "source": f"https://www.gutenberg.org/ebooks/{gid}",
        "source_label": "Project Gutenberg",
        "license": "ملك عام في الولايات المتحدة (Project Gutenberg)",
        "license_url": "https://www.gutenberg.org/policy/license.html",
        "language": "en",
    }


def fetch_translation(eid: int) -> tuple[int, dict[int, list[str]]]:
    out: dict[int, list[str]] = {}
    for ch in range(1, 115):
        raw = json.loads(get(f"https://api.quran.com/api/v4/quran/translations/{eid}?chapter_number={ch}", timeout=45))
        out[ch] = [t.get("text", "") for t in raw.get("translations", [])]
    return eid, out


def main() -> int:
    (ROOT / "data" / "translations_raw").mkdir(parents=True, exist_ok=True)
    for name, url in FONTS.items():
        dest = ROOT / "assets" / "fonts" / name
        try:
            download(url, dest, min_size=5_000, timeout=60)
        except Exception as exc:  # noqa: BLE001
            print("font fail", name, exc)

    with concurrent.futures.ThreadPoolExecutor(max_workers=3) as ex:
        futures = [ex.submit(fetch_archive, b) for b in ARCHIVE_BOOKS]
        futures += [ex.submit(fetch_gutenberg, g) for g in GUTENBERG]
        results = []
        for fut in concurrent.futures.as_completed(futures):
            try:
                results.append(fut.result())
            except Exception as exc:  # noqa: BLE001
                print("ERROR", exc)
    books = sorted(results, key=lambda b: (b["category"], b["title"]))
    (ROOT / "data" / "open_books.json").write_text(json.dumps(books, ensure_ascii=False, indent=2), encoding="utf-8")

    # نسخة زاد المستقنع المرخّصة CC BY-NC-SA 4.0 من المكتبة المحلية.
    src = next((LIB / "04_الفقه_الطهارة_والطعام_والحلال" / "زاد_المستقنع").glob("*.pdf"), None)
    if src:
        dest = ROOT / "library" / "open" / "zad-al-mustaqni-qasim.pdf"
        if not dest.exists():
            dest.parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(src, dest)
            print("copied zad", dest.stat().st_size)
        zad = {
            "slug": "zad-al-mustaqni-qasim",
            "title": "زاد المستقنع في اختصار المقنع (تحقيق عبد المحسن القاسم)",
            "author": "الحجاوي (ت 968هـ)",
            "year": "",
            "category": "الفقه",
            "note": "متن فقهي حنبلي مختصر، نسخة مرخّصة بمشاع إبداعي غير تجاري وبالمثل 4.0.",
            "file": dest.relative_to(ROOT).as_posix(),
            "size": dest.stat().st_size,
            "sha256": sha256(dest),
            "source": "https://archive.org/details/050201ZaadAlQasim",
            "source_label": "Internet Archive",
            "license": "مشاع إبداعي: نسب المصنف — غير تجاري — بالمثل 4.0 (CC BY-NC-SA 4.0)",
            "license_url": "https://creativecommons.org/licenses/by-nc-sa/4.0/",
            "language": "ar",
        }
        books = json.loads((ROOT / "data" / "open_books.json").read_text(encoding="utf-8"))
        books = [b for b in books if b["slug"] != "zad-al-mustaqni-qasim"] + [zad]
        (ROOT / "data" / "open_books.json").write_text(json.dumps(books, ensure_ascii=False, indent=2), encoding="utf-8")

    with concurrent.futures.ThreadPoolExecutor(max_workers=5) as ex:
        futs = {ex.submit(fetch_translation, eid): eid for eid in TRANSLATIONS}
        for fut in concurrent.futures.as_completed(futs):
            eid = futs[fut]
            try:
                _, data = fut.result()
                p = ROOT / "data" / "translations_raw" / f"{eid}.json"
                p.write_text(json.dumps(data, ensure_ascii=False), encoding="utf-8")
                print("translation ok", eid, p.stat().st_size)
            except Exception as exc:  # noqa: BLE001
                print("translation fail", eid, exc)
    print("DONE")
    return 0


if __name__ == "__main__":
    sys.exit(main())
