'use strict'

const siteUI = (() => {
  const root = document.documentElement
  const top = document.querySelector('.top')
  const menu = top.querySelector('.menu')
  const scheme = top.querySelector('.scheme')
  const nav = [...top.querySelectorAll('#nav a')]
  const system = matchMedia('(prefers-color-scheme: dark)')
  const reduce = matchMedia('(prefers-reduced-motion: reduce)')
  const motionSwitch = document.querySelector('.motion-switch')
  const canvas = document.querySelector('.sky canvas')
  let skyVisible = false
  const feedback = document.querySelector('#notice')
  const dialog = document.querySelector('#finder')
  const temporary = new Map()
  const read = key => {
    if (temporary.has(key)) return temporary.get(key)
    try { return localStorage.getItem('ddzipp.' + key) } catch { return null }
  }
  const save = (key, value) => {
    try { localStorage.setItem('ddzipp.' + key, value) }
    catch { temporary.set(key, value) }
  }
  const still = () => reduce.matches || root.hasAttribute('data-still')
  let noticeTimer

  function notice(text, ms = 1800) {
    clearTimeout(noticeTimer)
    feedback.textContent = text
    feedback.classList.add('shown')
    noticeTimer = setTimeout(() => feedback.classList.remove('shown'), ms)
  }
  function applyMotion() {
    const paused = read('still') === 'yes'
    root.toggleAttribute('data-still', paused)
    if (motionSwitch) {
      motionSwitch.hidden = reduce.matches
      motionSwitch.setAttribute('aria-pressed', paused)
      motionSwitch.textContent = paused ? '恢复动效' : '暂停动效'
    }
    document.dispatchEvent(new Event('motionchange'))
  }
  motionSwitch?.addEventListener('click', () => {
    save('still', still() ? 'no' : 'yes')
    applyMotion()
  })
  reduce.addEventListener('change', applyMotion)

  function updateScheme() {
    const dark = root.dataset.theme ? root.dataset.theme === 'dark' : system.matches
    scheme.setAttribute('aria-pressed', dark)
    scheme.title = dark ? '切换到浅色' : '切换到深色'
    if (skyVisible) drawSky()
  }
  scheme.hidden = menu.hidden = false
  function setTheme(value, preview = false) {
    if (value === 'system') delete root.dataset.theme
    else root.dataset.theme = value
    if (!preview) save('scheme', value)
    updateScheme()
    document.dispatchEvent(new Event('schemechange'))
  }
  scheme.addEventListener('click', event => {
    const toggle = () => setTheme(scheme.getAttribute('aria-pressed') === 'true' ? 'light' : 'dark')
    if (document.startViewTransition && !still()) pixelTheme(event, toggle)
    else toggle()
  })
  system.addEventListener('change', () => {
    if (!root.dataset.theme) setTheme('system',true)
  })
  function preferences() {
    root.toggleAttribute('data-pet-off', read('pet') === 'off')
    root.toggleAttribute('data-compact', read('compact') === 'on')
    const font = read('font')
    if (['16','17','18','19','20'].includes(font)) root.style.setProperty('--reader-size',font+'px')
    applyMotion()
  }
  preferences()
  window.addEventListener('pageshow', event => {
    if (!event.persisted) return
    const theme = read('scheme')
    if (theme === 'system') delete root.dataset.theme
    else if (theme) root.dataset.theme = theme
    updateScheme()
    preferences()
    cancelJump()
    feedback.classList.remove('shown')
  })
  updateScheme()

  function showMenu(open) {
    menu.setAttribute('aria-expanded', open)
    if (open) nav[0].focus()
  }
  function fitNav() {
    if (document.body.classList.contains('command-view') && innerWidth > 900) {
      top.classList.remove('compact')
      showMenu(false)
      return
    }
    top.classList.remove('compact')
    const items = [...nav, top.querySelector('.actions')].map(item => item.getBoundingClientRect())
    const compact = innerWidth <= 1000 || items.some((rect, i) => i && rect.left - items[i-1].right < 12)
    top.classList.toggle('compact', compact)
    if (!compact) showMenu(false)
  }
  fitNav()
  document.addEventListener('DOMContentLoaded', fitNav, {once:true})
  document.fonts?.ready.then(fitNav)
  window.addEventListener('resize', fitNav)
  menu.addEventListener('click', () => showMenu(menu.getAttribute('aria-expanded') !== 'true'))
  document.addEventListener('click', e => {
    if (!e.target.closest('.menu')) showMenu(false)
    cancelJump()
  })
  document.addEventListener('focusin', e => {
    if (!e.target.closest('.top')) showMenu(false)
  })

  // A navigation shortcut can be interrupted by another shortcut, Escape or a click.
  let pending = null
  function cancelJump() {
    if (!pending) return
    clearTimeout(pending.timer)
    cancelAnimationFrame(pending.frame)
    pending.label.textContent = pending.original
    pending.link.classList.remove('jumping')
    pending = null
    feedback.classList.remove('shown')
  }
  function navigate(link) {
    cancelJump()
    if (still()) { link.click(); return }
    const label = link.querySelector('span')
    const original = label.textContent
    const symbols = '#[]/=+*_<>'
    const start = performance.now()
    pending = {label, original, link}
    link.classList.add('jumping')
    notice('[' + link.getAttribute('aria-keyshortcuts') + '] ' + original + ' →')
    function tick(time) {
      if (!pending || pending.link !== link) return
      const count = Math.max(0, Math.floor((time - start) / 385 * original.length))
      label.textContent = [...original].map((letter, i) => i < count ? letter :
        symbols[Math.floor(Math.random() * symbols.length)]).join('')
      if (count < original.length) pending.frame = requestAnimationFrame(tick)
    }
    pending.frame = requestAnimationFrame(tick)
    pending.timer = setTimeout(() => { cancelJump(); link.click() }, 420)
  }
  window.addEventListener('pagehide', cancelJump)
  document.addEventListener('keydown', e => {
    if (e.isComposing || e.defaultPrevented || dialog.open) return
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') cancelJump()
    if (e.altKey || e.ctrlKey || e.metaKey) return
    const key = e.key.toUpperCase()
    if (key === 'ESCAPE') {
      cancelJump()
      if (root.classList.contains('zen')) { e.preventDefault(); setZen(false); return }
      if (menu.getAttribute('aria-expanded') === 'true') {
        showMenu(false)
        menu.focus()
      }
      return
    }
    if (e.repeat || e.shiftKey || e.target.closest('input,textarea,select,[contenteditable],[role=textbox]')) return
    if (key === 'Z' && document.body.classList.contains('post')) {
      setZen(!root.classList.contains('zen'))
    } else {
      const link = nav.find(a => a.getAttribute('aria-keyshortcuts') === key)
      if (link) { e.preventDefault(); navigate(link) }
    }
  })

  // The same set of buttons is moved between the row and the overflow panel.
  function filters(group, change) {
    const choices = [...group.querySelectorAll('button')]
    const more = document.createElement('button')
    const pop = document.createElement('div')
    more.className = 'more-topics'
    more.textContent = '···'
    more.setAttribute('aria-label', '更多分类')
    pop.className = 'topic-pop'
    group.append(more, pop)
    group.hidden = false
    const open = expanded => {
      pop.hidden = !expanded
      more.setAttribute('aria-expanded', expanded)
    }
    open(false)
    const mark = () => more.classList.toggle('selected', !!pop.querySelector('[aria-pressed=true]'))
    let width = 0
    function fit() {
      width = group.clientWidth
      if (!width) return
      const focus = document.activeElement
      while (pop.firstChild) group.insertBefore(pop.firstChild, more)
      more.hidden = true
      for (let i = choices.length - 1; group.scrollWidth > width + 1 && i >= 1; i--) {
        more.hidden = false
        pop.prepend(choices[i])
      }
      if (more.hidden) open(false)
      if (choices.includes(focus)) (pop.hidden && pop.contains(focus) ? more : focus).focus({preventScroll:true})
      mark()
    }
    new ResizeObserver(() => { if (group.clientWidth !== width) fit() }).observe(group)
    document.fonts?.ready.then(fit)
    fit()
    function choose(button, restore = false) {
      for (const item of choices) item.setAttribute('aria-pressed', button === item)
      if (!restore && pop.contains(button)) more.focus({preventScroll:true})
      open(false)
      mark()
      change(button.dataset.topic, restore)
    }
    group.addEventListener('click', e => {
      const button = e.target.closest('button')
      if (button === more) open(pop.hidden)
      else if (choices.includes(button)) choose(button)
    })
    group.addEventListener('keydown', e => {
      if (e.key === 'Escape' && !pop.hidden) {
        e.preventDefault()
        e.stopPropagation()
        open(false)
        more.focus()
      }
    })
    document.addEventListener('pointerdown', e => { if (!group.contains(e.target)) open(false) })
    group.addEventListener('focusout', e => { if (!group.contains(e.relatedTarget)) open(false) })
    return {
      reset: () => choose(choices[0]),
      restore: topic => choose(choices.find(item => item.dataset.topic === topic) || choices[0], true),
      fit
    }
  }
  function tapRows(container, selector) {
    const clear = () => container.querySelector('.tapped')?.classList.remove('tapped')
    container.addEventListener('click', e => {
      clear()
      if (!e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey) e.target.closest(selector)?.classList.add('tapped')
    })
    document.addEventListener('pointerdown', e => { if (!container.contains(e.target)) clear() })
    window.addEventListener('pageshow', clear)
  }

  const normalize = value => value.normalize('NFKC').trim().toLowerCase()
  const keywords = value => normalize(value).split(/\s+/).filter(Boolean)
  const matches = (text, terms) => terms.every(term => text.includes(term))
  function highlighter(terms) {
    const pattern = terms.map(term => term.replace(/[.*+?^$()|[\]\\]/g, '\\$&')).join('|')
    const regex = pattern && new RegExp('(' + pattern + ')', 'giu')
    return element => highlight(element, regex)
  }
  function highlight(element, regex) {
    const text = element.textContent
    if (!regex) {
      if (element.childElementCount) element.textContent = text
      return
    }
    const parts = text.split(regex)
    if (parts.length === 1 && !element.childElementCount) return
    element.replaceChildren(...parts.map((part, i) => {
      if (!(i % 2)) return part
      const mark = document.createElement('mark')
      mark.textContent = part
      return mark
    }))
  }

  // A seeded field of stars and two halftone horizons, redrawn only on resize or theme change.
  function drawSky() {
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const w = canvas.clientWidth
    const h = canvas.clientHeight
    const scale = Math.min(devicePixelRatio || 1, 2)
    canvas.width = Math.round(w * scale)
    canvas.height = Math.round(h * scale)
    ctx.scale(scale, scale)
    ctx.fillStyle = getComputedStyle(canvas).color
    let seed = 208
    function random() {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
      return seed / 4294967296
    }
    function dot(x, y, r) {
      ctx.moveTo(x + r, y)
      ctx.arc(x, y, r, 0, Math.PI * 2)
    }
    const step = w < 650 ? 8 : 12
    ctx.beginPath()
    for (let x = step / 2; x < w; x += step) {
      const t = x / w
      const edge = Math.pow(Math.abs(2 * t - 1), 1.45)
      const horizon = 1.16 - .74 * edge + Math.sin(t * 19) * .091 + Math.sin(t * 46) * .035
      for (let y = step / 2; y < h; y += step) {
        const depth = (y / h - horizon)
        if (depth > 0) {
          const radius = Math.min(.32, (.1 + depth * .51)) * step
          dot(x, y, radius)
        } else if (random() < .028 && Math.hypot(x - w / 2, y - h / 2) > 62) {
          dot(x, y, .55 + random() * 1.15)
        }
      }
    }
    ctx.fill()
  }
  if (canvas) {
    const resize = new ResizeObserver(drawSky)
    new IntersectionObserver(([entry]) => {
      skyVisible = entry.isIntersecting
      if (skyVisible) resize.observe(canvas)
      else resize.disconnect()
    }, {rootMargin:'200px'}).observe(canvas)
  }
  document.querySelector('.leave-zen')?.addEventListener('click', () => setZen(false))
  function setZen(enabled) {
    const anchor = document.elementFromPoint(innerWidth / 2, innerHeight * .4)?.closest('.prose > *')
    const y = anchor?.getBoundingClientRect().top
    root.classList.toggle('zen', enabled)
    if (anchor) window.scrollBy(0, anchor.getBoundingClientRect().top - y)
    document.dispatchEvent(new Event('motionchange'))
    notice(enabled ? '专注阅读 · Esc 退出' : '已退出专注阅读')
  }
  return { setZen, setTheme, preferences, read, save, still, notice, filters, tapRows, showMenu, normalize, keywords, matches, highlighter }
})()
