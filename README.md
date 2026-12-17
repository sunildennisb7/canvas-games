# Canvas games (HTML, CSS, JavaScript)

Browser games and animations drawn on `<canvas>` with plain JavaScript: no
game engine, no libraries, no build step. Open `index.html`, or serve the
folder with GitHub Pages.

_Rebuilt in 2026 with AI-assisted coding from my original 2017 and 2018 projects (original code lost)._

## Stone Toss: slingshot physics game

![Stone Toss](slingshot/screenshot.jpg)

In June 2018 I built a slingshot game in the style of the popular
bird-flinging games, using HTML, CSS and JavaScript. This version has its own
look: pull back the slingshot, let go, and knock down the wooden towers until
every lantern is broken. Three levels, a limited number of stones, and bonus
points for stones you don't use.

How it works:

- **Aiming:** drag back from the slingshot. The launch speed is proportional to
  the pull, and a dotted line previews the flight path using the same gravity as
  the game.
- **Physics (`physics.js`):** gravity, bounces with energy loss, ground
  friction, circle–rectangle collision for the stone, and blocks landing on
  other blocks. Towers stay still until something hits them or the block
  holding them up is knocked away, so they don't wobble apart on their own.
- **Fixed time steps:** each frame is split into 4 ms physics steps, so a fast
  stone can't pass through a thin plank between two frames.
- **Levels (`levels.js`):** towers are described as data (uprights and beams
  measured from the right edge), and are built to fit any screen size.

## Bubbles: interactive animation

![Bubbles](bubbles/screenshot.jpg)

A bubble animation I first made in December 2017. Bubbles rise and wobble,
smaller ones rise faster, the cursor pushes them away, a click pops one into
sparks, and the space bar releases a burst. Each bubble is a radial gradient
with a highlight, which gives the glassy look. It runs at the screen's full
resolution on high-DPI displays.

## Run it

```bash
python -m http.server 8000
# open http://localhost:8000
```

Or open `index.html` directly in a browser.

## Licence

MIT
