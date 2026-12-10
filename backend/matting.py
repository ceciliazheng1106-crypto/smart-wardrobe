import base64
import html
import io
import mimetypes
import re
import ssl
import subprocess
import urllib.parse
import urllib.request
from typing import Dict, Optional, Tuple

_SESSIONS: Dict[str, object] = {}


def get_matting_capabilities() -> Dict[str, object]:
    """Detect whether local AI matting (rembg + Pillow + numpy) is installed."""
    has_pil = False
    has_rembg = False
    try:
        import PIL  # noqa: F401
        has_pil = True
    except Exception:
        pass
    try:
        import rembg  # noqa: F401
        has_rembg = True
    except Exception:
        pass

    return {
        "client_smart_matting": True,
        "server_ai_matting": has_pil and has_rembg,
        "has_pillow": has_pil,
        "has_rembg": has_rembg,
        "models": ["u2net_cloth_seg", "isnet-general-use"] if (has_pil and has_rembg) else [],
        "install_hint": "pip install pillow numpy rembg onnxruntime",
    }


def _get_rembg_session(model_name: str):
    if model_name not in _SESSIONS:
        from rembg import new_session
        _SESSIONS[model_name] = new_session(model_name)
    return _SESSIONS[model_name]


def _decode_data_url(data_url: str) -> bytes:
    if data_url.startswith("data:"):
        _, _, payload = data_url.partition(",")
        return base64.b64decode(payload)
    return base64.b64decode(data_url)


def strip_phone_screenshot_chrome(img):
    """
    Detect tall phone shopping screenshots (Taobao / Xiaohongshu / JD)
    and crop out top status/nav bars and bottom price/button bars before segmentation.
    """
    import numpy as np

    w, h = img.size
    ratio = h / max(1, w)
    if ratio < 1.65:
        return img

    arr = np.asarray(img.convert("RGB"), dtype=np.float32)

    # Row-wise color variance & dark/uniform bar detection from top and bottom
    row_std = arr.std(axis=1).mean(axis=1)  # shape (h,)
    row_mean = arr.mean(axis=(1, 2))        # brightness (h,)

    # Scan top region (up to 28% height): skip pure black/near-black or uniform UI chrome
    top_limit = int(h * 0.28)
    top_cut = int(h * 0.13)  # safe minimum past iPhone status + back header
    # If there is a solid dark band (like Taobao fullscreen image viewer), find where it ends
    dark_rows = np.where(row_mean[:top_limit] < 28)[0]
    if len(dark_rows) > int(h * 0.06):
        top_cut = max(top_cut, int(dark_rows[-1]) + 4)
    else:
        # Look for light gray/white Taobao header separator
        for y in range(int(h * 0.14), top_limit):
            if row_std[y] > 28:
                top_cut = y
                break

    # Scan bottom region (last 28% height)
    bot_limit = int(h * 0.72)
    bot_cut = int(h * 0.83)  # safe default above "加入购物车" button
    dark_bot = np.where(row_mean[bot_limit:] < 30)[0]
    if len(dark_bot) > int(h * 0.05):
        bot_cut = min(bot_cut, bot_limit + int(dark_bot[0]) - 4)

    if bot_cut - top_cut < int(h * 0.35):
        top_cut = int(h * 0.15)
        bot_cut = int(h * 0.82)

    return img.crop((0, top_cut, w, bot_cut))


