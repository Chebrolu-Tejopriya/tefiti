# Tidebound

A short, original Three.js sailing game. The canoe moves automatically through a 432 m channel. Collect the ten optional pearls before the island comes into view. The route takes about 58 seconds at cruising speed in simulation time.

## Local play

Use Node 24 and run `npm ci` then `npm run dev`. Open the URL printed by Vite in a WebGL 2 browser. No external assets or accounts are required.

Use the arrow keys, WASD or touch buttons to steer, accelerate and slow down. Escape pauses or resumes. Sound starts muted. The canoe recenters its heading when you release the steering keys. Shoreline limits prevent running aground.

## Checks

Run `npm run build` for type checking and a production build in dist. With the development server running on port 5173 and Chrome installed, run `node check.mjs` to capture desktop, portrait, gameplay and arrival images, test pause and resume, and check replay. The portrait capture uses a resized desktop browser.

## Scene

- main.ts manages the route, inputs, camera, birds, waterfall and audio.
- art.ts builds low-poly meshes and draws the sail texture at runtime.
- ocean.ts contains the sky and ocean shaders. Keep the wave heights in the CPU buoyancy function and vertex shader in sync.

The current navigator is built from smooth profiles and curved hair strands in mariner.ts and sculpt.ts. Terrain uses shared vertices across volcanic ridges, rounded shoreline rocks, and procedurally shaded vegetation. The reef is a shader effect and the route is bounded.

The previous character, adapted from [Kay Lousberg’s CC0 KayKit Adventurers](https://github.com/KayKit-Game-Assets/KayKit-Character-Pack-Adventures-1.0), remains in the source folder for reference. The game no longer loads it.

Run `node offline.mjs` after the production build to create the self-contained dist/Tidebound.html.
