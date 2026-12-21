import { readFileSync } from 'node:fs'
import { sections, title, standfirst, stops, notes } from './feature.mjs'
import { views, lighting } from './presets.js'
const photos = JSON.parse(readFileSync(new URL('./photos.json', import.meta.url), 'utf8'))
const paths = {
  down: 'M12 3v17m-7-7 7 7 7-7',
  up: 'M12 21V4m-7 7 7-7 7 7',
  right: 'M3 12h17m-7-7 7 7-7 7',
  left: 'M21 12H4m7-7-7 7 7 7',
  go: 'M5 19 19 5M6 5h13v13',
  contents: 'M2 9h20M2 15h20',
  close: 'M4 4l16 16M20 4 4 20',
  cube: 'M12 2 2.8 7.2v9.6L12 22l9.2-5.2V7.2L12 2ZM3 7.3l9 5.1 9-5.1M12 12.4V22',
  reset: 'M3 11a9 9 0 1 1 2.8 7.5M3 4v7h7',
  expand: 'M4 10V4h6m4 0h6v6m0 4v6h-6m-4 0H4v-6',
  plus: 'M12 4v16M4 12h16',
  minus: 'M4 12h16',
  play: 'M6 3.5 20 12 6 20.5Z',
  pause: 'M8 4v16m8-16v16',
  drag: 'M14 8c5 .35 8 2.1 8 4.5S17.5 17 12 17 2 15 2 12.5 5 8.35 10 8M6.5 5 10 8l-3 3.3',
  page: 'M5 3h14v18H5zM8 8h8M8 12h8M8 16h5',
  source: 'M9 3h12v12M21 3 9 15M5 6H3v15h15v-2',
}
export const icons =
  '<svg class="sprite" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">' +
  Object.entries(paths)
    .map(
      ([id, path]) =>
        '<symbol id="' + id + '" viewBox="0 0 24 24"><path d="' + path + '"/></symbol>'
    )
    .join('') +
  '</svg>'
const svg = (id) => '<svg class="ico" aria-hidden="true"><use href="#' + id + '"/></svg>'
const escape = (s) =>
  String(s).replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;')
const action = (label = 'Explore in 3D', view = 'overall', extra = '') =>
  `<button class="explore js-only ${extra}" data-explore="${view}" aria-haspopup="dialog">${svg('cube')}<span>${label}</span></button>`
const menuButton = `<a href="#chapters" class="menu-link" data-contents><span>Contents</span>${svg('contents')}</a>`
const logo = `<a class="signature" href="#top" aria-label="Architecture in Section, back to cover"><svg viewBox="0 0 40 40" aria-hidden="true"><path fill="currentColor" d="M1 18a19.1 19.1 0 0 1 38 0ZM1 22h38a19.1 19.1 0 0 1-38 0Z"/></svg>In Section</a>`
const iconButton = (id, label, attrs = '') =>
  `<button type="button" class="icon-button" aria-label="${label}" title="${label}" ${attrs}>${svg(id)}</button>`