def crop_transparent_bbox(rgba_img, pad: int = 10, max_size: int = 720):
    """Remove tiny disconnected alpha dust islands, tightly crop transparent borders, and resize."""
    import numpy as np
    from PIL import Image
    from scipy import ndimage

    arr = np.asarray(rgba_img).copy()
    alpha = arr[:, :, 3]

    # Clean up tiny isolated speckles (< 2.5% of the largest connected component)
    binary = alpha > 28
    labeled, num = ndimage.label(binary)
    if num > 1:
        sizes = ndimage.sum(binary, labeled, range(1, num + 1))
        max_size_cc = float(sizes.max()) if len(sizes) else 0.0
        for comp_idx, comp_size in enumerate(sizes, start=1):
            if comp_size < max_size_cc * 0.025:
                arr[labeled == comp_idx, 3] = 0
        alpha = arr[:, :, 3]

    ys, xs = np.where(alpha > 24)
    if len(xs) == 0 or len(ys) == 0:
        return rgba_img

    cleaned = Image.fromarray(arr, mode="RGBA")
    left = max(0, int(xs.min()) - pad)
    top = max(0, int(ys.min()) - pad)
    right = min(cleaned.width, int(xs.max()) + 1 + pad)
    bottom = min(cleaned.height, int(ys.max()) + 1 + pad)
    cropped = cleaned.crop((left, top, right, bottom))

    if max(cropped.size) > max_size:
        cropped.thumbnail((max_size, max_size), Image.Resampling.LANCZOS)
    return cropped


def segment_garment_image(img, category: str = "auto", strip_chrome: bool = True):
    """
    Smart AI garment cutout:
    - Automatically strips phone screenshot UI chrome when detected.
    - Uses `u2net_cloth_seg` for worn apparel (`top`/`outerwear`/`bottom`/`dress`) to cleanly
      isolate ONLY the target garment (removing face, arms, background, and other garments!).
    - Automatically falls back to `isnet-general-use` for flat-lay clothes, bags, hats, shoes, accessories.
    """
    import numpy as np
    from PIL import Image
    from rembg import remove

    work = img.convert("RGBA")
    if strip_chrome:
        work = strip_phone_screenshot_chrome(work)

    # Pre-shrink huge screenshots before inference for speed & clean edges
    if max(work.size) > 1200:
        work.thumbnail((1200, 1200), Image.Resampling.LANCZOS)

    cloth_map = {
        "top": "upper",
        "outerwear": "upper",
        "bottom": "lower",
        "dress": "full",
    }

    best_out = None
    if category in cloth_map:
        cloth_part = cloth_map[category]
        try:
            sess = _get_rembg_session("u2net_cloth_seg")
            out = remove(work, session=sess, only_mask=False, cloth_category=cloth_part)
            arr = np.asarray(out)
            fg_ratio = float((arr[:, :, 3] > 80).mean())

            # For dress, sometimes u2net_cloth_seg splits into upper + lower instead of full
            if category == "dress" and fg_ratio < 0.04:
                out_u = np.asarray(remove(work, session=sess, only_mask=True, cloth_category="upper"))
                out_l = np.asarray(remove(work, session=sess, only_mask=True, cloth_category="lower"))
                mask = np.maximum(out_u, out_l)
                if float((mask > 80).mean()) >= 0.04:
                    rgba = np.asarray(work).copy()
                    rgba[:, :, 3] = mask
                    out = Image.fromarray(rgba, mode="RGBA")
                    fg_ratio = float((mask > 80).mean())

            # Keep cloth segmentation result if it captured a meaningful garment area
            if fg_ratio >= 0.025:
                best_out = out
        except Exception:
            best_out = None

    if best_out is None:
        sess = _get_rembg_session("isnet-general-use")
        best_out = remove(work, session=sess)

    return crop_transparent_bbox(best_out, pad=10, max_size=680)


def run_server_ai_matting(image_data_url: str, category: str = "auto") -> Tuple[bool, str, str]:
    """Run local neural-network background removal via rembg."""
    caps = get_matting_capabilities()
    if not caps["server_ai_matting"]:
        return (
            False,
            "",
            "当前环境未安装本地 AI 抠图库（rembg + pillow）。请使用项目虚拟环境启动或运行 `pip install pillow numpy rembg onnxruntime`。",
        )

    try:
        from PIL import Image

        raw = _decode_data_url(image_data_url)
        img = Image.open(io.BytesIO(raw)).convert("RGBA")
        out = segment_garment_image(img, category=category, strip_chrome=True)

        buf = io.BytesIO()
        out.save(buf, format="PNG", optimize=True)
        b64 = base64.b64encode(buf.getvalue()).decode("ascii")
        return True, f"data:image/png;base64,{b64}", "AI 服装语义抠图完成 ✨"
    except Exception as exc:
        return False, "", f"AI 抠图执行失败：{exc}"


