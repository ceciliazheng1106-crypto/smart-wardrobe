<div align="center">

# Atelier · Smart Wardrobe & Interactive Virtual Fitting Studio (PWA)

**English** | [简体中文](./README_zh.md)

*A mobile-first, privacy-focused digital wardrobe and 2D virtual fitting studio — organize real garments across a walk-in closet layout, style outfits with zero-latency layering and proportion control, preview looks against live local weather and real photo-spot backdrops, and build your personal OOTD lookbook.*

[![Live Interactive Demo](https://img.shields.io/badge/Live_Demo-Try_in_Browser-2C2621?style=for-the-badge)](https://ceciliazheng1106-crypto.github.io/smart-wardrobe/)
[![Zero-Dependency Backend](https://img.shields.io/badge/Backend-Python_Stdlib_%2B_SQLite-3776AB?style=for-the-badge)](#architecture-overview)
[![PWA Ready](https://img.shields.io/badge/Mobile-PWA_Installable-C67C4E?style=for-the-badge)](#getting-started-from-download-to-daily-use)

<br />

<img src="./docs/screenshots/01_closet_studio.jpg" alt="Atelier Walk-in Closet and Fitting Studio Overview" width="88%" />

</div>

---

## Why I Built Atelier (Product Motivation)

Most people only wear a small fraction of the clothes they already own. Pieces get buried in closets, physically trying on multiple layered combinations every morning drains time and energy, and planning outfits for changing weather or tomorrow's photo spot is mostly guesswork.

**Atelier** solves this with a split-screen **Walk-in Closet + Interactive Fitting Canvas** designed for effortless everyday styling—running privately on your own machine with zero mandatory third-party dependencies, while offering an instant browser-based Demo Sandbox with 60 real cutout garments and one-click **EN / 中文** switching.

---

## Feature Walkthrough

### 1. Walk-in Closet & Zero-Latency Split-Screen Styling
- **Full-Category Vertical Closet (Left)**: Mirrors a real walk-in closet from top to bottom—**Top Shelf** (hats, bags, accessories), **Upper Rail** (tops, outerwear, dresses, scarves), **Lower Rail** (pants, skirts), and **Shoe Rack**.
- **Instant Try-On (Right)**: Click any garment in the closet to place it onto the fitting studio with zero latency—no physically changing clothes, no tedious drag-hunting across tabs.

### 2. Live Weather Reference, Proportion Fine-Tuning & 7 Real Photo-Spot Backdrops
- **Live Local & Travel Weather**: Powered by the free, keyless [Open-Meteo API](https://open-meteo.com/). Switch cities anytime to check real-time temperature, daily low–high range, and a practical layering suggestion before choosing tomorrow's outfit.
- **Realistic Proportion Control**: Because real garment cutouts come from photos taken at different scales, every piece on the canvas supports **free corner-drag resizing, positioning, rotation, horizontal flip, and layer ordering**—so you can easily align trouser waist width with top width for true-to-life proportions.
- **7 Built-in Real Photo-Spot Backgrounds + Custom Upload**: Switch between **Studio, Green Park, Warm Café, City Street, Seaside, Manor Estate, and Classic Courtyard**—or upload a real photo of tomorrow's destination to check whether your outfit harmonizes with the actual environment.
- **Random Inspiration (`Shuffle`) & Live Color Harmony**: Stuck on what to wear? Click **Shuffle** to auto-compose a look from your existing closet, while the live Color Harmony bar evaluates your active color palette and explains why the colors work together.

<div align="center">
<table>
  <tr>
    <td align="center" width="50%">
      <img src="./docs/screenshots/02_proportion_resize.jpg" alt="Proportion fine-tuning, live weather, and color harmony" width="100%" /><br />
      <sub><b>Live Weather, Proportion Control & Color Harmony</b><br />Fine-tune garment scale and waist-to-top alignment with real-time palette feedback</sub>
    </td>
    <td align="center" width="50%">
      <img src="./docs/screenshots/03_real_cafe_scene.jpg" alt="Real Warm Café photo-spot background preview" width="100%" /><br />
      <sub><b>Real Photo-Spot Backdrop Preview</b><br />Preview tomorrow's outfit directly against a real café, park, seaside, or custom location photo</sub>
    </td>
  </tr>
</table>
</div>

### 3. Complete Wardrobe Management, Batch/URL Import & AI + Manual Cutout Studio
- **All Items Management**: Filter your full wardrobe by category, season, color family, or keyword; edit metadata, favorite staples, delete items, or launch **Re-Cutout / Manual Erase** on any existing piece in place.
- **Frictionless Import**: Drag and drop multiple local photos or shopping screenshots at once, or paste a direct product image URL to fetch and import smoothly.
- **Smart Cutout Pipeline**: Combines instant browser-side background removal, **Magic Wand**, adjustable-size **Eraser**, and automatic **17-color dominant palette detection**—plus optional local **AI garment segmentation** (`rembg` `u2net_cloth_seg` + `isnet`) that cleanly isolates tops, bottoms, or dresses even from full-body photos.

<div align="center">
  <img src="./docs/screenshots/04_all_items.jpg" alt="All Items Wardrobe Grid" width="94%" />
  <br /><br />
  <table>
    <tr>
      <td align="center" width="52%">
        <img src="./docs/screenshots/05_cutout_eraser.jpg" alt="AI and Manual Cutout Studio" width="100%" /><br />
        <sub><b>AI & Manual Cutout / Eraser Studio</b><br />One-click AI segmentation, Magic Wand, adjustable Eraser & auto color tagging</sub>
      </td>
      <td align="center" width="48%">
        <img src="./docs/screenshots/06_batch_upload_url.jpg" alt="Batch Upload and URL Fetch" width="100%" /><br />
        <sub><b>Batch Local Upload & Product URL Import</b><br />Drag-and-drop multiple photos or paste an image URL to add garments effortlessly</sub>
      </td>
    </tr>
  </table>
</div>

### 4. Temperature-Organized OOTD Lookbook, Mobile PWA & Privacy-First Settings
- **Your Ready-to-Wear Lookbook**: Save favorite combinations by temperature and occasion so you never waste time rebuilding outfits from scratch. Any saved OOTD can be loaded back into the fitting studio in one click to remix accessories or test it against a brand-new destination background.
- **Mobile PWA Experience**: Open seamlessly on your phone over local Wi-Fi (or via the hosted URL), scroll vertically through hanging racks, pinch-to-zoom garments, and install to your home screen like a native app.
- **Real Fit Model & Pluggable AI Try-On**: Use the privacy-masked real fit model or upload your own full-body photo; optionally plug in DashScope, Replicate (IDM-VTON), or a custom HTTP webhook for realistic AI virtual try-on renders.

<div align="center">
  <img src="./docs/screenshots/07_lookbook_ootd.jpg" alt="OOTD Lookbook" width="94%" />
  <br /><br />
  <table>
    <tr>
      <td align="center" width="34%">
        <img src="./docs/screenshots/08_mobile_iphone.jpg" alt="Mobile PWA on iPhone" width="100%" /><br />
        <sub><b>Mobile PWA on iPhone</b><br />Scroll hanging racks smoothly on mobile</sub>
      </td>
      <td align="center" width="66%">
        <img src="./docs/screenshots/09_models_pwa_settings.jpg" alt="Models, Mobile LAN Access, and AI Try-On Settings" width="100%" /><br />
        <sub><b>Models, LAN PWA Sync & Optional AI Try-On Settings</b><br />Local-first privacy with one-click JSON backup and pluggable AI adapters</sub>
      </td>
    </tr>
  </table>
</div>

---

## Product & Architecture Trade-offs

| Decision | Chosen Approach | Rationale |
| :--- | :--- | :--- |
| **Cutout Pipeline** | Browser Canvas engine by default + optional local `rembg` AI backend | Instant zero-cost cutouts for most product photos; keeps neural garment segmentation opt-in without heavy mandatory dependencies. |
| **Dual Runtime Mode** | Local Python + SQLite backend **with automatic Static Demo fallback (`localStorage`)** | Protects user privacy in daily personal use (personal photos never leave your machine), while powering a zero-cost, cold-start-free online demo on GitHub Pages / Vercel. |
| **Weather Integration** | Keyless client-side Open-Meteo API with offline fallback | Zero API-key setup for users and works directly on static hosting without a proxy server. |
| **Frontend Stack** | Vanilla ES Modules + HTML5 Canvas + CSS Variables | Eliminates bundler complexity, keeps mobile PWA payload tiny, and gives direct control over pointer & pinch-to-zoom gestures. |
| **Backend Stack** | Python standard library (`ThreadingHTTPServer` + `sqlite3`) | Zero required third-party packages — runs immediately out of the box with a single Python command. |

---

## Architecture Overview

```text
smart-wardrobe/
├── frontend/                   # Static PWA (auto-deployed to GitHub Pages / Vercel)
│   ├── index.html              # Split-screen Walk-in Closet + Fitting Studio layout
│   ├── css/styles.css          # Responsive editorial theme + mobile PWA navigation
│   ├── assets/
│   │   ├── showcase/           # 60 real garment cutout PNGs + default 0–10°C OOTD look
│   │   ├── scenes/             # 6 real photographic photo-spot backgrounds
│   │   └── models/             # Privacy-safe face-masked real fit model
│   ├── js/
│   │   ├── app.js              # App state, views, modals, weather & scene wiring
│   │   ├── api.js              # Dual-mode client (REST backend <-> localStorage Demo Sandbox)
│   │   ├── canvas.js           # 2D fitting canvas (drag, resize, pinch, scene bg, HD PNG export)
│   │   ├── matting.js          # Browser background removal, Magic Wand, Eraser, color extractor
│   │   ├── categories.js       # Body-zone anchor rules, 17-color palette, color harmony engine
│   │   ├── weather.js          # Keyless Open-Meteo live weather & dressing advice service
│   │   ├── scenes.js           # 7 real scene presets + custom photo-spot upload support
│   │   ├── mannequins.js       # Built-in privacy-masked real fit model
│   │   ├── demoData.js         # 60 real cutout garments + default 0–10°C OOTD seed
│   │   └── i18n.js             # Full EN / ZH UI + automatic garment & outfit title translation
│   ├── manifest.json           # PWA manifest
│   └── sw.js                   # Offline shell Service Worker
├── backend/                    # Self-hosted zero-dependency Python REST & SQLite server
│   ├── server.py               # ThreadingHTTPServer static host + JSON API
│   ├── database.py             # SQLite CRUD for items, models, outfits, settings
│   ├── matting.py              # Optional local AI garment segmentation + robust URL fetcher
│   └── tryon_service.py        # Pluggable AI Virtual Try-On adapters (DashScope / Replicate / Webhook)
├── docs/screenshots/           # README feature screenshots
├── .github/workflows/pages.yml # Automated GitHub Pages deployment
├── vercel.json                 # Zero-config Vercel static deployment
└── requirements-optional.txt   # Optional packages for local AI garment segmentation
```

---

## Getting Started: From Download to Daily Use

### Option 1: Try Instantly in Your Browser (Zero Installation)
Open the **[Live Interactive Demo](https://ceciliazheng1106-crypto.github.io/smart-wardrobe/)**.
- Opens directly onto a curated **0–10°C Winter Commute OOTD** with 60 real cutout garments, 7 real photo-spot backgrounds, live weather lookup, and one-tap **EN / 中文** switching.
- All changes stay completely private in your own browser's `localStorage`.

### Option 2: Self-Host Your Private Wardrobe Locally (Windows / macOS / Linux)
1. **Install Python 3.10+** from [python.org](https://www.python.org/downloads/) *(Windows users: check **"Add Python to PATH"** during installation)*.
2. **Download the project**:
   - Click the green **`<> Code`** button above → **`Download ZIP`** → unzip to any folder; **or** clone via Git:
     ```bash
     git clone https://github.com/ceciliazheng1106-crypto/smart-wardrobe.git
     cd smart-wardrobe
     ```
3. **Launch the local server**:
   - **Windows**: Double-click **`start.bat`**.
   - **macOS / Linux / Terminal**:
     ```bash
     python3 -m backend.server 0.0.0.0 8000
     ```
4. **Open in browser**: Visit **`http://127.0.0.1:8000`**.
5. **Install on your phone (PWA)**:
   - Connect your phone and computer to the same Wi-Fi, copy the LAN URL shown under **Models & Settings**, open it in Safari/Chrome on your phone, and tap **"Add to Home Screen"**.

### Option 3: Enable Optional AI Features (Local Mode)
- **Local Deep AI Garment Segmentation** (cleanly separates tops, bottoms, or dresses even from full-body photos):
  ```bash
  pip install -r requirements-optional.txt
  ```
- **Realistic AI Virtual Try-On**: Open **Models & Settings → AI Virtual Try-On Adapter**, pick DashScope, Replicate (IDM-VTON), or a custom HTTP webhook, and enter your API key.

---

## Privacy & Data Safety

- **Local Mode**: All garment cutouts, full-body photos, saved outfits, and API settings stay strictly on your local disk (`data/wardrobe.db` and `data/uploads/`, excluded via `.gitignore`) and support one-click JSON backup.
- **Public Demo Mode**: Uses privacy-safe garment cutouts and a face-masked fit model only; all visitor edits remain isolated in their local browser storage.