const link = (name, url) => `<a href="${escape(url)}">${escape(name)}</a>`
const descriptors = {
  cover: [
    'The illuminated tower in a pink and amber sky above central Tokyo',
    'Tokyo at dusk, seen from Hamamatsuchō in January 2012.',
  ],
  foot: [
    'One orange steel leg meets its concrete footing above a group of visitors',
    'A single foot, at street level. The other three stand at the corners of an 80-metre square.',
  ],
  city: [
    'The tower against blue sky between the buildings of Atago Green Hills',
    'Atago Green Hills, 2008. From the street, the curve changes each time another building hides the base.',
  ],
  rivets: [
    'Rows of rivets run up the middle of a leg surrounded by diagonal steelwork',
    'The corner of one leg. Each line of fasteners follows a joint.',
  ],
  stairs: [
    'Red steel steps climb between open railings in hard sunlight',
    'The open stair, January 2023.',
  ],
  through: [
    'A gap in the orange diagonal braces frames the skyline',
    'A slice of the city between braces.',
  ],
  down: [
    'Looking straight down an orange leg towards the pavement',
    'The length of one leg, foreshortened by the view from above.',
  ],
  window: [
    'Silhouettes of visitors gathered in front of an observation window at sunset',
    'The observation room on the last afternoon of 2013, before the windows were replaced.',
  ],
  horizon: [
    'The outline of Mount Fuji against a pale horizon beyond the city at sunset',
    'The view out from Tokyo Tower, December 2013.',
  ],
  amber: [
    'The underside of intersecting steel beams in a pool of amber light',
    'A floodlight picks out the sides and undersides of the steel.',
  ],
  blue: [
    'The illuminated lattice viewed from directly beneath the Main Deck against a cobalt sky',
    'Evening light on the underside of the Main Deck.',
  ],
}
function image(id, sizes = '100vw', hero = false) {
  const p = photos[id],
    url = './images/' + id + '-'
  const modern = ['cover', 'foot', 'stairs', 'rivets', 'blue', 'through', 'down'].includes(id)
  const avif = modern
    ? `<source type="image/avif" srcset="${url}800.avif 800w, ${url}${p.width}.avif ${p.width}w" sizes="${sizes}">`
    : ''
  const portrait = hero
    ? '<source type="image/avif" media="(max-aspect-ratio: 59/100)" srcset="./images/cover-portrait.avif">'
    : ''
  return `<picture>${portrait}${avif}<img src="${url}${p.width}.webp" srcset="${url}800.webp 800w, ${url}${p.width}.webp ${p.width}w"
    sizes="${sizes}" width="${p.width}" height="${p.height}" data-source="commons" data-subject="Tokyo Tower"
    ${hero ? 'fetchpriority="high"' : 'loading="lazy" decoding="async"'} alt="${escape(descriptors[id][0])}"></picture>`
}
function photo(id, style = '', sizes = '(min-width: 860px) 52vw, 100vw') {
  const p = photos[id]
  return `<figure class="photo ${style}">
    <a class="open-photo" href="./images/${id}-${p.width}.webp" data-photo="${id}" aria-label="Enlarge photograph. ${escape(descriptors[id][0])}">
      ${image(id, sizes)}<span class="enlarge">${svg('expand')}</span>
    </a>
    <figcaption>${descriptors[id][1]} <a href="#credit-${id}">${escape(p.author)}</a></figcaption>
  </figure>`
}
function paragraphs(id, start = 0, end) {
  return sections[id].paragraphs
    .slice(start, end)
    .map((text, i) => {
      const html = text
        .replace(/(\d) (metres?|tonnes?|centimetres?|millimetres?|m)\b/g, '$1&nbsp;$2')
        .replace(
          /\[(\d+)\]/g,
          (_, n) =>
            `<sup><a class="note-ref" id="ref-${id}-${i + start}" href="#note-${n}" aria-label="Source ${n}">${n}</a></sup>`
        )
      return `<p${!start && !i ? ' class="first"' : ''}>${html}</p>`
    })
    .join('\n')
}
const heading = (id) => `<h2>${sections[id].title}</h2>`
const creditList = () =>
  Object.entries(photos)
    .map(
      ([id, p]) =>
        `<li id="credit-${id}"><span>${link(p.title, p.source)}</span><span>${p.upstream ? link(p.author, p.upstream) : escape(p.author)}</span>${link(p.license, p.license_url)}</li>`
    )
    .join('')
const noteList = () =>
  notes
    .map(([label, ...refs], i) => {
      const target = Object.entries(sections).find(([, s]) =>
        s.paragraphs.some((p) => p.includes('[' + (i + 1) + ']'))
      )
      const back = target
        ? 'ref-' +
          target[0] +
          '-' +
          target[1].paragraphs.findIndex((p) => p.includes('[' + (i + 1) + ']'))
        : 'signal'
      return `<li id="note-${i + 1}"><strong>${label}</strong> ${refs.map(([t, url]) => link(t, url)).join(' · ')} <a class="backref" href="#${back}" aria-label="Return to the text for note ${i + 1}">↩</a></li>`
    })
    .join('')
