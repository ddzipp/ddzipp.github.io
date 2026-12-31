'use strict'

// Keep only the last mask. Repeated clicks on the same button reuse it.
let lastMask
function themeMask(x,y) {
  const cell = Math.max(devicePixelRatio > 1 ? 3 : 4, innerWidth/600, innerHeight/600)
  const w = Math.ceil(innerWidth/cell), h = Math.ceil(innerHeight/cell)
  const key = [innerWidth,innerHeight,cell,x,y].join(',')
  if (lastMask?.key === key) return lastMask.url
  const canvas = document.createElement('canvas')
  canvas.width = w*6
  canvas.height = h*6
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  const map = ctx.createImageData(w,h)
  const radius = Math.hypot(Math.max(x,innerWidth-x), Math.max(y,innerHeight-y))
  const bayer = [0,2,3,1]
  const thresholds = new Uint8Array(w*h)
  for (let j=0; j<h; j++) {
    for (let i=0; i<w; i++) {
      let rank = 0
      for (let bit=0; bit<3; bit++) rank = rank*4 + bayer[((j>>bit)&1)*2 + ((i>>bit)&1)]
      const d = Math.hypot((i+.5)*innerWidth/w-x, (j+.5)*innerHeight/h-y)
      const t = (d+rank*80/64)/(radius+80)
      thresholds[j*w+i] = Math.ceil(35*(1-Math.pow(1-t,.7)))
    }
  }
  for (let k=0; k<36; k++) {
    for (let i=0; i<thresholds.length; i++) {
      if (thresholds[i] === k) map.data[i*4+3] = 255
    }
    ctx.putImageData(map,k%6*w,Math.floor(k/6)*h)
  }
  lastMask = {key, url:'url('+canvas.toDataURL()+')'}
  return lastMask.url
}

function pixelTheme(event, toggle) {
  const root = document.documentElement
  if (root.classList.contains('wiping')) return
  if (!CSS.supports('mask-image','linear-gradient(black,black)')) return toggle()
  const box = event.currentTarget.getBoundingClientRect()
  const mask = themeMask(Math.round(box.left+box.width/2), Math.round(box.top+box.height/2))
  if (!mask) return toggle()
  root.style.setProperty('--wipe',mask)
  root.classList.add('wiping')
  const transition = document.startViewTransition(toggle)
  handleSkip(transition)
  transition.finished.finally(() => {
    root.classList.remove('wiping')
    root.style.removeProperty('--wipe')
  })
}

// Skipping a transition rejects ready even when navigation succeeds.
function handleSkip(transition) {
  transition.ready.catch(error => {
    if (error.name !== 'AbortError') console.warn(error)
  })
}

// Scope shared names to the two documents involved, including history traversal.
;(() => {
  const root = document.documentElement
  function pair(transition, other, entering) {
    if (!transition) return
    handleSkip(transition)
    if (!other || root.hasAttribute('data-still') || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      transition.skipTransition()
      return
    }
    const path = new URL(other).pathname
    const story = [...document.querySelectorAll('.story:not([hidden])')].find(a => a.pathname === path)
    const post = document.querySelector('.post-head')
    const block = story || (document.querySelector('.brand').pathname === path && post)
    if (!block) { transition.skipTransition(); return }
    block.classList.add('shared-story')
    if (entering && post) post.classList.add('from-story')
    // Old documents can enter the back-forward cache before finished resolves.
    const cleanup = () => block.classList.remove('shared-story')
    if (entering) transition.ready.then(cleanup, cleanup)
    else transition.finished.then(cleanup, cleanup)
  }
  addEventListener('pageswap', e => pair(e.viewTransition, e.activation?.entry?.url, false))
  addEventListener('pagereveal', e => {
    document.querySelector('.shared-story')?.classList.remove('shared-story')
    pair(e.viewTransition, window.navigation?.activation?.from?.url, true)
  })
})()

document.addEventListener('DOMContentLoaded', () => {
  const dust = document.querySelector('#dust')
  const ctx = dust.getContext('2d')
  if (!ctx) return
  const stars = []
  const finder = document.querySelector('#finder')
  let frame, last, ink, pointer, moving
  function paint(now) {
    frame = 0
    const dt = Math.min(2,(now-last)/16 || 1)
    last = now
    if (pointer) {
      for (const s of stars) {
        const dx = s.x-pointer.x, dy = s.y-pointer.y
        const squared = dx*dx + dy*dy
        if (squared >= 65*65) continue
        const r = Math.sqrt(squared)
        const force = 3.5*(1-r/65)**2 / Math.max(1,r)
        s.vx = dx*force
        s.vy = dy*force
        moving = true
      }
      pointer = null
      if (!moving) return
    }
    ctx.clearRect(0,0,dust.width,dust.height)
    moving = false
    const damping = Math.pow(.72,dt)
    ctx.fillStyle = ink
    for (const s of stars) {
      if (s.vx || s.vy || s.dx || s.dy) {
        s.vx = (s.vx-s.dx*.045*dt)*damping
        s.vy = (s.vy-s.dy*.045*dt)*damping
        s.dx += s.vx*dt
        s.dy += s.vy*dt
        const scale = Math.max(1,Math.hypot(s.dx,s.dy)/10)
        s.dx /= scale
        s.dy /= scale
        if (Math.abs(s.dx)+Math.abs(s.dy)+Math.abs(s.vx)+Math.abs(s.vy) > .08) moving = true
        else s.dx = s.dy = s.vx = s.vy = 0
      }
      ctx.globalAlpha = s.alpha
      ctx.fillRect(Math.round(s.x+s.dx),Math.round(s.y+s.dy),s.size,s.size)
    }
    if (moving) frame = requestAnimationFrame(paint)
  }
  function reset() {
    cancelAnimationFrame(frame)
    moving = false
    pointer = null
    frame = 0
    dust.hidden = siteUI.still() || siteUI.read('dust') === 'off' || document.hidden || document.documentElement.classList.contains('zen')
    if (dust.hidden) return
    dust.width = innerWidth
    dust.height = innerHeight
    ink = getComputedStyle(document.body).color
    stars.length = 0
    let seed = 137
    const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647
    const reading = document.querySelector('.body-grid .reading')?.getBoundingClientRect()
    for (let i=0; i<Math.min(600, innerWidth*innerHeight/4500); i++) {
      const x = rand()*innerWidth, y = rand()*innerHeight
      const dim = reading && x >= reading.left && x <= reading.right
      if (dim && rand()<.65) continue
      stars.push({x,y,dx:0,dy:0,vx:0,vy:0,size:rand()>.78 ? 2 : 1,alpha:.05+rand()*.09})
    }
    paint(performance.now())
  }
  document.addEventListener('pointermove', e => {
    if (dust.hidden || e.pointerType !== 'mouse' || finder.open) return
    pointer = e
    if (!frame) { last = performance.now(); frame = requestAnimationFrame(paint) }
  }, {passive:true})
  for (const name of ['motionchange','schemechange','visibilitychange']) document.addEventListener(name, reset)
  addEventListener('resize', reset)
  reset()
})