def _detect_image_mime(raw_bytes: bytes, url: str = "", header_ct: str = "") -> str:
    """Detect image MIME type from header, magic bytes, or URL extension."""
    ct = (header_ct or "").split(";")[0].strip().lower()
    if ct.startswith("image/"):
        return ct
    if raw_bytes.startswith(b"\x89PNG\r\n\x1a\n"):
        return "image/png"
    if raw_bytes.startswith(b"\xff\xd8\xff"):
        return "image/jpeg"
    if raw_bytes.startswith(b"RIFF") and raw_bytes[8:12] == b"WEBP":
        return "image/webp"
    if raw_bytes.startswith((b"GIF87a", b"GIF89a")):
        return "image/gif"
    if b"ftypavif" in raw_bytes[:32] or b"ftypheic" in raw_bytes[:32]:
        return "image/avif"
    guessed, _ = mimetypes.guess_type(url)
    if guessed and guessed.startswith("image/"):
        return guessed
    return ""


def _http_fetch_bytes(url: str, timeout: int = 15) -> Tuple[bytes, str]:
    """
    Fetch bytes from a remote URL robustly on Windows:
    1. Try urllib with tolerant OpenSSL context (OP_IGNORE_UNEXPECTED_EOF) & Chrome headers.
    2. Fallback to native curl.exe (uses Windows Schannel TLS + HTTP/2 + system proxy,
       which reliably handles Akamai/Cloudflare CDNs like Lululemon & local VPN proxies).
    """
    parsed = urllib.parse.urlparse(url)
    origin = f"{parsed.scheme}://{parsed.netloc}/"
    ua = (
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
        "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36"
    )
    headers = {
        "User-Agent": ua,
        "Accept": "image/avif,image/webp,image/apng,image/*,text/html;q=0.9,*/*;q=0.8",
        "Accept-Language": "en-US,en;q=0.9,zh-CN;q=0.8",
        "Referer": origin,
    }

    last_err: Optional[Exception] = None
    try:
        ctx = ssl.create_default_context()
        if hasattr(ssl, "OP_IGNORE_UNEXPECTED_EOF"):
            ctx.options |= ssl.OP_IGNORE_UNEXPECTED_EOF
        req = urllib.request.Request(url, headers=headers)
        with urllib.request.urlopen(req, timeout=timeout, context=ctx) as resp:
            status = getattr(resp, "status", 200)
            if status == 200:
                raw = resp.read(12 * 1024 * 1024 + 1)
                ct = (resp.headers.get("Content-Type") or "").split(";")[0].strip().lower()
                return raw, ct
            last_err = RuntimeError(f"HTTP {status}")
    except Exception as exc:
        last_err = exc

    # Fallback: native curl.exe (handles HTTP/2, Schannel TLS, and Akamai/Cloudflare smoothly)
    try:
        cmd = [
            "curl.exe",
            "-fsSL",
            "--max-time",
            str(timeout),
            "--max-filesize",
            str(12 * 1024 * 1024),
            "-A",
            ua,
            "-H",
            f"Referer: {origin}",
            "-H",
            "Accept: image/avif,image/webp,image/apng,image/*,text/html;q=0.9,*/*;q=0.8",
            "-D",
            "-",
            url,
        ]
        res = subprocess.run(cmd, capture_output=True, timeout=timeout + 3)
        if res.returncode == 0 and res.stdout:
            # Separate HTTP response headers from body (handle multiple redirect header blocks)
            blob = res.stdout
            sep = b"\r\n\r\n"
            ct = ""
            body = blob
            while body.startswith(b"HTTP/"):
                idx = body.find(sep)
                if idx < 0:
                    break
                hdr_block = body[:idx].decode("latin1", errors="ignore")
                body = body[idx + 4 :]
                for line in hdr_block.splitlines():
                    if line.lower().startswith("content-type:"):
                        ct = line.split(":", 1)[1].split(";")[0].strip().lower()
            if body:
                return body, ct
    except Exception as curl_exc:
        if last_err is None:
            last_err = curl_exc

    raise last_err or RuntimeError("Network request failed")


