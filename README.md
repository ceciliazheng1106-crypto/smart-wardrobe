# Atelier · Smart Wardrobe & Interactive Virtual Fitting Studio (PWA)

A mobile-first, privacy-focused **digital wardrobe and 2D virtual fitting studio** designed to take the decision fatigue out of daily styling—organize garments cleanly, remove backgrounds right in the browser, experiment with layered outfits, analyze color harmony in real time, and optionally connect pluggable AI virtual try-on APIs.

> **Live Interactive Demo**: https://ceciliazheng1106-crypto.github.io/smart-wardrobe/
> *(Runs 100% in the browser with 60 real cutout garments, zero sign-up required, interactive 2D styling, real-time color harmony analysis, browser-side cutout studio, and EN / 中文 toggle.)*

---

## Product Motivation

People routinely underuse a large share of the clothes they already own: pieces get buried in closets, pairing colors takes trial and error, and physically trying on multiple layered combinations every morning wastes time and energy.

Existing wardrobe apps often suffer from three friction points:
1. **High onboarding friction**: Users have to manually crop backgrounds or wait on slow cloud uploads.
2. **Privacy concerns**: Uploading full-body personal photos to third-party cloud servers discourages real-world adoption.
3. **Rigid styling previews**: Static grids fail to communicate proportion, layering order, and color balance.

**Atelier** solves this with a split-screen **Walk-in Closet + Interactive Fitting Canvas** experience that works on both desktop and mobile (PWA), while keeping personal data local-first.

---

## Key Features

### 1. Walk-in Closet Interface & Smart Organization
- Visualizes garments across four intuitive physical zones: **Top Shelf** (hats, bags, accessories), **Upper Rail** (tops, outerwear, dresses, scarves), **Lower Rail** (pants, skirts), and **Shoe Rack**.
- Filter instantly by category, season, color family, or keyword search; click any item to toggle it directly onto the fitting board.

### 2. Browser-Side Smart Cutout & Color Extraction Studio
- Drag-and-drop multi-image upload with **instant client-side background removal** (adjustable tolerance, edge feathering, enclosed white-region cleanup), **Magic Wand** click-to-remove, **Eraser** brush, Undo/Reset, and automatic bounding-box cropping.
- **Automatic dominant color detection** maps each garment onto a curated 17-color fashion palette for downstream harmony analysis.
- Optional **local AI garment segmentation** (`rembg` with `u2net_cloth_seg` + `isnet-general-use`) when self-hosted with the Python backend.

### 3. Interactive 2D Fitting Canvas & Real-Time Color Harmony
- **Two Styling Modes**: clean **Flat-Lay** layout (default) and **Model View** (3 built-in minimalist mannequins or your own uploaded full-body photo).
- Automatic body-zone placement (`hat → scarf → top/outerwear → bottom → shoes` + side bag), free drag positioning, corner resize handles, mobile pinch-to-zoom, rotation, horizontal flip, and z-index layer ordering.
- **Live Color Harmony Bar**: inspects active swatches in real time and surfaces styling feedback (*Warm Earth-Tone Harmony*, *Rule of Three*, *Timeless Neutrals*, *Minimalist Monochrome*, etc.).
- **One-Click Random Outfit Shuffle**, HD PNG outfit board export, and persistent **OOTD Lookbook**.

### 4. Pluggable AI Virtual Try-On & Mobile PWA
- Clean adapter interface (`backend/tryon_service.py`) supporting **Alibaba Cloud DashScope**, **Replicate (IDM-VTON)**, or any custom HTTP/ComfyUI webhook.
- Installable **Progressive Web App (PWA)** with bilingual **English / 中文** UI toggle.

---

## Product & Architecture Trade-offs

| Decision | Chosen Approach | Why (Product & Engineering Rationale) |
| :--- | :--- | :--- |
| **Cutout Pipeline** | Browser Canvas engine by default + optional local `rembg` backend | Zero latency and zero server cost for 90% of product photos; keeps advanced semantic segmentation opt-in without bloating core dependencies. |
| **Dual Runtime Mode** | Local Python + SQLite backend **with automatic Static Demo fallback (`localStorage`)** | Protects user privacy during real personal use (photos never leave the user's machine), while enabling an instant, zero-cost, cold-start-free public portfolio demo on GitHub Pages / Vercel. |
| **Frontend Stack** | Vanilla ES Modules + HTML5 Canvas + CSS Variables | Eliminates bundler complexity and keeps total payload tiny for fast mobile PWA loading and responsive pointer/touch gestures. |
| **Backend Stack** | Python standard library (`ThreadingHTTPServer` + `sqlite3`) | Zero mandatory third-party packages—runs out of the box with a single Python command. |

---

## Architecture Overview

```text
smart-wardrobe/
├── frontend/                   # Static PWA (also deployed directly to GitHub Pages / Vercel)
│   ├── index.html              # Split-screen Walk-in Closet + Fitting Studio layout
│   ├── css/styles.css          # Responsive editorial theme + mobile navigation
│   ├── js/
│   │   ├── app.js              # App state, views, modals, event bindings
│   │   ├── api.js              # Dual-mode API client (REST backend <-> localStorage Demo Sandbox)
│   │   ├── canvas.js           # Interactive 2D fitting board (drag, resize, pinch, PNG export)
│   │   ├── matting.js          # Client-side background removal, Magic Wand, Eraser, color extractor
│   │   ├── categories.js       # Body-zone anchor rules, fashion palette, color harmony engine
│   │   ├── mannequins.js       # 3 scalable SVG mannequin silhouettes
│   │   ├── demoData.js         # 60 real cutout garments with bilingual metadata for public demo mode
│   │   ├── i18n.js             # Bilingual EN / ZH localization & garment-name translator
│   ├── assets/showcase/        # 60 privacy-safe real garment cutout PNGs (garments only)
│   ├── manifest.json           # PWA manifest
│   └── sw.js                   # Offline shell Service Worker
├── backend/                    # Self-hosted zero-dependency Python REST & SQLite server
│   ├── server.py               # ThreadingHTTPServer static host + JSON API
│   ├── database.py             # SQLite CRUD for items, models, outfits, settings
│   ├── matting.py              # Optional local AI garment segmentation (rembg + Pillow)
│   └── tryon_service.py        # Pluggable external AI Virtual Try-On adapters
├── .github/workflows/pages.yml # Automated GitHub Pages deployment for frontend/
├── vercel.json                 # Zero-config Vercel static deployment
└── requirements-optional.txt   # Optional packages for local AI garment segmentation
```

---

## Quick Start (Local Full-Stack Mode)

No external Python dependencies are required for the core app (Python 3.10+):

```bash
git clone https://github.com/ceciliazheng1106-crypto/smart-wardrobe.git
cd smart-wardrobe
python -m backend.server 0.0.0.0 8000
```

Then open **`http://127.0.0.1:8000`** in your browser.
- To test the **Static Demo Sandbox** locally without backend storage, open `http://127.0.0.1:8000/?demo=1&lang=en`.
- To enable optional local AI garment segmentation:
  ```bash
  pip install -r requirements-optional.txt
  ```

---

## Privacy & Data Safety

In local full-stack mode, all uploaded garment images, full-body photos, outfits, and API settings are stored strictly on your local disk (`data/wardrobe.db` and `data/uploads/`), which are git-ignored by default. In the online Static Demo, all interactions stay isolated inside each visitor's browser `localStorage`.
