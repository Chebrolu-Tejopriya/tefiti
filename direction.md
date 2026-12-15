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

Use [the story outline](story/voyage.md) and the [color script](story/moodboard.html). The opening and ending use the portrait studio. In between, stage dialogue in the live world. Check that the camera has a clear view of the actor from different approach angles. Leave the center of the frame clear during the rescue, drum and heartbeat interactions.

[cast.py](character/cast.py) builds five editable Blender scenes and matching GLBs. Keep the five-second loops synchronized and run `node character/checkCast.mjs` after exporting. The body animation is blended with gestures and the speech track in [cast.ts](cast.ts). Run [record.py](character/record.py) from .voice-work with its packages directory on PYTHONPATH to regenerate the spoken exchanges and timing table. The opening uses a separate recording.

Check the route in both directions using the chart and manual steering. The free camera must turn independently of the hull. Inspect wake continuity on tight turns, the glow behind the ray, the ember response on the canoe and the placement of the stone at the island.

## Codex skills

Use `$tidebound-character-sculpt` for face and expression work and `$tidebound-hair-simulation` for wind response, guide constraints and hair shading. Both are installed under the current user's Codex skills directory.

## Supporting performances

The opening portrait uses the first clip in [dialogue.ts](dialogue.ts). [perform.py](character/perform.py) contains its phonetic reading and two legacy guide clips. The new in-world dialogue uses [performances.ts](performances.ts). It selects timed segments from the local recording and drives the performers from phoneme cues. With audio muted the same timing follows the scene clock. The sound control also mutes the score.

Use the local [Kokoro-82M v1.0 ONNX](https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX) model with the af_heart, bf_emma, am_michael and am_fenrir voice binaries. Rebuild [journey.ts](character/journey.ts) and [journey.wav](character/journey.wav) together after changing any lines. Run `node character/checkVoice.mjs` to check sample levels, clip and cue ranges and story coverage.

[castSurface.ts](castSurface.ts) adds pigment variation, roughness, glowing cracks and flexible tips. Preserve material names and the Head, Lids and Crown pivots. Inspect both the portrait lights and storm light. The edge shading approximates light passing through skin.

The Blender previews animate the face with shape keys. [cast.ts](cast.ts) keeps the body animation and replaces the preview face tracks at runtime. Close covers the cornea. LiftLeft and LiftRight move independently. Jaw and Grin also affect the chin and cheeks. [dialogue.ts](dialogue.ts) supplies the speech targets, including Purse and Seal. Run `node character/checkCast.mjs` after each export to check loop seams and the seven shape keys.

## Phase 1 visual references

Use [the interactive art bible](art-direction/Tidebound.html) or its [print edition](art-direction/Tidebound.pdf). Pages 3–7 show proposed silhouettes. The recorded angles take precedence for facial proportions. Page 9 breaks down the turn. Page 12 sets the review criteria. The lagoon and storm paintings describe lighting and composition. Neither is a captured game frame.

Rebuild the editions and editable SVGs with `node art-direction/build.mjs` from the project root. The source frames come from the supplied recording.

## Phase 2 portrait

The neutral surface in PortraitMaster.blend is the revised source. The original is archived under character/phase1. The optional [portrait-pass.py](character/portrait-pass.py) rebuilds the revised master from that archive and overwrites later sculpt edits. For normal exports run only the build script above.

With the game running on port 5173, run `node character/check-portrait.mjs` for repeatable Chrome captures of eight showcase times and both directions of steering. Compare the smile at 8.6 seconds with the reel at 9.5 seconds. Check the blinking lid at 9.6, the gaze at 11.7 and the phone crop at 11.8. Check the questioning brow at 8.15 seconds and the focused squint at 10.23. Each thick free lock branches into three fine curls at 60% of its length. Keep each branch on the parent guide and phase. A translucent ribbon softens the boundary. Odd horizontal UV tiles are reserved for individual fine wisps and even tiles for the envelope around each lock. Preserve this distinction when editing the groom. The portrait pass averages four samples when supersampling is active. Inspect the lower edge against bright sky while turning in both directions. Revisit any heavy bundles or overly fuzzy edges. The previous portrait is archived in character/phase4.

## Lagoon and storm

Frame the lagoon through the rigging, with the paddle at left and the sail above the right rail. The opening faces the arch from 64 metres south of the origin. The storm ridge study faces the break in the storm from the waterline. Use the two concept paintings for the distant sky only. The camera, swells, hull, headlands, lookout and falls must retain their own perspective. Run node character/checkLook.mjs against the development server to compare fixed-time captures of both scenes and the chase camera.
