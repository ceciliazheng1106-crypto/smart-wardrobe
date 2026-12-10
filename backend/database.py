import base64
import json
import os
import sqlite3
import uuid
from datetime import datetime
from pathlib import Path
from typing import Any, Dict, List, Optional

BASE_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = BASE_DIR / "data"
UPLOADS_DIR = DATA_DIR / "uploads"
ITEMS_DIR = UPLOADS_DIR / "items"
MODELS_DIR = UPLOADS_DIR / "models"
OUTFITS_DIR = UPLOADS_DIR / "outfits"
DB_PATH = DATA_DIR / "wardrobe.db"


def ensure_dirs() -> None:
    for d in (DATA_DIR, UPLOADS_DIR, ITEMS_DIR, MODELS_DIR, OUTFITS_DIR):
        d.mkdir(parents=True, exist_ok=True)


def get_conn() -> sqlite3.Connection:
    ensure_dirs()
    conn = sqlite3.connect(str(DB_PATH))
    conn.row_factory = sqlite3.Row
    return conn


def init_db() -> None:
    conn = get_conn()
    try:
        cur = conn.cursor()
        cur.execute(
            """
            CREATE TABLE IF NOT EXISTS items (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                category TEXT NOT NULL,
                color_name TEXT DEFAULT '',
                color_hex TEXT DEFAULT '#D8CFC4',
                seasons TEXT DEFAULT '["春","秋"]',
                brand TEXT DEFAULT '',
                source_url TEXT DEFAULT '',
                notes TEXT DEFAULT '',
                image_url TEXT NOT NULL,
                original_image_url TEXT DEFAULT '',
                is_demo INTEGER DEFAULT 0,
                favorite INTEGER DEFAULT 0,
                wear_count INTEGER DEFAULT 0,
                created_at TEXT NOT NULL
            )
            """
        )
        cur.execute(
            """
            CREATE TABLE IF NOT EXISTS models (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                image_url TEXT NOT NULL,
                is_builtin INTEGER DEFAULT 0,
                is_active INTEGER DEFAULT 0,
                height_cm INTEGER DEFAULT 165,
                created_at TEXT NOT NULL
            )
            """
        )
        cur.execute(
            """
            CREATE TABLE IF NOT EXISTS outfits (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                occasion TEXT DEFAULT '日常通勤',
                season TEXT DEFAULT '春秋',
                model_id TEXT DEFAULT '',
                layers_json TEXT NOT NULL,
                preview_url TEXT DEFAULT '',
                ai_tryon_url TEXT DEFAULT '',
                worn_date TEXT DEFAULT '',
                notes TEXT DEFAULT '',
                created_at TEXT NOT NULL
            )
            """
        )
        cur.execute(
            """
            CREATE TABLE IF NOT EXISTS settings (
                key TEXT PRIMARY KEY,
                value TEXT NOT NULL
            )
            """
        )
        conn.commit()
    finally:
        conn.close()


def save_data_url_image(data_url: str, folder: Path, prefix: str = "img") -> str:
    """Decode a base64 data URL (png/jpeg/webp/svg+xml) and save to disk. Return relative URL."""
    ensure_dirs()
    if not data_url:
        raise ValueError("Empty image data")

    # Allow already-saved relative paths or SVG URLs
    if data_url.startswith("/uploads/") or data_url.startswith("data:image/svg+xml"):
        if data_url.startswith("/uploads/"):
            return data_url

    ext = "png"
    raw_bytes: bytes

    if data_url.startswith("data:"):
        header, _, payload = data_url.partition(",")
        mime = header.split(";")[0].replace("data:", "").strip().lower()
        if "jpeg" in mime or "jpg" in mime:
            ext = "jpg"
        elif "webp" in mime:
            ext = "webp"
        elif "svg" in mime:
            ext = "svg"
        else:
            ext = "png"

        if ";base64" in header:
            raw_bytes = base64.b64decode(payload)
        else:
            from urllib.parse import unquote
            raw_bytes = unquote(payload).encode("utf-8")
    else:
        raw_bytes = base64.b64decode(data_url)

    filename = f"{prefix}_{uuid.uuid4().hex[:12]}.{ext}"
    target = folder / filename
    target.write_bytes(raw_bytes)
    rel_folder = folder.relative_to(UPLOADS_DIR).as_posix()
    return f"/uploads/{rel_folder}/{filename}"


