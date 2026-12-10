import socket
from pathlib import Path
from typing import Any, Dict, List, Optional

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

from . import database as db
from .matting import fetch_remote_image_as_data_url, get_matting_capabilities, run_server_ai_matting
from .tryon_service import get_tryon_status, run_ai_tryon

BASE_DIR = Path(__file__).resolve().parent.parent
FRONTEND_DIR = BASE_DIR / "frontend"

db.init_db()

app = FastAPI(title="Atelier · 智能电子试衣间", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


def detect_lan_ip() -> str:
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.connect(("8.8.8.8", 80))
        ip = s.getsockname()[0]
        s.close()
        return ip
    except Exception:
        try:
            return socket.gethostbyname(socket.gethostname())
        except Exception:
            return "127.0.0.1"


# -------------------- SCHEMAS --------------------

class ItemCreate(BaseModel):
    name: str
    category: str
    color_name: str = "米白"
    color_hex: str = "#EAE4DC"
    seasons: List[str] = ["春", "秋"]
    brand: str = ""
    source_url: str = ""
    notes: str = ""
    image_data: str
    original_image_data: str = ""
    is_demo: bool = False
    favorite: bool = False


class ItemUpdate(BaseModel):
    name: Optional[str] = None
    category: Optional[str] = None
    color_name: Optional[str] = None
    color_hex: Optional[str] = None
    seasons: Optional[List[str]] = None
    brand: Optional[str] = None
    source_url: Optional[str] = None
    notes: Optional[str] = None
    favorite: Optional[bool] = None
    wear_count: Optional[int] = None
    image_data: Optional[str] = None


class ModelCreate(BaseModel):
    name: str = "我的全身照"
    image_data: str
    height_cm: int = 165
    is_active: bool = True


class OutfitCreate(BaseModel):
    name: str
    occasion: str = "日常通勤"
    season: str = "春秋"
    model_id: str = "builtin:classic"
    layers: List[Dict[str, Any]]
    preview_data: str = ""
    ai_tryon_data: str = ""
    worn_date: str = ""
    notes: str = ""


class MattingRequest(BaseModel):
    image_data: str


class FetchImageRequest(BaseModel):
    url: str


class TryOnRequest(BaseModel):
    model_image: str
    garments: List[Dict[str, Any]]
    composite_preview: str = ""


class SettingsUpdate(BaseModel):
    values: Dict[str, str]


# -------------------- SYSTEM API --------------------

@app.get("/api/health")
def health() -> Dict[str, Any]:
    return {
        "status": "ok",
        "lan_ip": detect_lan_ip(),
        "matting": get_matting_capabilities(),
        "tryon": get_tryon_status(),
    }


@app.get("/api/export")
def export_all() -> Dict[str, Any]:
    return {
        "items": db.list_items(),
        "models": db.list_models(),
        "outfits": db.list_outfits(),
    }


# -------------------- ITEMS API --------------------

@app.get("/api/items")
def api_list_items(
    category: Optional[str] = None,
    season: Optional[str] = None,
    color: Optional[str] = None,
    search: Optional[str] = None,
) -> List[Dict[str, Any]]:
    return db.list_items(category=category, season=season, color=color, search=search)


@app.post("/api/items")
def api_create_item(payload: ItemCreate) -> Dict[str, Any]:
    try:
        return db.create_item(payload.model_dump())
    except Exception as exc:
        raise HTTPException(status_code=400, detail=str(exc))


@app.put("/api/items/{item_id}")
def api_update_item(item_id: str, payload: ItemUpdate) -> Dict[str, Any]:
    updated = db.update_item(item_id, payload.model_dump(exclude_unset=True))
    if not updated:
        raise HTTPException(status_code=404, detail="未找到该衣物")
    return updated


@app.delete("/api/items/{item_id}")
def api_delete_item(item_id: str) -> Dict[str, Any]:
    ok = db.delete_item(item_id)
    if not ok:
        raise HTTPException(status_code=404, detail="未找到该衣物")
    return {"deleted": True, "id": item_id}


@app.post("/api/items/clear-demo")
def api_clear_demo() -> Dict[str, Any]:
    count = db.clear_demo_items()
    return {"cleared": count}


# -------------------- MODELS API --------------------

@app.get("/api/models")
def api_list_models() -> Dict[str, Any]:
    settings = db.get_all_settings()
    return {
        "models": db.list_models(),
        "active_builtin": settings.get("active_builtin_model", "builtin:classic"),
    }


@app.post("/api/models")
def api_create_model(payload: ModelCreate) -> Dict[str, Any]:
    try:
        model = db.create_model(payload.model_dump())
        db.set_setting("active_builtin_model", "")
        return model
    except Exception as exc:
        raise HTTPException(status_code=400, detail=str(exc))


@app.post("/api/models/{model_id:path}/activate")
def api_activate_model(model_id: str) -> Dict[str, Any]:
    ok = db.activate_model(model_id)
    if not ok:
        raise HTTPException(status_code=404, detail="未找到该模特")
    return {"active": model_id}


@app.delete("/api/models/{model_id}")
def api_delete_model(model_id: str) -> Dict[str, Any]:
    ok = db.delete_model(model_id)
    if not ok:
        raise HTTPException(status_code=404, detail="未找到该模特")
    return {"deleted": True}


# -------------------- OUTFITS API --------------------

@app.get("/api/outfits")
def api_list_outfits() -> List[Dict[str, Any]]:
    return db.list_outfits()


@app.post("/api/outfits")
def api_create_outfit(payload: OutfitCreate) -> Dict[str, Any]:
    try:
        return db.create_outfit(payload.model_dump())
    except Exception as exc:
        raise HTTPException(status_code=400, detail=str(exc))


@app.delete("/api/outfits/{outfit_id}")
def api_delete_outfit(outfit_id: str) -> Dict[str, Any]:
    ok = db.delete_outfit(outfit_id)
    if not ok:
        raise HTTPException(status_code=404, detail="未找到该搭配")
    return {"deleted": True}


# -------------------- MATTING & TRY-ON API --------------------

@app.post("/api/matting/ai")
def api_server_ai_matting(payload: MattingRequest) -> Dict[str, Any]:
    ok, data_url, message = run_server_ai_matting(payload.image_data)
    return {"ok": ok, "image_data": data_url, "message": message}


@app.post("/api/fetch-image")
def api_fetch_image(payload: FetchImageRequest) -> Dict[str, Any]:
    ok, data_url, message = fetch_remote_image_as_data_url(payload.url)
    return {"ok": ok, "image_data": data_url, "message": message}


@app.post("/api/tryon")
def api_tryon(payload: TryOnRequest) -> Dict[str, Any]:
    return run_ai_tryon(
        model_image=payload.model_image,
        garments=payload.garments,
        composite_preview=payload.composite_preview,
    )


# -------------------- SETTINGS API --------------------

@app.get("/api/settings")
def api_get_settings() -> Dict[str, Any]:
    raw = db.get_all_settings()
    safe = dict(raw)
    if safe.get("tryon_api_key"):
        key = safe["tryon_api_key"]
        safe["tryon_api_key_masked"] = (
            key[:4] + "****" + key[-4:] if len(key) > 8 else "****"
        )
        safe.pop("tryon_api_key", None)
    return {"settings": safe, "tryon": get_tryon_status()}


@app.post("/api/settings")
def api_save_settings(payload: SettingsUpdate) -> Dict[str, Any]:
    for k, v in payload.values.items():
        if k == "tryon_api_key" and v == "":
            continue
        db.set_setting(k, str(v))
    return {"ok": True, "tryon": get_tryon_status()}


# -------------------- STATIC FILES & PWA --------------------

db.ensure_dirs()
app.mount("/uploads", StaticFiles(directory=str(db.UPLOADS_DIR)), name="uploads")

if FRONTEND_DIR.exists():
    app.mount("/css", StaticFiles(directory=str(FRONTEND_DIR / "css")), name="css")
    app.mount("/js", StaticFiles(directory=str(FRONTEND_DIR / "js")), name="js")
    app.mount("/icons", StaticFiles(directory=str(FRONTEND_DIR / "icons")), name="icons")


@app.get("/manifest.json")
def serve_manifest():
    return FileResponse(str(FRONTEND_DIR / "manifest.json"), media_type="application/manifest+json")


@app.get("/sw.js")
def serve_sw():
    return FileResponse(str(FRONTEND_DIR / "sw.js"), media_type="application/javascript")


@app.get("/")
def serve_index():
    index_file = FRONTEND_DIR / "index.html"
    if not index_file.exists():
        return JSONResponse({"message": "Frontend not initialized yet"}, status_code=404)
    return FileResponse(str(index_file))
