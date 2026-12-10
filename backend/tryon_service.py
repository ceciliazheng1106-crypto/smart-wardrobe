import base64
import json
import urllib.request
from typing import Any, Dict, List

from .database import UPLOADS_DIR, get_all_settings


def _post_json(url: str, payload: Dict[str, Any], headers: Dict[str, str], timeout: int = 90) -> Dict[str, Any]:
    body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
    req = urllib.request.Request(url, data=body, headers=headers, method="POST")
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        text = resp.read().decode("utf-8", errors="replace")
        return json.loads(text) if text else {}


def get_tryon_status() -> Dict[str, Any]:
    settings = get_all_settings()
    provider = settings.get("tryon_provider", "none")
    api_key = settings.get("tryon_api_key", "")
    endpoint = settings.get("tryon_endpoint", "")
    configured = bool(
        (provider == "dashscope" and api_key)
        or (provider == "custom_webhook" and endpoint)
        or (provider == "replicate" and api_key)
    )
    return {
        "configured": configured,
        "provider": provider,
        "has_api_key": bool(api_key),
        "endpoint": endpoint,
        "supported_providers": [
            {
                "id": "dashscope",
                "name": "阿里云通义万相 · AI 试衣 (OutfitAnyone / AITryOn)",
                "hint": "填写 DashScope API Key（国内直连稳定，按次计费成本低）",
            },
            {
                "id": "custom_webhook",
                "name": "自定义 AI 试穿 API / ComfyUI / Kolors 接口",
                "hint": "填写你的 HTTP POST 接口地址，将自动传入模特图与选中单品图（Base64）",
            },
            {
                "id": "replicate",
                "name": "Replicate · IDM-VTON",
                "hint": "填写 Replicate API Token，调用开源虚拟试穿模型",
            },
        ],
    }


def _load_image_as_data_url(url_or_data: str) -> str:
    if not url_or_data:
        return ""
    if url_or_data.startswith("data:"):
        return url_or_data
    if url_or_data.startswith("/uploads/"):
        rel = url_or_data.replace("/uploads/", "", 1)
        path = (UPLOADS_DIR / rel).resolve()
        if path.exists():
            ext = path.suffix.lower().lstrip(".")
            mime = {
                "png": "image/png",
                "jpg": "image/jpeg",
                "jpeg": "image/jpeg",
                "webp": "image/webp",
                "svg": "image/svg+xml",
            }.get(ext, "image/png")
            b64 = base64.b64encode(path.read_bytes()).decode("ascii")
            return f"data:{mime};base64,{b64}"
    return url_or_data


def run_ai_tryon(
    model_image: str,
    garments: List[Dict[str, Any]],
    composite_preview: str = "",
) -> Dict[str, Any]:
    """
    Pluggable AI Virtual Try-On entrypoint.
    When an API provider is configured in Settings, forwards the model photo + selected garments.
    Otherwise returns a clean structured preview response explaining how to activate it.
    """
    settings = get_all_settings()
    provider = settings.get("tryon_provider", "none")
    api_key = settings.get("tryon_api_key", "").strip()
    endpoint = settings.get("tryon_endpoint", "").strip()

    if provider == "none" or (provider in ("dashscope", "replicate") and not api_key) or (
        provider == "custom_webhook" and not endpoint
    ):
        return {
            "status": "not_configured",
            "message": "AI 真实试穿接口已预留就绪！在“我的模特 → AI 试穿配置”填入 API Key 或接口地址后，即可一键生成逼真的本人上身试穿效果图。",
            "preview_data": composite_preview,
            "garment_count": len(garments),
        }

    model_data = _load_image_as_data_url(model_image)
    garment_payload = [
        {
            "id": g.get("id", ""),
            "name": g.get("name", ""),
            "category": g.get("category", ""),
            "image_data": _load_image_as_data_url(g.get("image_url", "")),
        }
        for g in garments
    ]

    if provider == "custom_webhook":
        try:
            headers = {"Content-Type": "application/json"}
            if api_key:
                headers["Authorization"] = f"Bearer {api_key}"
            data = _post_json(
                endpoint,
                {
                    "model_image": model_data,
                    "garments": garment_payload,
                    "composite_2d": composite_preview,
                },
                headers,
                timeout=90,
            )
            result_url = data.get("image_url") or data.get("result_image") or data.get("image_data")
            if not result_url:
                return {
                    "status": "error",
                    "message": f"自定义接口返回成功，但未包含 image_url / image_data 字段：{json.dumps(data, ensure_ascii=False)[:200]}",
                }
            return {
                "status": "ok",
                "message": "AI 试穿生成成功",
                "result_image": result_url,
            }
        except Exception as exc:
            return {"status": "error", "message": f"调用自定义试穿接口失败：{exc}"}

    if provider == "dashscope":
        # DashScope AI Try-On API expects publicly reachable URLs or OSS uploads;
        # provide clear feedback and support custom proxy endpoint if set.
        if not endpoint:
            return {
                "status": "needs_public_url",
                "message": (
                    "检测到已配置通义万相 DashScope Key。由于通义万相试衣官方接口需要公网可访问的图片 URL，"
                    "建议将本项目部署到云端或配置“图片中转/自定义接口 URL”后调用。"
                ),
                "preview_data": composite_preview,
            }
        try:
            headers = {
                "Authorization": f"Bearer {api_key}",
                "Content-Type": "application/json",
            }
            data = _post_json(
                endpoint,
                {"model_image": model_data, "garments": garment_payload},
                headers,
                timeout=90,
            )
            result_url = data.get("image_url") or data.get("output", {}).get("image_url")
            return {
                "status": "ok" if result_url else "error",
                "message": "通义万相 AI 试穿生成成功" if result_url else "未获取到生成图 URL",
                "result_image": result_url or "",
            }
        except Exception as exc:
            return {"status": "error", "message": f"调用通义万相接口失败：{exc}"}

    if provider == "replicate":
        try:
            top_item = next(
                (g for g in garment_payload if g["category"] in ("top", "outerwear", "dress")),
                garment_payload[0] if garment_payload else None,
            )
            if not top_item:
                return {"status": "error", "message": "请至少选择一件上衣、外套或连衣裙"}

            target_url = endpoint or "https://api.replicate.com/v1/predictions"
            data = _post_json(
                target_url,
                {
                    "version": "c871bb9b046607b680449ecbae55fd8c6d945e0a1948644bf2361b3d021d3ff4",
                    "input": {
                        "human_img": model_data,
                        "garm_img": top_item["image_data"],
                        "garment_des": top_item["name"] or "fashion garment",
                    },
                },
                headers={
                    "Authorization": f"Bearer {api_key}",
                    "Content-Type": "application/json",
                    "Prefer": "wait",
                },
                timeout=120,
            )
            output = data.get("output")
            result_url = output[0] if isinstance(output, list) and output else output
            return {
                "status": "ok" if result_url else "pending",
                "message": "Replicate IDM-VTON 生成完成" if result_url else "任务已提交处理中",
                "result_image": result_url or "",
            }
        except Exception as exc:
            return {"status": "error", "message": f"调用 Replicate 接口失败：{exc}"}

    return {"status": "error", "message": f"暂不支持的试穿服务商：{provider}"}