const folio = (text) => `<div class="folio"><i></i>${text}</div>`
const barePoster = (name, alt) =>
  `<img class="model-poster" loading="lazy" decoding="async" src="./images/${name}.webp" srcset="./images/${name}-small.webp 556w, ./images/${name}.webp 860w" sizes="(max-width: 760px) 95vw, 46vw" width="860" height="1588" alt="${alt}">`
function opening() {
  return `<section class="hero" data-enter>
    <div class="hero-photo">${image('cover', '(max-aspect-ratio: 1/1) 130svh, 100vw', true)}</div>
    <div class="cover-frame">
      <header class="cover-nav">${logo}<nav aria-label="Cover">${action()}${menuButton}</nav></header>
      <div class="cover-title">
        <h1><span>Tokyo</span> <span>Tower</span></h1>
        <div class="cover-label"><span lang="ja">東京タワー</span><span>Shiba Park, Japan &nbsp; / &nbsp; 1958</span></div>
      </div>
      <div class="cover-foot">
        <p>${standfirst}</p>
        <a class="read-story" href="#signal"><span>Read the story</span><i>${svg('down')}</i></a>
      </div>
    </div>
  </section>
  <header class="reading-nav" hidden>${logo}<span class="chapter-label">${title}</span>
    <nav aria-label="Reading controls">${action()}${menuButton}</nav><div class="progress"></div>
  </header>`
}
function ascent() {
  return `<section id="ascent" class="ascent" aria-label="A guided ascent in 3D">
    <div class="ascent-sticky">
      <div class="study-stage" data-stage="ascent">
        ${barePoster('profile', 'Scale model of the whole tower, from four spread legs to the tip.')}
      </div>
      <div class="ascent-head"><div class="folio"><i></i>The ascent <span class="stop-count"></span></div><a href="#span" class="text-action">Skip the model ${svg('down')}</a></div>
      <div class="stop-text">
      ${stops.map(([label, desc], i) => `<div class="stop" data-stop="${i}"><h2>${label}</h2><p>${desc}</p></div>`).join('')}
      </div>
      <ol class="ascent-scale js-only" aria-label="Jump to a viewpoint">
        ${stops.map(([name], i) => `<li><button data-jump="${i}" aria-label="${name}, ${i + 1} of ${stops.length}" data-label="${name}"><span></span></button></li>`).join('')}
      </ol>
      <span class="swipe-hint" aria-hidden="true">Swipe up to ascend ${svg('up')}</span>
      <div class="study-foot">${action('Take control', 'active')}
        <span class="js-only scroll-cue">${svg('down')} Scroll to ascend</span>
        <a href="#model-note" class="model-note">Model notes</a>
      </div>
    </div>
  </section>`
}
function mastStudy() {
  return `<div class="hoist" id="lift-study">
    <div class="hoist-view" data-stage="hoist"><img class="model-poster" src="./images/section.svg" width="460" height="565" loading="lazy" alt="The mast reaches from roughly 242 metres to 333 metres. Its bottom eleven metres stay inside the steel frame."></div>
    <div class="hoist-text">
      ${folio('Construction study')}
      <h3>Inside the mast</h3>
      <p>Follow the aerial support as it rises. About eleven metres stay inside the frame, shown in turquoise.</p>
      <div class="lift-tools js-only">
        <div class="lift-value"><output for="lift-height">80.35 m</output><label for="lift-height">Mast above frame</label></div>
        <input type="range" min="0" max="8035" value="8035" id="lift-height" step="1">
        <div class="lift-controls"><button id="hoist-play" class="text-action">${svg('play')}<span>Replay lift</span></button>
          ${action('Inspect in 3D', 'peak')}</div>
      </div>
      <p class="technical">Illustrative reconstruction. The overlap is inferred from a reported 91&nbsp;m support and a later drawing. Temporary rigging is omitted. <a href="#note-10">Drawing and sources</a></p>
    </div>
  </div>`
}
function lights() {
  return `<section class="night-study" id="night" aria-label="Seasonal lighting study">
    <div class="night-view" data-stage="night"><img src="./images/seasons.webp" srcset="./images/seasons-small.webp 744w, ./images/seasons.webp 1323w" sizes="(max-width:760px) 100vw, 51vw" width="1323" height="1550" alt="The model under warm winter floodlights at left and silver summer lights at right." loading="lazy" decoding="async"></div>
    <div class="night-text">
      ${folio('Lighting study')}
      <h3>One structure,<br>two seasons</h3>
      <p class="static-key">Winter is on the left. The summer light on the right picks out the white steel of the upper frame.</p>
      <div class="js-only season-panel"><p>Compare the warm winter light with the silver cast of summer on the same steel.</p>
        <div class="switch" aria-label="Season" role="group">
          <button data-season="1" aria-pressed="true">Winter</button><button data-season="2" aria-pressed="false">Summer</button>
        </div>
        ${action('Explore at night', 'night')}
      </div>
      <p class="technical">An illustration of Landmark Light. The surrounding blocks give a sense of scale.</p>
    </div>
  </section>`
}
const indexItems = [
  ['signal', 'A city of aerials'],
  ['ascent', 'The 3D ascent'],
  ['span', 'Structure and steel'],
  ['lift', 'The antenna lift'],
  ['climb', 'The long way up'],
  ['relay', 'A taller city'],
  ['paint', 'A history in paint'],
  ['light', 'The night tower'],
  ['records', 'Project and sources'],
]
function index() {
  return (
    '<ol>' +
    indexItems.map(([id, label]) => `<li><a href="#${id}">${label}${svg('go')}</a></li>`).join('') +
    '</ol>'
  )
}
function records() {
  return `<section id="records" class="records wrap">
    <h2>Project record</h2>
    <div class="facts">
      <dl>
        <dt>Location</dt><dd>Shiba Park, Minato, Tokyo</dd>
        <dt>Client</dt><dd>Nippon Denpatō</dd>
        <dt>Opened</dt><dd>23 December 1958</dd>
        <dt>Design and supervision</dt><dd>Nikken Sekkei, under the direction of Tachū Naitō</dd>
        <dt>Main contractor</dt><dd>Takenaka Corporation</dd>
        <dt>Steel erection</dt><dd>Miyaji</dd>
        <dt>Landmark lighting</dt><dd>Motoko Ishii, 1989</dd>
        <dt>Height</dt><dd>333 metres</dd>
      </dl>
      <div class="method" id="model-note">
        <h3>About the model</h3>
        <p>Tokyo Tower calls the two observatories the Main Deck (150 m) and Top Deck (250 m). The proportions here follow the structural levels in <a href="#note-10">Miyaji’s elevation</a>. Its main observation floors are at 120 and 125 m, with the upper platform at 223.55 m relative to its ground line.</p>
        <p>The reconstruction combines periods. The aerial lift illustrates the erection method on a later frame. Connections, equipment, glazing, stairs, lighting and city blocks are interpretive. This is an architectural study, with no claim to survey accuracy.</p>
        ${action('Open the model')}
      </div>
    </div>
    <details id="sources"><summary>Sources and further reading ${svg('plus')}</summary><ol class="references">${noteList()}</ol></details>
    <details id="credits"><summary>Photographs and production ${svg('plus')}</summary>
      <p>Each photograph links to its original record on Wikimedia Commons. Web editions are resized, compressed and cropped to fit. The listed licences also cover adaptations of the individual photographs.</p>
      <ul class="credits">${creditList()}</ul>
      <p>Architectural reconstruction and renders made in Blender. Browser scenes use Three.js and meshoptimizer. Type set in Newsreader, DM Sans and Noto Serif JP.</p>
      <p>Independent editorial study based on the records above. Unaffiliated with the tower operator or any magazine. <a href="https://github.com/jlsp124/architecture-in-section">Source files</a></p>
    </details>
    <details id="chapters"><summary>Contents ${svg('plus')}</summary>${index()}</details>
  </section>
  <footer class="wrap">${logo}<a href="#top" class="text-action">Back to top ${svg('up')}</a></footer>`
}

