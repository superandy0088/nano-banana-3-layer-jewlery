<div align="center">

# AURELIA — Nano Banana 3 Independent-Layer Jewellery Atelier

**A zero-mesh React + WebGL 2.5D interactive fine-jewellery lookbook powered by pixel-locked photographic layers and 4 real-time visual perception maps.**

[![React 18](https://img.shields.io/badge/React-18.3-171514?style=flat-square&logo=react&logoColor=61DAFB)](https://react.dev/)
[![WebGL GLSL](https://img.shields.io/badge/WebGL-Custom_GLSL_Shader-171514?style=flat-square&logo=webgl&logoColor=F2C97D)](src/webgl/LayerCompositor.js)
[![Vite 6](https://img.shields.io/badge/Vite-6.0-171514?style=flat-square&logo=vite&logoColor=BD34FE)](https://vite.dev/)
[![Nano Banana 3](https://img.shields.io/badge/Technique-Nano_Banana_3_Layers-171514?style=flat-square&logo=google&logoColor=78F4FF)](https://x.com/xueyu1125/status/2131252642190180817)

<br />

<img src="docs/images/hero-day-night.jpg" alt="AURELIA Day Travertine Studio vs Night Candlelit Lounge" width="100%" />

*Real-time WebGL cross-fade between **Day (Travertine Studio)** and **Night (Candlelit Lounge)** across 7 independently toggleable jewellery layers.*

</div>

---

## Inspiration & Credits

This local React + WebGL demo recreates the interactive **independent-layer + perception-map** showcase popularized on X:

| Reference | Author / Source | Link |
| :--- | :--- | :--- |
| **Featured X Post** | 雪瑜 (`@xueyu1125`) — *"这是我看过Nano Banana 3 独立图层最好的展示方式🎉"* | [View Post on X](https://x.com/xueyu1125/status/2131252642190180817) |
| **Original Creator Post** | `genevieveh@` (`@genevieve__h`) — *"10 items into 74 layers: 4K close-ups, shadows, alt angles, and four unique maps"* | [View Original Post on X](https://x.com/genevieve__h/status/2131053235947606185) |
| **Original Live Demo** | **Karmelita Fine Jewellery** | [karmelita.ai.studio](https://karmelita.ai.studio/) |
| **Visual Perception Guide** | Author's follow-up thread linking Google AI Studio's *Promptable Visual Perception with Nano Banana 3* | [View Thread on X](https://x.com/genevieve__h/status/2131053700617580837) |

---

## Visual Overview

### 1. Hold `Spacebar` — 5-Column 3D Layer Map Inspector
Holding `Spacebar` (or clicking the top-right **Layers** icon) splits the live WebGL viewport into a draggable 5-way comparison of **`PHOTOGRAPH` | `NORMALS` | `DEPTH` | `MATERIALS` | `INSTANCES`**, paired with a real-time cursor metric readout (`0.61 m / Diamond`). Toggling any piece off removes it dynamically across **every** perception map at once.

<img src="docs/images/perception-maps-inspector.jpg" alt="5-Column 3D Layer Map Inspector" width="100%" />

### 2. Independent Layer Decomposition & 4K Macro Close-Ups
Instead of pasting flat stickers onto a background, each piece is blended from a pixel-locked photographic pair (`bare` ↔ `full`) using a feathered alpha + contact-shadow mask — preserving authentic skin indentation, bounce light, and cast shadows.

<img src="docs/images/layer-decomposition-grid.jpg" alt="Bare Hand, Selective 2-Piece Composite, Full 7-Piece Stack, and 4K Macro" width="100%" />

---

## Why Independent Layers Instead of 3D Meshes?

Traditional WebGL e-commerce relies on heavy `.glb`/`.gltf` meshes, skinning rigs, and environment probes that struggle to look photorealistic on human skin. Nano Banana 3's **pixel-locked independent layers + perception maps** flip the pipeline:

| Dimension | Traditional 3D WebGL (`.gltf` / Three.js) | Nano Banana 3 Layered 2.5D (This Project) |
| :--- | :--- | :--- |
| **Skin & Lighting Realism** | Synthetic PBR approximation; hard to match pores, subsurface scattering, & soft contact shadows | **100% editorial studio photography** — real skin pores, cloth/stone grain, and true cast shadows |
| **Diamond Fire & Relighting** | Heavy multi-bounce raytracing or baked cubemaps | **Tangent-space Normal Map + Material ID + Flare Map** driving real-time specular sheen & 4-point diffraction starbursts in a single fragment pass |
| **Camera Depth Feel** | Full 3D orbit (often uncovers mesh seams) | **Depth-map-driven 2.5D parallax** that shifts foreground fingers/rings more than the backdrop |
| **Per-Item Hit Testing** | CPU raycasting against triangle meshes | **O(1) pixel lookup** on a packed Instance ID map (`maps_perception.png`) |
| **Runtime Payload** | 15–50 MB high-poly meshes + HDRIs + shaders | **11 compact WebP/PNG textures** composited on a single full-screen quad (`2 triangles`) at 60 FPS |

---

## System Architecture

### 1. Asset & Perception Map Generation Pipeline

All 11 GPU textures are derived from a single pixel-locked `1344 × 756` photographic studio base:

```mermaid
flowchart LR
    A["1. Bare Hand Base\n(Day Travertine Studio)"] --> B["Pixel-Locked Full Stack\n(+7 Jewellery Pieces)"]
    A --> C["Pixel-Locked Night Base\n(Candlelit Mahogany)"]
    B --> D["Pixel-Locked Night Stack\n(Relit 7 Pieces)"]
    B --> E["OpenGL Normal Map\n(Full + Bare)"]
    B --> F["Linear Depth Map\n(Full + Bare)"]

    A & B & E & F --> G["Computer-Vision Diff &\nMask Extraction (Python)"]
    G --> H["masks_wrist.png\n(R: b1, G: b2, B: b3)"]
    G --> I["masks_rings.png\n(R: r1, G: r2, B: r3, A: r4)"]
    G --> J["maps_perception.png\n(R: MatBare, G: MatFull,\nB: InstanceID, A: Flare)"]
    G --> K["7× Transparent PNG\nTray Cutout Thumbnails"]
```

### 2. Real-Time WebGL Fragment Shader Pipeline

Every frame runs a single full-screen quad (`src/webgl/LayerCompositor.js`) executing 6 stages per pixel:

```mermaid
flowchart TD
    U["Uniforms: uPointer, uTime, uNightMix,\nuWristOn[3], uRingsOn[4], uZoom, uFocus, uInspectMix, uSplitX"] --> S1

    S1["Stage 1 · Cover-Fit UV + Macro Zoom\nMaps screen coords to 16:9 image space"] --> S2
    S2["Stage 2 · 2.5D Depth Parallax\nDisplaces UV proportional to (depth - 0.45) * uPointer"] --> S3
    S3["Stage 3 · Independent Layer Masking\nitemAlpha = dot(wristMask, uWristOn) + dot(ringsMask, uRingsOn)"] --> S4

    S4["Stage 4 · Synchronized Layer Blending\n• Photo: mix(day/night Bare, Full, itemAlpha)\n• Normals: mix(normalsBare, normalsFull, active)\n• Depth: mix(depthBare, depthFull, active)\n• Material & Instance: gated by active toggle"] --> S5

    S5["Stage 5 · Physics-Inspired Relighting\n• Skin/Table soft moving studio key light\n• 18k Gold & Platinum Blinn-Phong specular\n• Diamond 4-point optical starburst diffraction\n• Hover rim highlight"] --> S6

    S6{"Stage 6 · Inspector Active?\n(Hold Spacebar)"}
    S6 -- "No" --> OUT1["Final Lit Photograph"]
    S6 -- "Yes (sx < uSplitX)" --> OUT1
    S6 -- "Yes (sx >= uSplitX)" --> OUT2["4-Band Map Wipe:\nNORMALS | DEPTH | MATERIALS | INSTANCES"]
```

### 3. Dual-Path Interaction & Zero-Stall Hit Testing

Calling `gl.readPixels()` on every `pointermove` stalls the GPU pipeline. Instead, `LayerCompositor` mirrors `maps_perception.png`, `depth_bare.webp`, and `depth_full.webp` into tiny `672 × 378` offscreen 2D buffers on startup for instant CPU queries:

```mermaid
flowchart LR
    M["Pointer Move / Click\n(screenX, screenY)"] --> GPU["WebGL Uniform uPointer\n→ 2.5D Parallax + Moving Light"]
    M --> CPU["Offscreen CPU Sampler\nscreenToImageUv() → 672×378 Buffer"]
    CPU --> H["Instance ID (1..7)\nGated by activeMap[]"]
    CPU --> D["Metric Depth (0.44m–1.46m)\n+ Material Label (0..6)"]
    H --> T1["Hover Tooltip & Shader Rim Glow"]
    H --> T2["Click → 4K Macro Close-up"]
    D --> T3["Live Inspector HUD\n(e.g. 0.61 m / Diamond)"]
```

---

## Texture Atlas & Channel Packing

All GPU assets live under [`public/assets/`](public/assets/) and bind to 11 WebGL texture units (`TEXTURE0`–`TEXTURE10`):

| Unit | File | Format | Filtering | Role & Channel Packing |
| :---: | :--- | :---: | :---: | :--- |
| `0` | `base_day_bare.webp` | RGB WebP | `LINEAR` | Sunlit travertine studio — completely bare hand (0 pieces) |
| `1` | `base_day_full.webp` | RGB WebP | `LINEAR` | Pixel-locked sunlit studio — all 7 jewellery pieces + contact shadows |
| `2` | `base_night_bare.webp` | RGB WebP | `LINEAR` | Candlelit mahogany evening lounge — bare hand |
| `3` | `base_night_full.webp` | RGB WebP | `LINEAR` | Pixel-locked candlelit lounge — all 7 pieces relit under candlelight |
| `4` | `normals_bare.webp` | RGB WebP | `LINEAR` | OpenGL tangent-space surface normals of the bare hand (`#8080FF` wall, `#80FF80` table) |
| `5` | `normals_full.webp` | RGB WebP | `LINEAR` | OpenGL tangent-space surface normals including all 7 pieces' facets & prongs |
| `6` | `depth_bare.webp` | RGB WebP | `LINEAR` | Smooth linear monocular depth map of the bare hand |
| `7` | `depth_full.webp` | RGB WebP | `LINEAR` | Smooth linear monocular depth map including all 7 pieces |
| `8` | `masks_wrist.png` | RGBA PNG | `LINEAR` | Soft feathered item + cast-shadow alpha masks — **R**: `b1`, **G**: `b2`, **B**: `b3`, **A**: wrist union |
| `9` | `masks_rings.png` | RGBA PNG | `LINEAR` | Soft feathered item + cast-shadow alpha masks — **R**: `r1`, **G**: `r2`, **B**: `r3`, **A**: `r4` |
| `10` | `maps_perception.png` | RGBA PNG | `NEAREST` | Packed perception lookup — **R**: `matBare × 36`, **G**: `matFull × 36`, **B**: `instanceId × 32`, **A**: diamond `flare` intensity |

### Material ID Segmentation Palette (`maps_perception.png`)

| ID | Encoded Value (`R`/`G`) | Day Label | Night Label | Inspector Swatch | Shader Behavior |
| :---: | :---: | :--- | :--- | :---: | :--- |
| `0` | `0` | Plaster Wall | Lounge Backdrop | `#151517` | Static far-field background |
| `1` | `36` | Travertine | Mahogany | `#2A2825` | Ground plane depth gradient |
| `2` | `72` | Skin | Skin | `#6C5242` | Subtle warm directional sheen (`pow(N·H, 14)`) |
| `3` | `108` | Fingernail | Fingernail | `#AC8B7C` | Soft glossy highlight |
| `4` | `144` | 18k Yellow Gold | 18k Yellow Gold | `#E8B547` | Warm gold specular glint (`pow(N·H, 42)`) |
| `5` | `180` | 18k White Gold | 18k White Gold | `#C0D5EC` | Cool platinum specular glint (`pow(N·H, 42)`) |
| `6` | `216` | Diamond | Diamond | `#75F5FF` | High-fire core glint + 4-point spectral diffraction starburst |

---

## Interactive Controls & UX Matrix

| Interaction | Trigger | Underlying Map / Mechanism |
| :--- | :--- | :--- |
| **2.5D Parallax & Moving Light** | Move cursor across canvas | `depth_full.webp` UV displacement + `normals_full.webp` virtual studio light vector `L` |
| **Toggle Individual Pieces** | Click any thumbnail (bottom-left) | Smoothly lerps `uWristOn[0..2]` / `uRingsOn[0..3]` across photo, shadows, normals, depth, materials, and instances |
| **Clear / Wear All** | Click `CLEAR ALL` / `WEAR ALL` (bottom-right) | Animates all 7 mask uniforms simultaneously (`0.0` ↔ `1.0`) |
| **Day / Night Lighting** | Click **Sun** / **Moon** icons (top-right) | Cross-fades `uNightMix` (`0.0` ↔ `1.0`), relighting tints, sparkle boost, and UI theme |
| **3D Layer Map Inspector** | **Hold `Spacebar`** or click **Layers** icon (top-right) | Blends `uInspectMix` (`0.0` → `1.0`) into 5 draggable columns + live CPU metric depth/material HUD |
| **Resize Inspector Split** | Drag circular `<->` handle horizontally | Updates `uSplitX` (`8%`–`64%`) in real time |
| **4K Macro Close-Up** | Click any worn piece on the hand (or double-click thumbnail) | `maps_perception.png` Instance ID hit-test → dedicated 4K macro photo or live WebGL zoom (`2.35×`–`3.8×`) |
| **Alternate Angle & Stack Toggle** | `Alternate view` thumbnail · `SHOW WITH STACK` / `SHOW SOLO` | Swaps `r2_primary.webp` ↔ `r2_alt.webp` or isolates/restores surrounding stack layers live in WebGL |
| **Navigate Pieces & Bag** | `←` / `→` arrows · `Esc` · `PURCHASE` / Bag icon | Cycles all 7 pieces in macro mode and manages the slide-over `Selection` drawer |

---

## 7-Piece Collection Catalog

| # | Piece ID | Title | Mask Channel | Metal | Stones | Price | Macro Mode |
| :-: | :--- | :--- | :---: | :--- | :--- | :---: | :--- |
| 1 | `b1_paperclip` | **Pavé Paperclip Bracelet** | `masks_wrist.R` | 18k Yellow Gold | 1.85 ct Pavé Round Brilliant, F VS1 | `$9,400` | Live WebGL Macro + Detail |
| 2 | `b2_gold_bangle` | **Collar Solitaire Bangle** | `masks_wrist.G` | 18k Yellow Gold | 0.28 ct Flush Round Brilliant, E VVS2 | `$7,600` | Live WebGL Macro + Clasp |
| 3 | `b3_pave_bangle` | **Pavé Hinged Bangle** | `masks_wrist.B` | 18k White Gold | 3.40 ct Continuous Pavé, E VVS1 | `$16,200` | Live WebGL Macro + Channel |
| 4 | `r1_thumb_band` | **Sculpted Dome Band** | `masks_rings.R` | 18k Yellow Gold | 0.22 ct Flush Round Brilliant, F VVS2 | `$3,800` | Live WebGL Macro + Profile |
| 5 | `r2_index_solitaire` | **Crown Round Solitaire** | `masks_rings.G` | 18k White Gold | 1.50 ct Round Brilliant, E VVS1 | `$11,800` | **Dedicated 4K Macro + Three-Quarter** & Live Stack |
| 6 | `r3_index_midi` | **Slim Midi Solitaire** | `masks_rings.B` | 18k Yellow Gold | 0.32 ct Bezel Round Brilliant, F VS1 | `$2,950` | Live WebGL Macro + Bezel |
| 7 | `r4_middle_pave` | **Twin Pavé Eternity Band** | `masks_rings.A` | 18k White Gold | 1.15 ct Shared-Prong Pavé, E VVS2 | `$6,400` | Live WebGL Macro + Pavé Rows |

---

## Tech Stack

| Layer | Technology | Purpose |
| :--- | :--- | :--- |
| **UI Framework** | **React 18** (`src/App.jsx`, `src/components/*`) | State orchestration for active layers, lighting, macro close-ups, inspector split, and selection bag |
| **Graphics Engine** | **Raw WebGL + Custom GLSL Fragment Shader** (`src/webgl/LayerCompositor.js`) | Zero-dependency 60 FPS multi-layer compositor, 2.5D depth parallax, specular/starburst lighting, and 5-column inspector |
| **Build Tooling** | **Vite 6** + `@vitejs/plugin-react` | Standard modern local dev server & production bundler |
| **Zero-Install Runner** | **Python 3 `http.server`** (`server.py`) + **`preview.html`** | Runs the exact same `src/*.jsx` React modules locally even on machines without Node.js installed |
| **Asset Pipeline** | **Nano Banana 3** + **Python (`Pillow` + `NumPy`)** | Pixel-locked base/night/normal/depth generation, soft-shadow diff masking, RGBA channel packing, and cutout thumbnails |

---

## Repository Structure

```text
nano-banana-3-layer-jewlery/
├── docs/
│   └── images/                        # Visual showcase graphics embedded in README
│       ├── hero-day-night.jpg
│       ├── perception-maps-inspector.jpg
│       └── layer-decomposition-grid.jpg
├── public/
│   └── assets/                        # 11 GPU textures, close-ups, thumbnails & metadata
│       ├── base_day_bare.webp         # Day bare hand base (1344×756)
│       ├── base_day_full.webp         # Day full 7-piece stack
│       ├── base_night_bare.webp       # Night candlelit bare hand base
│       ├── base_night_full.webp       # Night candlelit 7-piece stack
│       ├── normals_bare.webp          # OpenGL tangent-space normal map (bare)
│       ├── normals_full.webp          # OpenGL tangent-space normal map (full)
│       ├── depth_bare.webp            # Linear depth map (bare)
│       ├── depth_full.webp            # Linear depth map (full)
│       ├── masks_wrist.png            # RGBA packed bracelet + shadow masks
│       ├── masks_rings.png            # RGBA packed ring + shadow masks
│       ├── maps_perception.png        # RGBA packed materials, instances & flare hotspots
│       ├── layers_meta.json           # Normalized per-piece bounding boxes & centers
│       ├── closeups/                  # Dedicated 4K macro primary & three-quarter views
│       └── thumbs/                    # 7 transparent PNG cutout thumbnails for the tray
├── src/
│   ├── webgl/
│   │   └── LayerCompositor.js         # Custom WebGL shader engine & offscreen CPU sampler
│   ├── components/
│   │   ├── StageCanvas.jsx            # Canvas host, pointer hit-testing & macro photo layer
│   │   ├── TopBar.jsx                 # Brand wordmark, Day/Night, Layers & Bag controls
│   │   ├── PieceTray.jsx              # Bottom-left layer toggles & CLEAR/WEAR ALL
│   │   ├── InspectorOverlay.jsx       # 5-column labels, draggable split handle & depth HUD
│   │   ├── CloseupPanel.jsx           # Left editorial spec sheet, alt angle & stack toggle
│   │   └── BagDrawer.jsx              # Slide-over Selection drawer
│   ├── data/
│   │   └── pieces.js                  # 7-piece jewellery catalog, zoom targets & material names
│   ├── styles/
│   │   └── app.css                    # Editorial luxury typography, themes & responsive layout
│   ├── App.jsx
│   └── main.jsx
├── index.html                         # Standard Vite entry point
├── preview.html                       # Zero-build React 18 ESM/Babel entry point for server.py
├── server.py                          # Optional zero-install Python 3 local server
├── package.json
└── vite.config.js
```

---

## Quick Start

### Option A — Standard Vite + React (Node.js 18+)

```bash
git clone https://github.com/superandy0088/nano-banana-3-layer-jewlery.git
cd nano-banana-3-layer-jewlery
npm install
npm run dev
```

Open **http://localhost:5173** in your browser.

### Option B — Zero-Install Local Preview (Python 3 Only)

If you don't have Node.js installed, you can still run the exact same `src/*.jsx` React application immediately using Python 3:

```bash
git clone https://github.com/superandy0088/nano-banana-3-layer-jewlery.git
cd nano-banana-3-layer-jewlery
python server.py 5173
```

Then open **http://localhost:5173** in your browser.
