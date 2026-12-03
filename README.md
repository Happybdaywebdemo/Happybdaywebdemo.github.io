# Happy Birthday Wish Web

Interactive 3D birthday celebration and cake-cutting web app built with **React**, **TypeScript**, **Three.js**, **Framer Motion**, and **Tailwind CSS**.

**Live Demo:** https://happybdaywebdemo.github.io/

---

## Highlights

- **3D Scene & Lighting (`Three.js`)**
  - Dark-room hanging Edison bulb switch that illuminates overhead fairy-light garlands, warm spotlights, and drifting golden embers.
  - Procedural `ExtrudeGeometry` chef knife & wax-seal envelope, separable 43° layered 3D cake wedge, `"18"` candles with flickering `PointLight`s, and `InstancedMesh` frosting pearls & caramel drips.
  - Responsive camera framing for mobile portrait and desktop screens, plus drag-to-orbit inspection after cutting the cake.
- **Interactive Flow**
  - Tap/pull the hanging bulb to turn on the lights and start background audio.
  - Playful `Yes / No` prompt with an evasive floating `No` button.
  - Candle blow-out via touch-and-hold wind gauge or live Web Audio `AnalyserNode` microphone input.
  - Swipe-to-slice cake mechanic with 3D particle fireworks and confetti.
  - Sealed envelope opening into a framed portrait card and line-by-line animated message.
- **Audio & Performance**
  - Custom track playback (`public/audio/blue-yung-kai.aac`) paired with synthesized Web Audio sound effects and an automatic melody fallback.
  - `InstancedMesh` batching, shared geometries/materials, `1.5` max DPR cap, and DOM-ref HUD gauges for smooth 60fps performance.

---

## Tech Stack

- React 19, TypeScript, Vite 6
- Three.js (`WebGLRenderer`, `ACESFilmicToneMapping`, `Raycaster`, `ExtrudeGeometry`, `InstancedMesh`)
- Tailwind CSS v4, Framer Motion, Canvas Confetti, Lucide React
- Web Audio API (`AudioContext`, `AnalyserNode`)

---

## Local Setup

```bash
npm install
npm run dev
```

For mobile testing over local Wi-Fi:

```bash
npm run dev -- --host
```

## Build

```bash
npm run build
```
