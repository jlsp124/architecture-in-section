# Tokyo Tower

*How a television aerial became the point a whole city looks for.*

[**Download the interactive article**](https://github.com/jlsp124/architecture-in-section/releases/latest/download/Tokyo-Tower.html) · [Watch the 30-second flight](https://github.com/jlsp124/architecture-in-section/releases/latest/download/Tokyo-Tower-Flight.mp4) · [Download the print edition](https://github.com/jlsp124/architecture-in-section/releases/latest/download/Tokyo-Tower.pdf) · [Read the text](TOKYO-TOWER.md)

![Tokyo Tower at sunset with the headline set on either side of its aerial](docs/screens/cover.jpg)

Cover photograph by [Kakidai](https://commons.wikimedia.org/wiki/File:Tokyo_Tower_Afterglow.JPG), [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0). Resized, cropped and placed behind the headline.

## Explore the tower

Download the HTML file and open it in a modern browser. The photographs, type, article and model travel together. It works offline. The external sources still require an internet connection.

**Explore in 3D** opens a full-screen model. Choose **Play ascent** for the guided flight, or drag to orbit, scroll or pinch to zoom, and choose a viewpoint. The cutaway opens the Main Deck. The view from above shows the plan of the four feet. Switch between daylight and the two seasonal lighting treatments, or compare the original eleven paint bands with today’s seven.

In the story, the aerial lift reveals the portion that stays inside the frame. The flight, hoist and cutaway are interpretive studies informed by published drawings. The city is a procedural model for scale.

![A daylight study of the frame and the surrounding city](docs/screens/model.jpg)

Keyboard users can press Tab to reach the controls, use the arrows to rotate the model, + and - to zoom and Home to restore a viewpoint. Escape returns to the article. On the lift slider use left and right for one-metre increments, Shift with an arrow for finer control, or Home and End for the endpoints.

Reduced motion turns the guided scroll into discrete states and replaces the lift animation with direct positions. The automatic flight is omitted in this mode. Text, photographs, diagrams and source notes work without WebGL or JavaScript.

## Run locally

Use Node 22.12+ or Node 24 and npm. The prebuilt model, imagery and font assets are included or installed from the lockfile. Blender is optional for web development.

```sh
npm ci
npm run dev
```

Open [the development server](http://127.0.0.1:5180). To build the site and the offline file, run the following.

```sh
npm run offline
npm run preview
```

Open [the production preview](http://127.0.0.1:4180). To deploy, serve the contents of `dist/` from any static host at the root or a subdirectory. The asset paths are relative. Serve GLBs as `model/gltf-binary`, keep the font and licence files, and enable HTTP compression for text files. Use `release/Tokyo-Tower.html` for direct file opening. The static package is also available as a [production ZIP](https://github.com/jlsp124/architecture-in-section/releases/latest/download/Tokyo-Tower-site.zip).

## Project files

| Area | Start here |
| --- | --- |
| Story, chapters, project notes | [Text and sources](src/feature.mjs), [HTML template](src/publication.mjs) |
| Photographs | [Credits and licences](PHOTOS.md), [asset record](src/photos.json) |
| Editable 3D | [Blender scene](production/Tokyo-Tower.blend), [geometry generator](production/tower.py), [lighting and cameras](production/studio.py) |
| Browser asset | [Compressed GLB](public/model/tokyo.glb), [material shaders](src/shaders.js), [renderer](src/world.js) |
| Motion and input | [Camera presets](src/presets.js), [interpolation](src/motion.js), [controller](src/main.js) |
| Plates and methods | [Camera renders](production/renders/), [model dimensions and regeneration](production/README.md) |
| QA | [Checks and limits](docs/verification.md), [browser and unit tests](tests/) |

The manuscript is shared between the Markdown and website editions. Run `npm run essay` to regenerate the reading copy after text edits. For the clean film, install FFmpeg with H.264 support, ensure Chrome is available and run `npm run film`. This renders each frame from the live model with short establishing and closing holds.

For local verification, run `npm run verify`. The browser suite expects Chrome by default. To use the bundled Playwright Chromium, run `npx playwright install chromium` and set the environment variable `PW_BROWSER` to `bundled` before the test.

## About this edition

Architecture in Section is an independent architectural study. The reporting is based on published records, engineering drawings, photographs and technical studies. The text, code and digital reconstruction were produced with AI assistance. No commission or endorsement by the tower, designers or a magazine is implied. Photography, typefaces and library code retain their respective rights and licences. See [the notices](docs/notices.md).

The earlier essay on the Church of the Light remains available as [The Long Way to the Light](ARTICLE.md), with its [drawing notes](SOURCES.md).