export function article() {
  return `<article>
    ${opening()}
    <section class="wrap introduction" id="signal">
      <aside>${folio('Architectural essay')}<p>Tokyo, Japan<br>December 1958</p>
      <span class="reading-time">${Math.ceil(
        Object.values(sections)
          .flatMap((s) => s.paragraphs)
          .join(' ')
          .split(/\s+/).length / 210
      )} min read</span></aside>
      <div class="lede">${paragraphs('signal', 0, 1)}</div>
      <div class="body-copy">${heading('signal')}${paragraphs('signal', 1)}</div>
      <div class="margin-photo">${photo('foot', 'portrait', '(min-width:860px) 22vw, 75vw')}</div>
    </section>
    ${ascent()}
    <section class="wrap chapter half" id="span">
      <div class="chapter-text">${heading('span')}${paragraphs('span')}</div>
      <div class="chapter-figure">${photo('down', '', '(min-width: 761px) 75vw, 147vw')}</div>
    </section>
    ${photo('rivets', 'bleed', '(max-width: 760px) 142vw, 100vw')}
    <section class="wrap chapter half reversed" id="build">
      <div class="chapter-text">${heading('build')}${paragraphs('build')}</div>
      <figure class="plate chapter-figure"><a class="open-photo" href="./images/joint.webp" aria-label="Enlarge model detail" data-photo="joint">
        <img src="./images/joint.webp" srcset="./images/joint-small.webp 730w, ./images/joint.webp 1200w" sizes="(max-width:760px) 110vw, 65vw" width="1200" height="800" alt="A digital study of the steel flanges, plates and bolts" loading="lazy">
        <span class="enlarge">${svg('expand')}</span></a>
        <figcaption>Joint study. Illustrative rendering of the connections on a lower leg.</figcaption>
      </figure>
    </section>
    <section class="chapter wrap mast" id="lift">
      <div class="side-title">${heading('lift')}${paragraphs('lift', 0, 1)}</div>
      ${mastStudy()}
      <div class="measure">${paragraphs('lift', 1)}</div>
    </section>
    <section id="climb" class="chapter climb">
      <div class="wrap half">
        <div class="chapter-text">${heading('climb')}${paragraphs('climb', 0, 2)}${action('View the stairs', 'aisle')}</div>
        <div class="chapter-figure">${photo('stairs', 'tall')}</div>
      </div>
      <div class="spacious wrap">
        ${photo('through', 'wide', '(min-width: 860px) 60vw, 100vw')}
        <div class="chapter-text">${paragraphs('climb', 2)}${action('See the deck in section', 'cut')}</div>
      </div>
      ${photo('window', 'bleed', '100vw')}
    </section>
    <section class="wrap half chapter" id="relay">
      <div class="chapter-text">${heading('relay')}${paragraphs('relay')}</div>
      <div class="chapter-figure offset-pair">${photo('city')}${photo('horizon')}</div>
    </section>
    <section id="paint" class="chapter paint">
      <div class="wrap">
        <div class="paint-title">${folio('Material study')}${heading('paint')}</div>
        <div class="paint-grid">
          <figure class="specimen">
            <span class="sample-number">1.7 <em>mm</em></span>
            <svg viewBox="0 0 400 143" aria-hidden="true" class="paint-layers">
              <path fill="#74331f" d="M0 112 78 116 129 110 217 118 298 109 400 112V143H0Z"/>
              ${Array.from(
                { length: 9 },
                (_, i) => `<g transform="translate(0 ${i * 11})">
                <path fill="${['#fd5624', '#fb713e', '#f4c49a', '#e44317', '#ffc883', '#fb7c45', '#ed400d', '#bd3510', '#a04220'][i]}" d="M0 19 90 22 142 18 221 23 320 15 400 19V32L320 28 221 35 142 30 90 36 0 31Z"/>
                <path fill="none" stroke="#6b3024" stroke-width="1" d="M0 19 90 22 142 18 221 23 320 15 400 19"/>
              </g>`
              ).join('')}
            </svg>
            <figcaption>One sample, taken in 2013. Each band represents a repainting campaign above the original coating. The bands are schematic. <a href="#note-9">Study</a></figcaption>
          </figure>
          <div class="chapter-text">${paragraphs('paint')}${action('Compare the paint schemes', 'paint')}</div>
        </div>
      </div>
    </section>
    <section class="chapter wrap half reversed" id="light">
      <div class="chapter-text">${heading('light')}${paragraphs('light', 0, 3)}</div>
      <div class="chapter-figure">${photo('amber')}</div>
    </section>
    ${lights()}
    <section class="coda wrap">
      <div class="measure">${paragraphs('light', 3, 5)}</div>
      <p class="closing">${sections.light.paragraphs.at(-1).replace('of the day.', 'of&nbsp;the&nbsp;day.')} <span class="endmark" aria-hidden="true"></span></p>
      ${photo('blue', 'close-photo', '95vw')}
    </section>
    ${records()}
  </article>`
}

