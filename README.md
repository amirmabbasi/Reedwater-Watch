# Reedwater Watch — organic 3D alphanumeric ASCII game

A browser-based third-person prototype built around one visual rule: **the world is genuinely three-dimensional and organically shaped; ASCII characters are only the way its rendered surfaces are displayed.** Characters never act as geometric building blocks.

## Visual architecture

- The scene is built from smooth 3D geometry, including curved/tapered tree trunks and branches, layered leaf canopies, rolling terrain, distant hills, a winding river, rounded bridge timbers, gabled buildings, and an anatomical swordsman.
- Three.js renders the complete scene with perspective, material colors, surface normals, depth testing, and occlusion.
- A custom WebGL character pass converts the rendered image into a dense grid of **A–Z, a–z, and 0–9 only**. Glyph density is ordered from the actual ink coverage of each character. Hue-aware glyph selection gives foliage, wood, stone, and water slightly different character rhythms.
- The renderer uses an adaptive character grid so lower-end computers can reduce the number of cells while preserving the same scene geometry.
- There are no voxel objects, cuboid trees, rectangular ASCII blocks, raster grain overlays, or visible conventional 3D meshes.

## Run it

### Fastest option
Open `index.html` in a modern browser while connected to the internet. The game loads Three.js as an ES module from jsDelivr, with unpkg as a fallback.

Some browsers restrict ES modules when opening files directly. If that happens, use a local static server from this folder:

```bash
python -m http.server 8000
```

Then visit `http://localhost:8000`.

No Python packages, build tools, game engine, or project installation are needed. Python is only an optional way to serve the folder locally; GitHub Pages works directly with the files.

## Controls

- `W A S D` or arrow keys — move
- `Space` or `J` — jump
- `Shift` — dash
- Left mouse button — slash
- Double-click — crossing lunge
- `E` — kindle a watchfire / ring the bell
- `G` — river atlas
- `C` — toggle camera zoom
- Right mouse drag — orbit camera
- Mouse wheel — zoom camera
- `Esc` — pause / close atlas

## Notes

- This is an original procedural implementation inspired by the rendering concept, not a copy of the reference game's source or assets.
- The complete visible 3D world passes through the character renderer. The HTML interface remains a conventional overlay for usability.
- Character density can be tuned in `main.js` inside `resize()`; the per-device cell budget is also there.
- Three.js is loaded from a CDN, so the first load needs an internet connection.
