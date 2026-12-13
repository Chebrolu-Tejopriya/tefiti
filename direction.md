# Tidebound • Character and ocean direction

Keep the experience playable in Three.js. The portrait should communicate the navigator’s curiosity before the island comes into view. Her eyes lead the turn, the cheeks rise into a smile, and the curls follow the movement. Keep the horizon quiet enough to read the silhouette.

## Reference and shot continuity

Use the supplied sailing recording as the visual reference. The local studies are frames from that upload. Compare at similar head tilt, eye spacing and focal length.

| Study | What to match | In-game check |
| --- | --- | --- |
| [Open smile](face9.5.jpg) | Asymmetric brows, raised cheeks, narrow glimpse of teeth and a soft jaw | 8.6 seconds |
| [Relaxed smile](face10.1.jpg) | Rounded nose, full lower lip, clear eye reflections, lifted curls | 11.7 seconds |
| [Lowered lids](face21.4.jpg) | A single uninterrupted lash line and relaxed brow | 9.6 seconds |

The first 3.5 seconds establish the boat and sun path. Track alongside the hull until 7 seconds. From 7 to 12 seconds focus on the nearer eye. The final three seconds pull out to the island. Use the same wave surface for the boat, paddle splashes and water. Preserve the warm key, cool lagoon bounce and gentler blue sheen on the shadow side of the hair.

## Editable sources

- [PortraitMaster.blend](character/PortraitMaster.blend) holds the dense neutral face. Edit PortraitMaster vertices in place with topology preserved. Keep the object transform unchanged. The builder samples every second row and column, then projects the facial attachments onto the game surface. Avoid folds or overhangs around the sockets and mouth. Inspect the silhouette and attachments after sculpting.
- [sculpt.py](character/sculpt.py) contains the initial section design and the master reader. The section design seeds the file only when the master is absent. Work in a separate folder for a new base design.
- [build.py](character/build.py) controls the expression shapes, materials, hair paths, upper body and hand grips. Navigator.blend and Navigator.glb are regenerated outputs. The standalone master contains the neutral skin surface. Use Navigator.blend to inspect the assembled face and expressions.
- [hairMotion.ts](hairMotion.ts) integrates five pinned guides at 120 Hz. [navigator.ts](navigator.ts) blends their displacements across the groom. Keep the part still, vary the timing at the tips and allow the outer curls to lift first. The solver approximates shoulder clearance. Inspect sharp turns for clipping.
- [cinema.ts](cinema.ts) controls shot composition, focus and output colour. Keep the sailing camera responsive and the showcase skippable.

## Rebuild and verify

From the project root in PowerShell, run the Blender export after sculpt or groom edits. Stop on any failed command and inspect the error before using the generated model.

```powershell
& 'C:\Program Files\Blender Foundation\Blender 5.3\blender.exe' --background --factory-startup --python-exit-code 1 --python character/build.py
node character/check-hair.mjs
npm.cmd run build
node offline.mjs
npm.cmd run dev
```

Open the local game with `?showcase=1` or select **Watch the voyage**. Use **Esc** to skip. Select **Set sail** and press **C** for the navigator view. Inspect straight sailing, a rapid turn in each direction, acceleration, the storm and return to calm. Test at desktop and narrow portrait widths. Verify the game loaded Navigator.glb and the console has no shader errors.

The hair test measures guide length, pinned roots and drift under two frame rates. It cannot detect a scalp gap, a lash intersection or an awkward silhouette. Compare those visually. Check the model in motion before accepting a still.

## Story mode

Start with [The heart returns](story/voyage.md) and the [color script](story/moodboard.html). Select **Set sail**, then **Leave Motunui**. Tala, Maui, Te Kā and Te Fiti move between the sailing scene and a portrait studio in [cast.ts](cast.ts). The canoe pauses under each card. Moana’s solo card and the loading fallback use frames from the supplied recording.

[cast.py](character/cast.py) builds four editable Blender scenes and matching GLBs. Run Blender in background mode with factory settings and this Python file to regenerate all four pairs. Save manual edits separately before rebuilding. The keyed object pivots drive the eyes, mouth, crown, shoulders, elbows and head. Keep the five-second loops synchronized. Run `node character/checkCast.mjs` to verify the exported motion and loop seams. Check the wave approach for Maui’s silhouette and the final landing for alignment between the Heart and Te Fiti’s pendant.

The route in [voyage.ts](voyage.ts) measures distance along negative Z. The posts, steering hints and crossing test share the same gap center. The third crossing also checks speed. When changing the route, confirm that a 42 m retry stays beyond the previous crossing, the nearest shore leaves room to pass and all ten pearls can still be collected.

Test an unsteered first approach, a successful retry, and a fast arrival at the lighthouse. Brake below 5 m/s on the next approach. Verify that earned pearls stay collected. Check that **Return the Heart** launches the flower sequence, then **Sail again** resets all counters. Check the illustrated scenes in both portrait and landscape.

## Codex skills

Use `$tidebound-character-sculpt` for face and expression work and `$tidebound-hair-simulation` for wind response, guide constraints and hair shading. Both are installed under the current user's Codex skills directory.
