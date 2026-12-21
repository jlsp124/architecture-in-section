# Tokyo Tower • verification

Tested on 21 December 2026. The release is a static website plus a standalone HTML edition. Measurements came from local runs. They do not describe a live publisher’s CDN, field traffic or a physical phone.

## What was checked

| Check | Result |
| --- | --- |
| Install and build | Fresh npm installation from the lockfile, Node 24.11.1. All 68 static files and the standalone HTML matched the working build byte for byte. |
| Automated checks | 6 unit and asset checks and 26 browser cases passed. JavaScript formatting and Python static checks passed. npm audit returned no known vulnerabilities for the locked dependency set at the time of the run. |
| Article | 1,977 words in the eight main text sections, excluding the deck, credits, visual explanations and source notes. The Markdown file and website draw from the same text. All 17 source groups are cited. The navigation check found no duplicate IDs or missing internal destinations. |
| Screen coverage | 320×568, 390×844, 430×932, 768×1024, 820×1180, 844×390, 1024×768, 1280×800, 1440×900 and 1920×1080 in Chrome. Further inspection covered wide and narrow layouts, mid-scroll states, the camera path and the two lighting treatments. |
| Additional engines | Local server and offline file in Edge and Playwright WebKit on Windows at 430×932. Both rendered the 3D scene, cutaway, overhead view and lift. These are emulations. |
| Input | Mouse orbit, wheel zoom, emulated drag and two-finger pinch, keyboard selection, flight interruption, reset, light changes, slider home/end and stepping, deep links, browser Back, Escape, focus return and restored position. |
| Reduced motion | Direct camera stops, disabled automatic flight and instant hoist endpoints. The no-script edition retained the text, stills, dimensioned lift diagram, seasonal images, navigation and sources. |
| Failure recovery | Tested blocked model requests, missing WebGL, lost and restored WebGL context, an already decoded transfer and a host declining the gzip file. The file edition loaded with the network disabled. |
| Model | Blender 4.5.17 LTS reopened the file with 5 cameras, 51 mesh groups and a 333 m highest vertex. The GLB has 141,080 triangles. Decompressing the 313,269-byte transfer yielded the exact 1,439,604-byte GLB. |
| Film | FFmpeg decoded 1,800 H.264 frames, 1920×1080, 60 fps, 30 seconds, silent. The opening and closing camera holds are intentional. This is a separate render, not a measurement of live performance. |
| Print | All 12 pages rendered and were inspected. Extracted text contained every article paragraph, the Japanese title and all source URLs. 12 bookmarks, 74 external link annotations including repeated lines. |
| Distribution | ZIP contents and CRC checked against the clean output. A nested-path server test of the unpacked ZIP at 1440, 820, 390 and 320 px had no failed or off-site requests. Checksums for each download are included with the release. |

## Cold navigation

Each row is a median of three separate Chrome contexts with the browser cache disabled, viewing the local production preview. Network and CPU settings were applied through Chrome’s emulation interface. Transfer values cover the initial page at rest and depend on the browser’s lazy image threshold. The last column is the first run only, from activating the 3D control to the first presented model state.

| Viewport and pixel ratio | Download, latency, CPU slowdown | First paint with content | Largest contentful paint | Layout shift | Initial transfer | Open 3D |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| 390×844 at 3× | 8 Mbps, 80 ms, 3× | 672 ms | 1,000 ms | 0 | 423 KB | 1,670 ms |
| 768×1024 at 2× | 12 Mbps, 50 ms, 2× | 436 ms | 572 ms | 0 | 909 KB | 965 ms |
| 1440×900 at 1× | 25 Mbps, 20 ms, native CPU | 228 ms | 288 ms | 0.0032 | 719 KB | 447 ms |

A separate software-rendered full-article walk measured 2,773 KiB at 1440 px and 1,781 KiB at 390 px. The performance checker reported no failing rows and 15 warnings. Warnings concern total transfer, photography, parsed JavaScript, fonts and rendering size estimates on the alternative images. The full desktop transfer includes 1,976 KiB of imagery. There was one live WebGL context at peak and none on the initial cover. No asset requests failed in normal operation.

## Motion

