'use strict'

;(() => {
  const brand = document.querySelector('.brand')
  const sky = document.querySelector('.sky')
  const patrol = document.querySelector('.patrol')
  const walker = patrol?.querySelector('.walker')
  const targets = [brand, sky, patrol].filter(Boolean)
  const visible = new Set()
  const waveTimers = new WeakMap()
  function wave(target) {
    if (siteUI.still() || target.classList.contains('waving')) return
    target.classList.add('waving')
    clearTimeout(waveTimers.get(target))
    waveTimers.set(target, setTimeout(() => target.classList.remove('waving'), 1480))
  }
  for (const spot of [brand, sky?.querySelector('.traveler'), walker].filter(Boolean)) {
    spot.addEventListener('pointerenter', () => wave(spot))
    spot.addEventListener('focus', () => wave(spot))
  }
  function update() {
    for (const element of targets) {
      const on = visible.has(element) && !document.hidden && !siteUI.still()
      element.classList.toggle('seen', on)
      if (!on) element.querySelector('.face')?.removeAttribute('transform')
    }
  }
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting) visible.add(entry.target)
      else visible.delete(entry.target)
    }
    update()
  })
  targets.forEach(target => observer.observe(target))
  document.addEventListener('visibilitychange', update)
  document.addEventListener('motionchange', update)
  if (walker) {
    new ResizeObserver(() => {
      const length = Math.max(0, patrol.clientWidth - walker.offsetWidth)
      walker.style.setProperty('--travel', -length + 'px')
      walker.style.setProperty('--journey', Math.max(5, length / 47) + 's')
    }).observe(patrol)
    walker.addEventListener('animationiteration', e => {
      if (e.animationName === 'cross') walker.classList.toggle('reverse')
    })
  }

  let frame
  document.addEventListener('pointermove', e => {
    if (frame || siteUI.still() || e.pointerType !== 'mouse' || document.querySelector('dialog[open]')) return
    frame = requestAnimationFrame(() => {
      frame = null
      for (const target of visible) {
        const character = target.querySelector('.octopus')
        const rect = character.getBoundingClientRect()
        const dx = e.clientX - (rect.left + rect.width / 2)
        const dy = e.clientY - (rect.top + rect.height / 2)
        if (target === patrol) {
          if (Math.abs(dx) < rect.width * .65 && Math.abs(dy) < rect.height * .65) wave(walker)
        } else {
          const distance = Math.max(70, Math.hypot(dx, dy))
          const x = Math.round(1.4 * dx / distance)
          const y = Math.round(dy / distance)
          character.querySelector('.face').setAttribute('transform', 'translate(' + x + ' ' + y + ')')
        }
      }
    })
  }, {passive:true})
})()
