# Orbital Harmony

Interactive HTML5 Canvas multimedia application that visualizes a stylized solar system.

## Features

- Space-themed scene with animated planets orbiting the sun
- Click any planet to zoom in and view a short description
- Smooth camera transitions and highlighted focused body
- Fully implemented with **HTML + CSS + JavaScript + Canvas API**

## Graphics Pipeline Mapping

Pipeline sections are explicitly commented inside `js/pipeline.js`:

1. **Application Stage**: updates time, orbit logic, selection state, and camera targets
2. **Geometry Stage**: transforms world coordinates into screen coordinates and performs visibility checks
3. **Rasterization Stage**: draws stars, orbits, sun, planets, labels, and UI hints as canvas pixels

## Run Locally

Open `index.html` in a browser.

## Deploy

Push this folder to a GitHub repository and enable GitHub Pages on the main branch.
