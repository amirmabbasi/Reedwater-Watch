# Reedwater Watch — browser game prototype

A small, self-contained browser game prototype inspired by the *visual technique* of Cinder Vigil: a real 3D scene is rendered at a low-resolution character grid, then converted to colored ASCII glyphs in a custom WebGL shader.

## Run it

### Fastest option
Open `index.html` in a modern browser while connected to the internet. The game loads Three.js as an ES module from jsDelivr, with unpkg as a fallback, and the display fonts from Google Fonts.

Some browsers restrict ES modules when opening files directly. If that happens, use a local static server:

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

- The scene is built from original procedural geometry and code; it does not reuse the reference game's source or assets.
- The entire visible 3D scene is passed through the ASCII character renderer.
- The ASCII grid is adaptive and intentionally conservative for older computers. Rendering quality can be tuned in `main.js` (`resize()`).
- Three.js is loaded from a CDN, so the first load needs an internet connection.