def _extract_product_image_from_html(html_text: str, page_url: str) -> str:
    """Extract primary product image URL from og:image / twitter:image / JSON-LD metadata."""
    patterns = [
        r'<meta[^>]+property=["\']og:image(?::secure_url)?["\'][^>]+content=["\']([^"\']+)["\']',
        r'<meta[^>]+content=["\']([^"\']+)["\'][^>]+property=["\']og:image(?::secure_url)?["\']',
        r'<meta[^>]+name=["\']twitter:image["\'][^>]+content=["\']([^"\']+)["\']',
        r'<meta[^>]+content=["\']([^"\']+)["\'][^>]+name=["\']twitter:image["\']',
        r'"image"\s*:\s*\[\s*"(https?://[^"]+)"',
        r'"image"\s*:\s*"(https?://[^"]+)"',
    ]
    for pat in patterns:
        m = re.search(pat, html_text, flags=re.IGNORECASE)
        if m:
            candidate = html.unescape(m.group(1).strip())
            if candidate.startswith("//"):
                candidate = "https:" + candidate
            elif candidate.startswith("/"):
                candidate = urllib.parse.urljoin(page_url, candidate)
            if candidate.startswith(("http://", "https://")):
                return candidate
    return ""


def fetch_remote_image_as_data_url(url: str) -> Tuple[bool, str, str]:
    """
    Fetch a direct image URL (or auto-extract the main og:image from a product webpage)
    so the browser canvas avoids CORS restrictions.
    """
    url = (url or "").strip()
    if not (url.startswith("http://") or url.startswith("https://")):
        return False, "", "请输入以 http:// 或 https:// 开头的图片直链或商品页链接"

    try:
        raw_bytes, header_ct = _http_fetch_bytes(url, timeout=15)
        if len(raw_bytes) > 12 * 1024 * 1024:
            return False, "", "图片超过 12MB 限制，请压缩后再试"

        mime = _detect_image_mime(raw_bytes, url=url, header_ct=header_ct)

        # If user pasted a product webpage (HTML), try extracting og:image automatically
        if not mime and ("html" in header_ct or raw_bytes[:512].lstrip().startswith((b"<!DOCTYPE", b"<html", b"<HTML"))):
            text = raw_bytes[:300000].decode("utf-8", errors="ignore")
            img_url = _extract_product_image_from_html(text, url)
            if img_url:
                raw_bytes, header_ct = _http_fetch_bytes(img_url, timeout=15)
                if len(raw_bytes) > 12 * 1024 * 1024:
                    return False, "", "提取到的商品主图超过 12MB 限制"
                mime = _detect_image_mime(raw_bytes, url=img_url, header_ct=header_ct)

        if not mime:
            return (
                False,
                "",
                "该商品网页启用了防爬验证或未包含可直接读取的主图。建议在浏览器右键商品图选择“复制图片地址”或保存后直接拖入上传。",
            )

        b64 = base64.b64encode(raw_bytes).decode("ascii")
        return True, f"data:{mime};base64,{b64}", "图片获取成功"
    except Exception as exc:
        return (
            False,
            "",
            f"无法直接抓取该链接（目标网站可能有防爬/TLS 限制：{exc}）。建议在浏览器右键“图片另存为”后直接拖入上传。",
        )
