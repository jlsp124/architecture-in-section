# The model and the plates

The editable [Blender scene](Tokyo-Tower.blend) and [procedural model](tower.py) use metres. Z points up inside Blender. The web export uses the glTF convention of Y up. The base datum is zero. The lightning tip is at 333 m.

## Reading the geometry

The 80 m distance between foot centres and the overall height follow the [Agency for Cultural Affairs register](https://kunishitei.bunka.go.jp/heritage/detail/101/00009591). Intermediate stations use [Miyaji Technical Report 18, figure 1](https://www.miyaji-eng.co.jp/technology/newsletter/media/18/no18-p085-091.pdf#page=2). The elevation documents reinforcement work, so the model is a composite study of the structure at different times.

| Feature | Model reference |
| --- | --- |
| Feet | 80 m square, centres at ±40 m |
| Arch crown | H3, 40 m |
| First observation room | H11 to H13, about 120 to 130 m |
| Upper platform | H23, 223.55 m |
| Head of the main frame | H27, 252.65 m |
| Aerial tip | 333 m |
| Projected height | 333 − 252.65 = 80.35 m |
| Illustrative buried length | 91 − 80.35 = 10.65 m, approximately 11 m |

The last row combines the original [erection account, section 1 (2)](https://www.miyaji-eng.co.jp/technology/newsletter/media/31/no31-p004-009.pdf#page=2) and a later elevation. The lift is a diagram of the principle. It omits temporary rigging and shows the length moving through an existing frame. The 150 m and 250 m labels in visitor literature describe the public destinations. They are kept distinct from dimensions on the elevation.

The chord offsets between dimensioned levels were estimated from drawings and photographs. Fasteners, attachments, lift shafts, glazing, the 600 stair treads, their run, FootTown, rooftop plant, equipment arrays and paint boundaries are representative. The 1958 control is a study of eleven bands on the same model, not an exact reconstruction of the building on opening day. No historical structure, safety analysis or survey should be inferred from the model. Street blocks and trees are procedural context designed to show scale.

## Regenerate

Use Blender 4.5 LTS. Run these commands at the repository root after installing the Node dependencies. Supply the path to the Blender executable when it is outside the system path. Regeneration replaces the model and the named renders.

```sh
blender -b --factory-startup --python-exit-code 1 --python production/tower.py -- --draft profile arch deck crown joint
npm run model
```

The Blender script groups meshes by assembly and finish. It writes the uncompressed GLB to the ignored work folder, then adds studio-only bevels, procedural material detail, lights and five cameras to the editable scene. The draft flag makes small test renders in the work folder. Omit all shot names to skip rendering.

For the five print-size plates use the following commands.

```sh
blender -b --factory-startup --python-exit-code 1 --python production/tower.py -- profile arch deck crown joint
npm run model
npm run plates
npm run night
npm run responsive
npm run section
```

The browser model is quantised to 16-bit positions and 10-bit normals using gltfpack. It needs EXT_meshopt_compression and KHR_mesh_quantization support. Keep named nodes, named materials and extras. In particular, the interactive lift uses the Mast assembly. Use Blender to edit the full geometry if another viewer cannot decode the compressed asset.

## Plates

| File | Size | View |
| --- | --- | --- |
| [Profile](renders/profile.png) | 1,560 × 2,880 | Orthographic study of the complete tower, transparent background |
| [Arch](renders/arch.png) | 2,560 × 1,920 | A low view up through the bracing |
| [Main Deck](renders/deck.png) | 2,400 × 2,400 | Oblique view of the glazed storeys and transfer structure |
| [Crown](renders/crown.png) | 1,750 × 2,480 | Upper deck, service galleries and arrays |
| [Connection](renders/joint.png) | 2,400 × 1,600 | Close view of a girder and plate |

The city, seasonal illumination, ambient shading and lift colour key are browser treatments in [world.js](../src/world.js) and [shaders.js](../src/shaders.js). The studio scene is intentionally isolated. The source photographs and reuse terms are documented in [PHOTOS.md](../PHOTOS.md). The web build emits a gzip copy of the GLB for browsers with a native decompression stream. A server may supply the already decoded model, or serve the normal GLB if the compressed request fails.

## Reuse for another feature

Keep the article template, navigation, failure handling, motion interpolation and input controls. Replace the feature text, photography ledger, targets in the view presets and the assembly-specific study code. The lighting shader, altitude annotations, mast lift and steel paint pattern are particular to Tokyo Tower. Treat these as separate studies when adapting the project.

## Optional reading and film editions

- The static version of the lighting study can be regenerated from the GLB with `npm run night`. The elevation graphic for the lift uses `npm run section`.
- The 30-second film uses `npm run film` with Chrome and FFmpeg installed. Use `node production/flight.mjs --proof` for a short low-resolution test of all camera positions. The script encodes directly to the release folder and does not save a sequence of stills.
- The 12-page PDF uses the same text as the website and press-quality JPEG streams derived from the included images. Install ReportLab, Pillow and fontTools in a Python 3.11 environment. Obtain the regular variable TrueType files from [Newsreader](https://github.com/google/fonts/tree/main/ofl/newsreader) and [DM Sans](https://github.com/google/fonts/tree/main/ofl/dmsans). The filenames in those directories have a bracketed axis suffix. Save copies to `work/print/Newsreader.ttf` and `work/print/DMSans.ttf`. Run `node production/print-assets.mjs` and `python production/print.py`. Check the output manually after any text edits since the magazine layout has fixed pages. Select a photograph or a source on the final page to open its source record.
