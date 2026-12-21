document.documentElement.classList.add('js')
const menu = document.querySelector('#menu')
const lightbox = document.querySelector('#lightbox')
const nav = document.querySelector('.reading-nav')
const bar = nav.querySelector('.progress')
const cover = document.querySelector('.hero')
const study = document.querySelector('.ascent')
const anchors = [...menu.querySelectorAll('ol a')].map((a) => ({
  title: a.textContent.trim(),
  section: document.getElementById(a.hash.slice(1)),
}))

// The URL remains suitable for sharing even when a footnote is in a closed
// disclosure. Native history handles returning to a paragraph.
function reveal(hash, align = false) {
  const el = document.getElementById(hash.slice(1))
  const details = el?.closest('details')
  if (details && !details.open) {
    details.open = true
    if (align) requestAnimationFrame(() => el.scrollIntoView({ block: 'start' }))
  }
}
function onHash() {
  reveal(location.hash, true)
}
window.addEventListener('hashchange', onHash)
onHash()
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="#"]')
  if (!a || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return
  if (a.hasAttribute('data-contents')) {
    e.preventDefault()
    menu.showModal()
    menu.scrollTop = 0
    return
  }
  a.closest('dialog')?.close()
  reveal(a.hash)
})
document
  .querySelectorAll('[data-contents]')
  .forEach((a) => a.setAttribute('aria-haspopup', 'dialog'))
document.querySelectorAll('.open-photo').forEach((a) => {
  a.setAttribute('aria-haspopup', 'dialog')
  a.addEventListener('click', (event) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey)
      return
    event.preventDefault()
    const image = lightbox.querySelector('img')
    const original = a.querySelector('img')
    const caption = a.closest('figure').querySelector('figcaption')
    image.alt = original.alt
    image.src = a.href
    lightbox
      .querySelector('figcaption')
      .replaceChildren(...Array.from(caption.childNodes, (n) => n.cloneNode(true)))
    lightbox.querySelector('.light-head span').textContent =
      a.dataset.photo === 'joint' ? 'Model detail' : 'Tokyo Tower'
    lightbox.showModal()
  })
})
lightbox.addEventListener('close', () => lightbox.querySelector('img').removeAttribute('src'))
let was = scrollY,
  latest = 0,
  show = false
nav.hidden = false
function updateNav() {
  const y = Math.max(0, scrollY),
    dir = y - was,
    h = innerHeight
  if (Math.abs(dir) > 4) {
    show = dir < 0
    was = y
  }
  const bounds = study.getBoundingClientRect()
  const readingModel = bounds.top < 70 && bounds.bottom > h * 0.74
  const view =
    y > cover.offsetHeight * 0.9 &&
    ((!readingModel && show) || nav.contains(document.activeElement))
  nav.classList.toggle('shown', view)
  if (view) {
    const item = anchors.filter((a) => a.section.getBoundingClientRect().top < h * 0.37).at(-1)
    const label = nav.querySelector('.chapter-label')
    if (label.textContent !== item?.title) label.textContent = item?.title || 'Tokyo Tower'
    bar.style.transform =
      'scaleX(' + Math.min(1, y / (document.documentElement.scrollHeight - h)) + ')'
  }
  latest = 0
}
function requestNav() {
  if (!latest) latest = requestAnimationFrame(updateNav)
}
window.addEventListener('scroll', requestNav, { passive: true })
window.addEventListener('resize', requestNav)
updateNav()
window.addEventListener('beforeprint', () => {
  document.querySelectorAll('details:not([open])').forEach((el) => {
    el.dataset.printOnly = ''
    el.open = true
  })
})
window.addEventListener('afterprint', () => {
  document.querySelectorAll('[data-print-only]').forEach((el) => {
    delete el.dataset.printOnly
    el.open = false
  })
})
