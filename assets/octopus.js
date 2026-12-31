'use strict'

;(() => {
  const brand = document.querySelector('.brand')
  const sky = document.querySelector('.sky')
  const patrol = document.querySelector('.patrol')
  const walker = patrol?.querySelector('.walker')
  const pet = document.querySelector('.companion')
  const targets = [brand, sky, patrol, pet].filter(Boolean)
  const visible = new Set()
  const waveTimers = new WeakMap()
  function wave(target) {
    if (!enabled() || siteUI.still() || target.classList.contains('waving')) return
    target.classList.add('waving')
    clearTimeout(waveTimers.get(target))
    waveTimers.set(target, setTimeout(() => target.classList.remove('waving'), 1480))
  }
  for (const spot of [brand, pet, sky?.querySelector('.traveler'), walker].filter(Boolean)) {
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

  let idle, reaction, temporary, drag, walk, fall
  const enabled = () => !document.documentElement.hasAttribute('data-pet-off')
  brand.draggable = false
  brand.title = '点击回首页 · 拖出小章鱼 · 触屏长按拖动'
  function mood(state, note = '', duration = 1500) {
    clearTimeout(reaction)
    if (walk) {
      if (state === 'sleep') walk.pause()
      else walk.play()
    }
    for (const target of [brand, pet]) {
      target.dataset.mood = state
      if (note) target.dataset.note = note
      else delete target.dataset.note
    }
    if (duration) reaction = setTimeout(() => mood('awake', '', 0), duration)
  }
  function activity() {
    if (brand.dataset.mood === 'sleep') mood('awake', '', 0)
    clearTimeout(idle)
    if (!siteUI.still()) idle = setTimeout(() => mood('sleep', 'Zzz', 0), 45000)
  }
  for (const name of ['pointermove','pointerdown','keydown','scroll','motionchange']) {
    document.addEventListener(name, activity, {passive:true})
  }
  activity()
  if (!document.referrer.startsWith(location.origin + '/')) mood('arrive')
  document.addEventListener('schemechange', () => {
    if (!siteUI.still()) mood('blink','',520)
  })
  document.addEventListener('nomatches', () => mood('puzzled', '?'))
  for (const name of ['copysuccess','readcomplete']) {
    document.addEventListener(name, () => {
      if (siteUI.still() || !enabled() || document.documentElement.classList.contains('zen')) return
      if (!visible.has(brand) && (pet.hidden || temporary)) {
        pet.hidden = false
        clearTimeout(temporary)
        temporary = setTimeout(() => { pet.hidden = true; temporary = null }, 2100)
      }
      mood('jump', name === 'copysuccess' ? '✓' : '⚑', 2000)
    })
  }
  brand.addEventListener('pointermove', e => {
    if (Math.hypot(e.movementX,e.movementY) > 12) mood('jump', '!')
  })
  function stopWalk() {
    if (!walk) return
    const x = pet.getBoundingClientRect().left
    walk.cancel()
    walk = null
    pet.classList.remove('roaming')
    place(x,innerHeight)
  }
  function roam() {
    if (pet.hidden || temporary || fall || drag?.active || siteUI.still() || document.hidden || walk ||
        document.documentElement.classList.contains('zen') || pet.matches(':hover,:focus-visible')) return
    const from = pet.offsetLeft
    const distance = (from > innerWidth/2 ? 16 : innerWidth-pet.offsetWidth-20) - from
    if (Math.abs(distance)<10) return
    pet.classList.add('roaming')
    walk = pet.animate([{transform:'none'},{transform:'translateX('+distance+'px)'}],
      {duration:Math.abs(distance)*28,direction:'alternate',iterations:Infinity})
  }
  pet.addEventListener('pointerenter', stopWalk)
  pet.addEventListener('focus', stopWalk)
  pet.addEventListener('pointerleave', () => { if (!drag) roam() })
  pet.addEventListener('blur', roam)
  function pin() {
    clearTimeout(temporary)
    temporary = null
  }
  function stopFall() {
    cancelAnimationFrame(fall)
    fall = null
    pet.style.transform = ''
  }
  function dock() {
    pin()
    stopWalk()
    stopFall()
    clearTimeout(drag?.timer)
    drag = null
    pet.hidden = true
    pet.classList.remove('held')
    brand.classList.remove('detached','nearby')
  }
  document.addEventListener('motionchange', () => {
    if (!enabled() || document.documentElement.classList.contains('zen')) return dock()
    stopWalk()
    stopFall()
    roam()
  })
  function detach() {
    pin()
    pet.hidden = false
    brand.classList.add('detached')
  }
  pet.addEventListener('summon', () => {
    if (!enabled()) return siteUI.notice('请在 /config 中开启小章鱼')
    if (!pet.hidden && !temporary) return dock()
    if (document.documentElement.classList.contains('zen')) siteUI.setZen(false)
    detach()
    pet.style.left = pet.style.top = ''
    mood('arrive', '!')
    roam()
    siteUI.notice('拖回左上角或按 Esc 收起')
  })
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !e.defaultPrevented && !document.querySelector('dialog[open]')) dock()
  })
  const floor = () => Math.max(0,innerHeight-pet.offsetHeight-10)
  const edge = () => Math.max(0,innerWidth-pet.offsetWidth-6)
  const clamp = (n,min,max) => Math.min(max,Math.max(min,n))
  function place(x,y) {
    pet.style.left = clamp(x,6,edge())+'px'
    pet.style.top = clamp(y,6,floor())+'px'
  }
  function drop(vx,vy) {
    if (siteUI.still()) return
    let x = pet.offsetLeft, y = pet.offsetTop, previous = performance.now(), bounces = 0
    function step(now) {
      const dt = clamp((now-previous)/1000,0,.032)
      previous = now
      vy += 1600*dt
      vx *= Math.exp(-1.65*dt)
      x += vx*dt
      y += vy*dt
      if (x<6 || x>edge()) { vx *= -.55; x = clamp(x,6,edge()) }
      if (y<6) { y = 6; vy = Math.abs(vy)*.4 }
      if (y>=floor()) {
        y = floor()
        if (++bounces > 2 || vy<105) {
          place(x,y)
          stopFall()
          roam()
          return
        }
        vy *= -.35
        pet.querySelector('.octopus').animate([{transform:'scale(1.12,.82)'},{transform:'none'}],130)
      }
      place(x,y)
      fall = requestAnimationFrame(step)
    }
    fall = requestAnimationFrame(step)
  }
  let suppressClick = false
  function nearHome(x,y) {
    const box = brand.getBoundingClientRect()
    return Math.hypot(x-box.left-box.width/2,y-box.top-box.height/2)<48
  }
  function begin() {
    if (!drag) return
    stopWalk()
    stopFall()
    detach()
    drag.active = true
    suppressClick = true
    pet.classList.add('held')
    place(drag.x-drag.ox,drag.y-drag.oy)
    drag.source.setPointerCapture(drag.id)
  }
  for (const source of [brand,pet]) {
    source.addEventListener('pointerdown', e => {
      if (e.button || !e.isPrimary || drag) return
      suppressClick = false
      if (!enabled()) return
      const rect = source.getBoundingClientRect()
      drag = {source,id:e.pointerId,x:e.clientX,y:e.clientY,t:e.timeStamp,vx:0,vy:0,
        ox:e.clientX-rect.left,oy:e.clientY-rect.top}
      if (source === brand && e.pointerType === 'touch') drag.timer = setTimeout(begin,300)
    })
    source.addEventListener('click', e => {
      if (suppressClick && e.detail) { e.preventDefault(); e.stopImmediatePropagation() }
      suppressClick = false
    },true)
  }
  // Touch scroll remains native until a long press claims the gesture.
  brand.addEventListener('touchmove', e => {
    if (drag?.active && e.cancelable) e.preventDefault()
  },{passive:false})
  brand.addEventListener('contextmenu',e => { if (drag?.active) e.preventDefault() })
  document.addEventListener('pointermove', e => {
    if (drag?.id !== e.pointerId) return
    const dx=e.clientX-drag.x, dy=e.clientY-drag.y
    if (!drag.active) {
      if (Math.hypot(dx,dy)<6) return
      if (drag.timer) { clearTimeout(drag.timer); drag=null; return }
      begin()
    }
    const dt = Math.max(8,e.timeStamp-drag.t)
    drag.vx = clamp(dx*1000/dt,-860,860)
    drag.vy = clamp(dy*1000/dt,-650,850)
    drag.x=e.clientX
    drag.y=e.clientY
    drag.t=e.timeStamp
    place(drag.x-drag.ox,drag.y-drag.oy)
    if (!siteUI.still()) pet.style.transform='rotate('+Math.round(drag.vx/65)+'deg)'
    brand.classList.toggle('nearby',nearHome(drag.x,drag.y))
  })
  function release(e) {
    if (drag?.id !== e.pointerId) return
    const d = drag
    clearTimeout(d.timer)
    drag = null
    if (!d.active) return
    pet.classList.remove('held')
    brand.classList.remove('nearby')
    pet.style.transform=''
    if (e.type==='pointercancel' || nearHome(d.x,d.y)) return dock()
    const inertia = Math.max(0,1-(e.timeStamp-d.t)/100)
    drop(d.vx*inertia,d.vy*inertia)
  }
  document.addEventListener('pointerup',release)
  document.addEventListener('pointercancel',release)
  window.addEventListener('blur',()=>{ if (drag) dock() })
  pet.addEventListener('click', e => {
    pin()
    mood('jump', e.detail > 1 ? '✦' : '♥')
    wave(pet)
    if (e.detail === 2 && !siteUI.still()) {
      for (let i=0; i<16; i++) {
        const dot = document.createElement('i')
        dot.className = 'spark'
        dot.style.left = (18+i%4*8)+'px'
        dot.style.top = (8+Math.floor(i/4)*8)+'px'
        pet.append(dot)
        const offset = 'translate('+(i%4-1.5)*20+'px,'+(Math.floor(i/4)-1.5)*20+'px)'
        dot.animate([{transform:'none'},{transform:offset},{transform:'none'}],
          {duration:620,easing:'steps(10)'}).onfinish = () => dot.remove()
      }
    }
  })
  window.addEventListener('resize', () => {
    stopWalk()
    if (!pet.hidden && pet.style.left) place(pet.offsetLeft,pet.offsetTop)
    if (!temporary) roam()
  })

  const finder = document.querySelector('#finder')
  let frame
  document.addEventListener('pointermove', e => {
    if (!enabled() || frame || siteUI.still() || e.pointerType !== 'mouse' || finder.open) return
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
          const face = character.querySelector('.face')
          const gaze = 'translate(' + x + ' ' + y + ')'
          if (face.getAttribute('transform') !== gaze) face.setAttribute('transform',gaze)
        }
      }
    })
  }, {passive:true})
})()