The live 30-second guided flight ran in Chrome at 1440×900 on a Radeon RX 570 using ANGLE and Direct3D 11. A probe sampled animation frames that followed WebGL indexed draw calls. The 1,999 intervals covered 29.99 seconds, averaging **66.7 frames per second**. The median was 15.0 ms, p95 was 15.1 ms, p99 was 15.2 ms and the longest interval was 29.3 ms. This is a rendering cadence estimate, not a monitor scan-out trace.

The adaptive resolution limiter did not need to reduce the 1,440 px buffer in this test. The reversal tests rapidly changed direction and revisited the same stops at 1280 and 390 px. Mean absolute RGB differences were under 0.18 per channel on a 0–255 scale, compared with at least 35 between different poses. No further model draws were recorded in the separate idle and offscreen samples.

## Accessibility and review

The scoped axe checks reported zero violations on the story, contents, daylight viewer and dark viewer. Automated contrast analysis was inconclusive on text over the cover photograph. A separate measurement used actual rendered glyph positions and the unobscured background pixels at 14 viewport sizes between 320 and 2,200 px. No samples below the tested text contrast thresholds remained. During the light switch the lowest computed control contrast across 968 samples was 16.34 to 1.

The accessibility tree, labels, focus paths and keyboard controls were exercised. Physical iPhone use, VoiceOver narration, sustained phone thermal performance and real mobile network variability have not been tested.

Two rounds of independent AI design and UX review assessed rendered evidence. The aggregate rose from 9.28 to 9.42 out of 10, below the 9.5 target. These are subjective ratings. The second panel found no blockers. A stop count, phone gesture cue, larger labels and subtler distant lights were added after that review. They have not been rescored.

## What remains open

The editorial feature deliberately uses native article sections, mixed-size photographs, image captions and an optional sticky model. A landing-page layout checker expected a different structure. Its final result was **GATE: OPEN 109**, with 23 warnings after three rounds. The extended all-width consistency scan hit its ten-minute limit. The shorter final run and the separate five-width layout checks completed.

| Open group | Count | Interpretation |
| --- | ---: | --- |
| Edges, alignment and split composition | 72 | The checker looks for one left margin and a single split. The article uses a text measure, a margin figure, a wider image grid and full-bleed plates. The viewport tests checked for horizontal overflow independently. |
| Screen heights, section structure and empty area | 15 | The checker treats the whole article inside the main landmark as its hero. It also treats the travel length of the sticky WebGL study as empty rows. The actual cover occupies one viewport and the model changes position through the ascent. |
| Image captions | 9 | Captions distinguish photographic evidence from the editorial rendering and link to the creators. |
| Headings and primary action | 6 | The template expects a product category, uniform type scale and a commercial action. Readers can read or explore the model. |
| Entrance, sticky movement and motion library | 5 | The site has its own CSS entrance and reversible camera interpolation. It does not ship the checker’s animation kit. |
| Alternative image behind a canvas | 2 | The profile and lighting alternatives give way to real geometry once a complete frame is available. Both findings remain counted. |

The three accepted exceptions were shader keyword detections in the third-party renderer. `sampler3D` and `sampler2DShadow` denote GLSL types. `common` is a Three.js include token expanded before compilation. Neither the checker nor the library was altered. Separate five-width layout output counted 170 left-edge, 14 right-edge and four grid-line findings. Those repeat the same column assumptions across viewport sizes.

The three-dimensional study combines historical stages, interpolates geometry between published levels and simplifies detailing and context. The film and switching lights are illustrations. No measured lighting or building survey is claimed. See the [model notes](../production/README.md) and [photographic credits](../PHOTOS.md).

## Reproduce the checks

Use `npm ci`, then `npm run verify` with a local Chrome installation. This runs the six unit checks, builds the production output and launches the 26 browser cases at the local preview URL. Use `npm run offline` to make a portable copy. The published [release](https://github.com/jlsp124/architecture-in-section/releases/latest) includes the HTML, PDF, film, site ZIP, editable Blender project and browser GLB.

For a quick visual comparison, see the [cover](screens/cover.jpg), [mobile view](screens/mobile.jpg), [free viewer](screens/model.jpg), [cutaway](screens/section.jpg), [antenna lift](screens/antenna.jpg) and [illumination](screens/lights.jpg). The cover and mobile captures include Kakidai’s photograph under [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0).
