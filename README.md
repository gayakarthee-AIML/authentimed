# AuthentiMed: interactive product demonstration

A full-screen, presenter-controlled walk through the AuthentiMed V0.1 concept, from placing a tablet to a screening result. Ten stages, one persistent 3D device. It runs entirely in the browser with no backend, no API and no internet connection.

> Every reading, profile, score and result on screen is **simulated**. The prototype's ability to tell formulations, coatings or counterfeits apart still has to be established by experiment.

## Present it offline

**Simplest:** open `AuthentiMed-offline.html` by double-clicking it. Everything, fonts included, is inside that one file. To rebuild it, run `npm run build:single`; the result is `dist-single/index.html`.

**From a local server:**

```bash
npm install          # once, needs internet
npm run build        # writes dist/
npm run preview      # http://localhost:4173, works offline
```

Any static server can serve `dist/`. Unlike the single file, `dist/index.html` cannot be opened by double-click.

Before presenting: use Chrome or Edge, plug the laptop in, check that hardware acceleration is on, press `F`, and walk through all ten stages once on the actual projector.

## Development

Requires Node 20 or newer.

| Command | Purpose |
| --- | --- |
| `npm install` | Install dependencies |
| `npm run dev` | Development server with live reload |
| `npm run build` | Type-check and build to `dist/` |
| `npm run build:single` | Type-check and build one self-contained HTML file |
| `npm run preview` | Serve `dist/` on port 4173 |

## Keyboard

| Key | Action |
| --- | --- |
| `→`, `Space`, `Page Down` | Next stage (most slide clickers send Page Down) |
| `←`, `Page Up` | Previous stage |
| `0` to `9` | Jump to a stage |
| `↑` `↓` | Change the option on the current stage: LEDs, sensor type, exposure, tablet, sample |
| `R` | Replay this stage |
| `Home` / `End` | Restart / last stage |
| `F` | Fullscreen |
| `P` | Presenter mode: hides the controls |

Drag to orbit and scroll to zoom whenever the device is visible. The view resets on the next stage. Nothing ever advances by itself.

## On-screen text

Screens carry headlines and short labels only; one "Simulated data" tag covers the data stages. The full narration for each stage is the `explanation` field in `src/data/stages.ts`. Use it as speaker notes.

## Structure

```
src/
  animations/       rig.ts (animated values), director.ts (plays a stage with GSAP)
  components/       interface, segmented control, flat fallback drawing
  data/             stages.ts (all stage configuration), channels, simulated scans,
                    normalization, feature space, scenarios
  hooks/            presentation state, keyboard, fullscreen, reduced motion, WebGL check
  models/           modelConfig.ts (part contract), Part.tsx, procedural device, GLB loader
  scenes/           scene, camera, light paths, wiring, laptop, annotations
  visualizations/   on-screen content for each stage
  styles/ types/
```

A stage is a list of numeric changes in `data/stages.ts`. Each starts from the previous stage's final pose, so next, back, jump and replay always land in the same place.

## Replacing the conceptual model with a CAD export

1. Export a `.glb` **without Draco or Meshopt compression** (their decoders would need a download).
2. Put it at `public/models/device.glb`.
3. In `src/models/modelConfig.ts` set `source: 'glb'`.
4. Name the objects in your file after the part ids, or edit the `nodes` map to match your names:
   `base walls deck lid chamber chamberFront mounts holder tablet sensor ledL ledR driver transistor resistors esp32 usb reference`
5. Set `scale`, `position` and `rotation` so that 1 unit = 1 cm, the device stands on y = 0 and its front faces +z. A model exported in metres needs `scale: 100`.
6. If components sit elsewhere in your design, update `ANCHORS` (labels, wires), `HINGE` (lid axis) and the explode offsets in `PARTS`. An empty object named `anchor_sensor`, for example, overrides that anchor from inside the CAD file. The light paths have their own coordinates at the top of `src/scenes/LightPaths.tsx`.

To try a file without editing anything, open `?model=./models/device.glb`. Missing parts are skipped, and a file that fails to load falls back to the conceptual model.

GLB files need the served build, because a page opened by double-click cannot load a neighbouring file.

## Replacing simulated readings with real data

1. In `src/data/simulated.ts`, replace the `scan(...)` calls with your own arrays: `{ dark, white, sample }`, raw counts, 12 values each, in the order of `CHANNELS` in `data/channels.ts` (F1 F2 FZ F3 F4 F5 FY FXL F6 F7 F8 NIR).
2. Correction, channel rejection and the graphs recalculate from those arrays. Set `SIGNAL_FLOOR` in `data/normalization.ts` from your own noise measurements; 1500 is a demonstration value.
3. `REFERENCE_BAND` should come from repeated scans of known samples.
4. Stage 07 uses invented 2D points and a small Isolation Forest in `data/featureSpace.ts`. Replace `REFERENCE` and `SAMPLES` with projected features exported from Python. `THRESHOLD` has to come from validation.
5. Only then change the "simulated" labels. The on-screen tag is in `src/components/Interface.tsx`.

## Scientific notes

- AS7343 peaks and widths are typical values from the ams OSRAM datasheet DS001046 v6-00. Clear and Flicker are not wavelength bands, so they are not plotted.
- White LEDs emit very little near 405 nm, 745 nm or 855 nm. F1, F8 and NIR are therefore rejected as low signal in the simulation, and may well be in the real device.
- The dark level is exaggerated so that it is visible. Say so when you present stage 05.
- The sensor chip is drawn larger than life. Enclosure, finishes and layout are conceptual.

## If something goes wrong

- **No WebGL, or the graphics context is lost:** a flat cutaway drawing takes over and every stage still works. Preview it with `?nowebgl`.
- **Slow graphics:** resolution drops automatically.
- **Reduced motion** set in the operating system: stages go straight to their final state.