def delete_upload_if_local(image_url: str) -> None:
    if not image_url or not image_url.startswith("/uploads/"):
        return
    rel = image_url.replace("/uploads/", "", 1)
    path = (UPLOADS_DIR / rel).resolve()
    try:
        if str(path).startswith(str(UPLOADS_DIR.resolve())) and path.exists():
            path.unlink()
    except OSError:
        pass


# -------------------- ITEMS CRUD --------------------

def _row_to_item(row: sqlite3.Row) -> Dict[str, Any]:
    d = dict(row)
    try:
        d["seasons"] = json.loads(d.get("seasons") or "[]")
    except Exception:
        d["seasons"] = []
    d["is_demo"] = bool(d.get("is_demo", 0))
    d["favorite"] = bool(d.get("favorite", 0))
    return d


def list_items(
    category: Optional[str] = None,
    season: Optional[str] = None,
    color: Optional[str] = None,
    search: Optional[str] = None,
) -> List[Dict[str, Any]]:
    conn = get_conn()
    try:
        rows = conn.execute(
            "SELECT * FROM items ORDER BY favorite DESC, created_at DESC"
        ).fetchall()
        items = [_row_to_item(r) for r in rows]
        if category and category != "all":
            items = [i for i in items if i["category"] == category]
        if season and season != "all":
            items = [i for i in items if season in i["seasons"]]
        if color and color != "all":
            items = [i for i in items if i["color_name"] == color]
        if search:
            q = search.strip().lower()
            items = [
                i
                for i in items
                if q in i["name"].lower()
                or q in i["brand"].lower()
                or q in i["notes"].lower()
                or q in i["color_name"].lower()
            ]
        return items
    finally:
        conn.close()


