import json
import mimetypes
import socket
import sys
from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import Any, Dict, Optional
from urllib.parse import parse_qs, unquote, urlparse

from . import database as db
from .matting import fetch_remote_image_as_data_url, get_matting_capabilities, run_server_ai_matting
from .tryon_service import get_tryon_status, run_ai_tryon

BASE_DIR = Path(__file__).resolve().parent.parent
FRONTEND_DIR = BASE_DIR / "frontend"

mimetypes.add_type("application/javascript", ".js")
mimetypes.add_type("application/manifest+json", ".json")
mimetypes.add_type("image/svg+xml", ".svg")
mimetypes.add_type("image/webp", ".webp")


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


class WardrobeHandler(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def log_message(self, format: str, *args: Any) -> None:
        # Keep console output concise
        sys.stderr.write(f"[Atelier] {self.address_string()} - {format % args}\n")

    def _send_cors_headers(self) -> None:
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type, Authorization")

    def _send_json(self, data: Any, status: int = HTTPStatus.OK) -> None:
        raw = json.dumps(data, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self._send_cors_headers()
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(raw)))
        self.end_headers()
        self.wfile.write(raw)

    def _send_file(self, path: Path, content_type: Optional[str] = None) -> None:
        if not path.exists() or not path.is_file():
            self._send_json({"detail": "Not found"}, status=HTTPStatus.NOT_FOUND)
            return
        data = path.read_bytes()
        ctype = content_type or mimetypes.guess_type(str(path))[0] or "application/octet-stream"
        if ctype.startswith("text/") or ctype in ("application/javascript", "application/json", "application/manifest+json"):
            ctype = f"{ctype}; charset=utf-8"
        self.send_response(HTTPStatus.OK)
        self._send_cors_headers()
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-cache")
        self.end_headers()
        self.wfile.write(data)

    def _read_json(self) -> Dict[str, Any]:
        length = int(self.headers.get("Content-Length", "0") or "0")
        if length <= 0:
            return {}
        raw = self.rfile.read(length)
        return json.loads(raw.decode("utf-8"))

    def do_OPTIONS(self) -> None:
        self.send_response(HTTPStatus.NO_CONTENT)
        self._send_cors_headers()
        self.send_header("Content-Length", "0")
        self.end_headers()

    def do_GET(self) -> None:
        parsed = urlparse(self.path)
        path = unquote(parsed.path)
        qs = {k: v[0] for k, v in parse_qs(parsed.query).items()}

        try:
            # --- API GET ---
            if path == "/api/health":
                self._send_json(
                    {
                        "status": "ok",
                        "lan_ip": detect_lan_ip(),
                        "matting": get_matting_capabilities(),
                        "tryon": get_tryon_status(),
                    }
                )
                return

            if path == "/api/export":
                self._send_json(
                    {
                        "items": db.list_items(),
                        "models": db.list_models(),
                        "outfits": db.list_outfits(),
                    }
                )
                return

            if path == "/api/items":
                self._send_json(
                    db.list_items(
                        category=qs.get("category"),
                        season=qs.get("season"),
                        color=qs.get("color"),
                        search=qs.get("search"),
                    )
                )
                return

            if path == "/api/models":
                settings = db.get_all_settings()
                self._send_json(
                    {
                        "models": db.list_models(),
                        "active_builtin": settings.get("active_builtin_model", "builtin:classic"),
                    }
                )
                return

            if path == "/api/outfits":
                self._send_json(db.list_outfits())
                return

            if path == "/api/settings":
                raw = db.get_all_settings()
                safe = dict(raw)
                if safe.get("tryon_api_key"):
                    key = safe["tryon_api_key"]
                    safe["tryon_api_key_masked"] = (
                        key[:4] + "****" + key[-4:] if len(key) > 8 else "****"
                    )
                    safe.pop("tryon_api_key", None)
                self._send_json({"settings": safe, "tryon": get_tryon_status()})
                return

            # --- Uploaded Files ---
            if path.startswith("/uploads/"):
                rel = path[len("/uploads/"):]
                target = (db.UPLOADS_DIR / rel).resolve()
                if not str(target).startswith(str(db.UPLOADS_DIR.resolve())):
                    self._send_json({"detail": "Forbidden"}, status=HTTPStatus.FORBIDDEN)
                    return
                self._send_file(target)
                return

            # --- Frontend Static & PWA ---
            if path == "/" or path == "/index.html":
                self._send_file(FRONTEND_DIR / "index.html", "text/html")
                return
            if path == "/manifest.json":
                self._send_file(FRONTEND_DIR / "manifest.json", "application/manifest+json")
                return
            if path == "/sw.js":
                self._send_file(FRONTEND_DIR / "sw.js", "application/javascript")
                return

            rel_static = path.lstrip("/")
            static_target = (FRONTEND_DIR / rel_static).resolve()
            if str(static_target).startswith(str(FRONTEND_DIR.resolve())) and static_target.is_file():
                self._send_file(static_target)
                return

            self._send_json({"detail": "Not found"}, status=HTTPStatus.NOT_FOUND)
        except Exception as exc:
            self._send_json({"detail": str(exc)}, status=HTTPStatus.INTERNAL_SERVER_ERROR)

    def do_POST(self) -> None:
        parsed = urlparse(self.path)
        path = unquote(parsed.path)

        try:
            body = self._read_json()

            if path == "/api/items":
                created = db.create_item(body)
                self._send_json(created, status=HTTPStatus.CREATED)
                return

            if path == "/api/items/clear-demo":
                count = db.clear_demo_items()
                self._send_json({"cleared": count})
                return

            if path == "/api/models":
                created = db.create_model(body)
                db.set_setting("active_builtin_model", "")
                self._send_json(created, status=HTTPStatus.CREATED)
                return

            if path.startswith("/api/models/") and path.endswith("/activate"):
                model_id = path[len("/api/models/") : -len("/activate")]
                ok = db.activate_model(model_id)
                if not ok:
                    self._send_json({"detail": "未找到该模特"}, status=HTTPStatus.NOT_FOUND)
                    return
                self._send_json({"active": model_id})
                return

            if path == "/api/outfits":
                created = db.create_outfit(body)
                self._send_json(created, status=HTTPStatus.CREATED)
                return

            if path == "/api/matting/ai":
                ok, data_url, message = run_server_ai_matting(
                    body.get("image_data", ""),
                    category=body.get("category", "auto"),
                )
                self._send_json({"ok": ok, "image_data": data_url, "message": message})
                return

            if path == "/api/fetch-image":
                ok, data_url, message = fetch_remote_image_as_data_url(body.get("url", ""))
                self._send_json({"ok": ok, "image_data": data_url, "message": message})
                return

            if path == "/api/tryon":
                res = run_ai_tryon(
                    model_image=body.get("model_image", ""),
                    garments=body.get("garments", []),
                    composite_preview=body.get("composite_preview", ""),
                )
                self._send_json(res)
                return

            if path == "/api/settings":
                values = body.get("values") or {}
                for k, v in values.items():
                    if k == "tryon_api_key" and v == "":
                        continue
                    db.set_setting(k, str(v))
                self._send_json({"ok": True, "tryon": get_tryon_status()})
                return

            self._send_json({"detail": "Not found"}, status=HTTPStatus.NOT_FOUND)
        except Exception as exc:
            self._send_json({"detail": str(exc)}, status=HTTPStatus.BAD_REQUEST)

    def do_PUT(self) -> None:
        parsed = urlparse(self.path)
        path = unquote(parsed.path)

        try:
            body = self._read_json()
            if path.startswith("/api/items/"):
                item_id = path[len("/api/items/"):]
                updated = db.update_item(item_id, body)
                if not updated:
                    self._send_json({"detail": "未找到该衣物"}, status=HTTPStatus.NOT_FOUND)
                    return
                self._send_json(updated)
                return
            self._send_json({"detail": "Not found"}, status=HTTPStatus.NOT_FOUND)
        except Exception as exc:
            self._send_json({"detail": str(exc)}, status=HTTPStatus.BAD_REQUEST)

    def do_DELETE(self) -> None:
        parsed = urlparse(self.path)
        path = unquote(parsed.path)

        try:
            if path.startswith("/api/items/"):
                item_id = path[len("/api/items/"):]
                if not db.delete_item(item_id):
                    self._send_json({"detail": "未找到该衣物"}, status=HTTPStatus.NOT_FOUND)
                    return
                self._send_json({"deleted": True, "id": item_id})
                return

            if path.startswith("/api/models/"):
                model_id = path[len("/api/models/"):]
                if not db.delete_model(model_id):
                    self._send_json({"detail": "未找到该模特"}, status=HTTPStatus.NOT_FOUND)
                    return
                self._send_json({"deleted": True})
                return

            if path.startswith("/api/outfits/"):
                outfit_id = path[len("/api/outfits/"):]
                if not db.delete_outfit(outfit_id):
                    self._send_json({"detail": "未找到该搭配"}, status=HTTPStatus.NOT_FOUND)
                    return
                self._send_json({"deleted": True})
                return

            self._send_json({"detail": "Not found"}, status=HTTPStatus.NOT_FOUND)
        except Exception as exc:
            self._send_json({"detail": str(exc)}, status=HTTPStatus.BAD_REQUEST)


def run_server(host: str = "0.0.0.0", port: int = 8000) -> None:
    db.init_db()
    lan_ip = detect_lan_ip()
    httpd = ThreadingHTTPServer((host, port), WardrobeHandler)
    print("==================================================")
    print("  Cecilia Zheng的衣橱 已启动！")
    print(f"  电脑访问: http://127.0.0.1:{port}")
    print(f"  手机访问: http://{lan_ip}:{port}  (同 Wi-Fi 下打开)")
    print("  按 Ctrl+C 停止服务")
    print("==================================================", flush=True)
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        print("\n服务已停止。")
    finally:
        httpd.server_close()


if __name__ == "__main__":
    host = sys.argv[1] if len(sys.argv) > 1 else "0.0.0.0"
    port = int(sys.argv[2]) if len(sys.argv) > 2 else 8000
    run_server(host=host, port=port)