export function menu() {
  return `<dialog id="menu" class="menu" aria-labelledby="menu-title">
    <div class="menu-head">${logo}<form method="dialog">${iconButton('close', 'Close contents', 'autofocus')}</form></div>
    <div class="menu-body"><div class="menu-print"><img loading="lazy" width="860" height="1588" src="./images/profile.webp" alt=""></div>
      <nav aria-label="Article sections"><h2 id="menu-title">Contents</h2>${index()}</nav>
    </div>
  </dialog>`
}
export function reader() {
  return `<dialog id="viewer" aria-label="Explore Tokyo Tower in 3D">
    <div class="viewer-grid">
      <div class="viewer-head">
        <span>${svg('cube')} Tokyo Tower</span>
        <form method="dialog"><button class="close-viewer" autofocus>Return to article ${svg('close')}</button></form>
      </div>
      <div class="visual" data-stage="viewer" tabindex="0" aria-describedby="orbit-help"
        role="group" aria-label="Tower model. Use the arrow keys to orbit, plus or minus to zoom.">
        ${barePoster('profile', 'Model of Tokyo Tower, viewed in elevation.')}
      </div>
      <button class="flight" type="button" id="fly" title="Play the 30-second ascent">
        ${svg('play')}<span>Play ascent</span><small aria-hidden="true">0:30</small><i></i>
      </button>
      <button id="bands" type="button" aria-pressed="false" aria-label="Today · 7 bands. Compare the 1958 paint scheme" title="Compare the original and current paint schemes"><i aria-hidden="true"></i><span>Today · 7 bands</span> ${svg('right')}</button>
      <span class="flight-caption" aria-hidden="true"></span>
      <p class="slice-note">Front glazing removed. The floors and frame are illustrative.</p>
      <div class="view-controls">
        <div class="view-row">
          ${iconButton('left', 'Previous viewpoint', 'data-move="-1"')}
          <label><span class="sr">Viewpoint</span><select id="viewpoint">${views.map((v) => `<option value="${v.id}">${v.label}</option>`).join('')}</select></label>
          ${iconButton('right', 'Next viewpoint', 'data-move="1"')}
        </div>
        <div class="switch" role="group" aria-label="Tower lighting">${lighting.map((l, i) => `<button data-light="${i}" aria-pressed="${!i}">${l}</button>`).join('')}</div>
      </div>
      <div class="zoom-controls">
        ${iconButton('plus', 'Zoom in', 'data-zoom="0.8"')}
        ${iconButton('minus', 'Zoom out', 'data-zoom="1.25"')}
        ${iconButton('reset', 'Reset view', 'id="reset-view"')}
      </div>
      <p id="orbit-help">${svg('drag')}<span class="touch-help">Drag to orbit · Pinch to zoom</span><span class="mouse-help">Drag to orbit · Scroll to zoom</span></p>
      <p id="model-status" role="status" aria-live="polite"></p>
    </div>
  </dialog>`
}