def create_item(data: Dict[str, Any]) -> Dict[str, Any]:
    item_id = uuid.uuid4().hex[:12]
    now = datetime.now().isoformat(timespec="seconds")

    image_url = save_data_url_image(data["image_data"], ITEMS_DIR, prefix="item")
    original_url = ""
    if data.get("original_image_data"):
        original_url = save_data_url_image(
            data["original_image_data"], ITEMS_DIR, prefix="orig"
        )

    seasons = data.get("seasons") or ["春", "秋"]
    if isinstance(seasons, str):
        seasons = [s.strip() for s in seasons.split(",") if s.strip()]

    conn = get_conn()
    try:
        conn.execute(
            """
            INSERT INTO items (
                id, name, category, color_name, color_hex, seasons,
                brand, source_url, notes, image_url, original_image_url,
                is_demo, favorite, wear_count, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                item_id,
                data.get("name", "未命名单品").strip() or "未命名单品",
                data.get("category", "top"),
                data.get("color_name", "米白"),
                data.get("color_hex", "#EAE4DC"),
                json.dumps(seasons, ensure_ascii=False),
                data.get("brand", ""),
                data.get("source_url", ""),
                data.get("notes", ""),
                image_url,
                original_url,
                1 if data.get("is_demo") else 0,
                1 if data.get("favorite") else 0,
                0,
                now,
            ),
        )
        conn.commit()
        row = conn.execute("SELECT * FROM items WHERE id = ?", (item_id,)).fetchone()
        return _row_to_item(row)
    finally:
        conn.close()


def update_item(item_id: str, data: Dict[str, Any]) -> Optional[Dict[str, Any]]:
    conn = get_conn()
    try:
        existing = conn.execute("SELECT * FROM items WHERE id = ?", (item_id,)).fetchone()
        if not existing:
            return None

        fields = []
        values: List[Any] = []

        for key in ("name", "category", "color_name", "color_hex", "brand", "source_url", "notes"):
            if key in data and data[key] is not None:
                fields.append(f"{key} = ?")
                values.append(data[key])

        if "seasons" in data and data["seasons"] is not None:
            fields.append("seasons = ?")
            values.append(json.dumps(data["seasons"], ensure_ascii=False))

        if "favorite" in data and data["favorite"] is not None:
            fields.append("favorite = ?")
            values.append(1 if data["favorite"] else 0)

        if "wear_count" in data and data["wear_count"] is not None:
            fields.append("wear_count = ?")
            values.append(int(data["wear_count"]))

        if data.get("image_data"):
            new_url = save_data_url_image(data["image_data"], ITEMS_DIR, prefix="item")
            delete_upload_if_local(existing["image_url"])
            fields.append("image_url = ?")
            values.append(new_url)

        if fields:
            values.append(item_id)
            conn.execute(f"UPDATE items SET {', '.join(fields)} WHERE id = ?", values)
            conn.commit()

        row = conn.execute("SELECT * FROM items WHERE id = ?", (item_id,)).fetchone()
        return _row_to_item(row)
    finally:
        conn.close()


def delete_item(item_id: str) -> bool:
    conn = get_conn()
    try:
        row = conn.execute("SELECT * FROM items WHERE id = ?", (item_id,)).fetchone()
        if not row:
            return False
        delete_upload_if_local(row["image_url"])
        delete_upload_if_local(row["original_image_url"])
        conn.execute("DELETE FROM items WHERE id = ?", (item_id,))
        conn.commit()
        return True
    finally:
        conn.close()


def clear_demo_items() -> int:
    conn = get_conn()
    try:
        rows = conn.execute("SELECT * FROM items WHERE is_demo = 1").fetchall()
        for r in rows:
            delete_upload_if_local(r["image_url"])
            delete_upload_if_local(r["original_image_url"])
        conn.execute("DELETE FROM items WHERE is_demo = 1")
        conn.commit()
        return len(rows)
    finally:
        conn.close()


# -------------------- MODELS CRUD --------------------

def list_models() -> List[Dict[str, Any]]:
    conn = get_conn()
    try:
        rows = conn.execute(
            "SELECT * FROM models ORDER BY is_active DESC, created_at DESC"
        ).fetchall()
        res = []
        for r in rows:
            d = dict(r)
            d["is_builtin"] = bool(d.get("is_builtin", 0))
            d["is_active"] = bool(d.get("is_active", 0))
            res.append(d)
        return res
    finally:
        conn.close()


def create_model(data: Dict[str, Any]) -> Dict[str, Any]:
    model_id = uuid.uuid4().hex[:12]
    now = datetime.now().isoformat(timespec="seconds")
    image_url = save_data_url_image(data["image_data"], MODELS_DIR, prefix="model")
    set_active = data.get("is_active", True)

    conn = get_conn()
    try:
        if set_active:
            conn.execute("UPDATE models SET is_active = 0")
        conn.execute(
            """
            INSERT INTO models (id, name, image_url, is_builtin, is_active, height_cm, created_at)
            VALUES (?, ?, ?, 0, ?, ?, ?)
            """,
            (
                model_id,
                data.get("name", "我的模特照").strip() or "我的模特照",
                image_url,
                1 if set_active else 0,
                int(data.get("height_cm", 165)),
                now,
            ),
        )
        conn.commit()
        row = conn.execute("SELECT * FROM models WHERE id = ?", (model_id,)).fetchone()
        d = dict(row)
        d["is_builtin"] = False
        d["is_active"] = bool(d["is_active"])
        return d
    finally:
        conn.close()


def activate_model(model_id: str) -> bool:
    conn = get_conn()
    try:
        conn.execute("UPDATE models SET is_active = 0")
        if model_id.startswith("builtin:"):
            set_setting("active_builtin_model", model_id)
            conn.commit()
            return True
        cur = conn.execute("UPDATE models SET is_active = 1 WHERE id = ?", (model_id,))
        set_setting("active_builtin_model", "")
        conn.commit()
        return cur.rowcount > 0
    finally:
        conn.close()


def delete_model(model_id: str) -> bool:
    conn = get_conn()
    try:
        row = conn.execute("SELECT * FROM models WHERE id = ?", (model_id,)).fetchone()
        if not row:
            return False
        delete_upload_if_local(row["image_url"])
        conn.execute("DELETE FROM models WHERE id = ?", (model_id,))
        conn.commit()
        return True
    finally:
        conn.close()


# -------------------- OUTFITS CRUD --------------------

def _row_to_outfit(row: sqlite3.Row) -> Dict[str, Any]:
    d = dict(row)
    try:
        d["layers"] = json.loads(d.get("layers_json") or "[]")
    except Exception:
        d["layers"] = []
    d.pop("layers_json", None)
    return d


def list_outfits() -> List[Dict[str, Any]]:
    conn = get_conn()
    try:
        rows = conn.execute("SELECT * FROM outfits ORDER BY created_at DESC").fetchall()
        return [_row_to_outfit(r) for r in rows]
    finally:
        conn.close()


def create_outfit(data: Dict[str, Any]) -> Dict[str, Any]:
    outfit_id = uuid.uuid4().hex[:12]
    now = datetime.now().isoformat(timespec="seconds")
    preview_url = ""
    if data.get("preview_data"):
        preview_url = save_data_url_image(data["preview_data"], OUTFITS_DIR, prefix="look")

    ai_tryon_url = ""
    if data.get("ai_tryon_data"):
        ai_tryon_url = save_data_url_image(data["ai_tryon_data"], OUTFITS_DIR, prefix="tryon")

    layers = data.get("layers") or []
    conn = get_conn()
    try:
        conn.execute(
            """
            INSERT INTO outfits (
                id, name, occasion, season, model_id, layers_json,
                preview_url, ai_tryon_url, worn_date, notes, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                outfit_id,
                data.get("name", "未命名搭配").strip() or "今日灵感搭配",
                data.get("occasion", "日常通勤"),
                data.get("season", "春秋"),
                data.get("model_id", "builtin:classic"),
                json.dumps(layers, ensure_ascii=False),
                preview_url,
                ai_tryon_url,
                data.get("worn_date", ""),
                data.get("notes", ""),
                now,
            ),
        )
        # Increment wear_count for used items
        for layer in layers:
            item_id = layer.get("itemId")
            if item_id:
                conn.execute(
                    "UPDATE items SET wear_count = wear_count + 1 WHERE id = ?",
                    (item_id,),
                )
        conn.commit()
        row = conn.execute("SELECT * FROM outfits WHERE id = ?", (outfit_id,)).fetchone()
        return _row_to_outfit(row)
    finally:
        conn.close()


def delete_outfit(outfit_id: str) -> bool:
    conn = get_conn()
    try:
        row = conn.execute("SELECT * FROM outfits WHERE id = ?", (outfit_id,)).fetchone()
        if not row:
            return False
        delete_upload_if_local(row["preview_url"])
        delete_upload_if_local(row["ai_tryon_url"])
        conn.execute("DELETE FROM outfits WHERE id = ?", (outfit_id,))
        conn.commit()
        return True
    finally:
        conn.close()


# -------------------- SETTINGS --------------------

def get_all_settings() -> Dict[str, str]:
    conn = get_conn()
    try:
        rows = conn.execute("SELECT key, value FROM settings").fetchall()
        return {r["key"]: r["value"] for r in rows}
    finally:
        conn.close()


def set_setting(key: str, value: str) -> None:
    conn = get_conn()
    try:
        conn.execute(
            "INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
            (key, value),
        )
        conn.commit()
    finally:
        conn.close()
