# Motunui · The Heart Returns

Open **dist/Motunui.html** in a current desktop browser with WebGL 2. The page contains its own models, music, dialogue, artwork and textures. Local saves belong to the browser and origin. The development server and standalone file can have separate saves.

## Voyage rewards

Tailwind takes over from a plotted course for two seconds of extra speed. Brake or reverse to cancel it. Recharge by sailing manually for 160 metres. Every new shell instantly fills the meter and cuts eight metres off future recharges. Dodge three consecutive boarding parties to refill it and escape pursuit for 30 seconds.

Each chapter earns 100 points, each shell earns 50, and a flawless challenge adds 75. The chart marks flawless finishes with a star. Mistakes still let you finish the story. Reach 1,700 points for Master Wayfinder.

## Take the helm

| Action | Keyboard and mouse | Touch | Standard gamepad |
| --- | --- | --- | --- |
| Sail, turn or reverse | WASD or arrows | Drag the round stick | Left stick or triggers |
| Tailwind | Q | Tap Tailwind | Click right stick |
| Stop | Shift or release | Release the stick | Left bumper |
| Orbit and zoom | Drag the sea and scroll | Drag and pinch | Right stick to orbit |
| Center camera | R or double-click | Double-tap with mouse emulation | Steer to recenter horizontally |
| Deck or chase camera | V | Deck icon | Press left stick |
| Hide or restore controls while sailing | H | | |
| Navigator camera | C | Camera icon | Right bumper |
| Open chart | M | Tap the compass | Y |
| Pick a destination | Click a place or any water | Tap the chart | D-pad to cycle or left stick for a pin |
| Follow a course | F or Sail here | Set course or Sail here | X or A on chart |
| Interact or continue | E or Space | Gold button | A |
| Second choice | F | Other button | X |
| Knots and rhythm | Left, up, right or 1, 2, 3 | Swipe or tap the arrows | D-pad |
| Pause or close chart | Escape | Pause or close icon | Start or B |

Turn or change speed to take over a plotted course. The chart points north on portrait screens and east down on landscape screens. The small moving compass is heading up. A gold dot indicates the active destination and pale blue dots mark shells. Free sailing remains available after the ending. Reload to return to the title screen.

## Scenic starts

On the local development server, open [the lagoon](http://localhost:5173/?view=lagoon) or [the storm ridge](http://localhost:5173/?view=storm). Add `&hud=0` for a clean frame. The storm study uses a waterline camera after the canoe answers. These starts leave your saved voyage untouched. Return to the title screen to resume your save.

## Development

Use Node 24, run `npm ci` and `npm run dev`. For distribution run `npm run build` followed by `node offline.mjs`. The standalone page is large because the binary assets are embedded.

- Run `node character/checkRoutes.mjs` and `node character/checkHelm.mjs` to exercise navigation.
- Run `node character/checkCast.mjs`, `node character/checkVoice.mjs` and `node character/check-hair.mjs` to check character assets.
- With Chrome installed and the development server on port 5173, run `node check.mjs` for a complete chart-driven voyage. It advances the simulation clock between inputs. Run `node character/checkStory.mjs` for the alternate branch and camera captures.
- Run `node character/checkOffline.mjs` to exercise the standalone file with network traffic blocked and a simulated controller.

See [story notes](story/voyage.md), [art direction](direction.md) and [terrain credits](terrain/CREDITS.md). The character studies use the supplied recording. The playable dialogue uses synthetic voices generated from local Kokoro-82M assets. The score is synthesized in the browser.

## Graphics

The third-person camera shows the navigator when you start or continue. V switches to the optional deck view. The storm study starts at the waterline. The game uses your previously saved graphics setting and defaults to High. High keeps a stable resolution up to 4.15 megapixels. Ultra supersamples lower-resolution screens, up to 8.3 megapixels. Adaptive reduces the resolution, reflection cost and visible detail range on slower hardware. The preference is saved in this browser.

Run node character/checkLook.mjs against the development server to check five sailing directions and print a short frame timing sample. The reef uses a shoreline distance field and refracted texture samples. Close plants use instanced meshes and distant crowns use cutout textures. Asset sources are listed in terrain/CREDITS.md.

## Windows RTX launch

Double-click **Play Motunui RTX.cmd** next to the dist folder after building the standalone page. It starts Chrome with Direct3D 11 and requests the high-performance GPU. It stores game saves and preferences in a separate Chrome profile at `%LOCALAPPDATA%\Motunui\Chrome`. The launcher reuses an existing legacy game profile when available. Your regular Chrome profile and its saved voyage are unchanged.

A regular browser tab may choose a different GPU. The launcher does not change Windows GPU preferences.

Set CHECK_RTX to 1 when running character/checkLook.mjs or character/checkOffline.mjs to require the RTX 4050 in those tests. The visual check takes six fixed-time screenshots and measures 45 rendered frames in the lagoon at 1200 by 620. This short sample does not predict sustained performance at other resolutions.

## Voyage map

Press M or tap Chart for the full voyage. After Tala, Choose path opens the three branches. Complete the net, the storm rescue and the drum circle in any order. Then meet Maui, follow the ray, face the fire reef and return the Heart. You can sail freely, but later encounters wait until you have completed their prerequisites.

Choose an open marker or use left and right to cycle. Tap Via shell or press up for a collectible detour. Select Sail here to follow the route. Steering takes over immediately. Shells are optional. Select a locked event to see its requirements. Tap open water for a custom course.

Run node character/checkMap.mjs with the local server active for map and shell route checks.
