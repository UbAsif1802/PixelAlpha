# LETTERPIXEL

**Interactive Typography Studio** — transforms uploaded photographs (`JPG`, `JPEG`, `PNG`, `WEBP`) into pure black-and-white (`#000000` / `#FFFFFF`) artwork constructed entirely from English alphabet letters, featuring a real-time circular magnifying lens.

## Features

- **Image-to-Typography Engine**: Client-side luminance analysis (`OffscreenCanvas` with `<canvas>` fallback), brightness/contrast controls, unsharp + Sobel detail preservation, and Floyd-Steinberg dithering mapped to per-character ink weight.
- **Strict Pure Monochrome & Alphabet Rules**: Renders only `#FFFFFF` English letters (`A–Z`, `a–z`, `A–z`, or sanitized custom letters) on `#000000` background.
- **Interactive Optical Magnifier**: Dedicated overlay canvas driven by `requestAnimationFrame` with smooth cursor/touch interpolation, rendering vector-crisp magnified characters (`1×–8×`) inside an adjustable circular lens.
- **Live Customization & Exports**: Real-time adjustments for density, resolution, detail, brightness, contrast, font size, spacing, character set, and distribution (`Consistent` / `Randomized`), plus high-resolution **PNG** export, **TXT** export, and **Fullscreen** mode.

## Tech Stack

- React 19 + TypeScript
- Vite + Tailwind CSS v4
- HTML5 Canvas 2D / OffscreenCanvas

## Local Development

```bash
npm install
npm run dev
```

## Build & Test

```bash
npm run build
```
