'use strict'

;(() => {
  const dialog = document.querySelector('#finder')
  const trigger = document.querySelector('.open-finder')
  const bar = dialog.querySelector('.finder-bar')
  const input = dialog.querySelector('#find')
  const list = dialog.querySelector('#hits')
  const count = dialog.querySelector('#hit-count')
  const shortcut = /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘ K' : 'Ctrl K'
  trigger.title = '全站搜索 · ' + shortcut
  trigger.hidden = false
  const normalize = s => s.normalize('NFKC').trim().toLowerCase()
  const entries = [...document.querySelector('#finder-index').content.children].map(a => {
    const {type, label, author, hints, date} = a.dataset
    return {
      href: a.getAttribute('href'), type, label, date, title: a.textContent,
      haystack: normalize([a.textContent, label, author, hints].join(' '))
    }
  })
  let topic = ''
  let pages = false
  let selected = 0
  let lastFocus = null
  const tabs = siteUI.filters(dialog.querySelector('.filters'), (value, onlyPages) => {
    topic = value
    pages = onlyPages
    showResults()
    input.focus({preventScroll:true})
  })

  function select(i) {
    const rows = list.children
    selected = Math.max(0, Math.min(rows.length - 1, i))
    for (const row of rows) row.setAttribute('aria-selected', row === rows[selected])
    if (!rows[selected]) { input.removeAttribute('aria-activedescendant'); return }
    input.setAttribute('aria-activedescendant', rows[selected].id)
    rows[selected].scrollIntoView({block:'nearest'})
  }
  function showResults() {
    const terms = normalize(input.value).split(/\s+/).filter(Boolean)
    const results = entries.filter(entry =>
      (pages ? entry.type === 'page' : !topic || (entry.type === 'post' && entry.label === topic))
      && terms.every(term => entry.haystack.includes(term))
    )
    const fragment = document.createDocumentFragment()
    results.forEach((entry, i) => {
      const result = document.createElement('a')
      result.id = 'hit-' + i
      result.href = entry.href
      result.tabIndex = -1
      result.setAttribute('role', 'option')
      for (const text of [String(i + 1).padStart(2, '0'), entry.title, entry.date, entry.label]) {
        const part = document.createElement('span')
        part.textContent = text || ''
        result.append(part)
      }
      fragment.append(result)
    })
    list.replaceChildren(fragment)
    list.scrollTop = 0
    count.textContent = results.length ? results.length + ' 条结果' : '没有匹配项，试试其他关键词。'
    select(0)
  }
  input.addEventListener('input', showResults)
  input.addEventListener('keydown', e => {
    if (e.isComposing || e.altKey || e.metaKey || e.ctrlKey || e.shiftKey) return
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      select(selected + (e.key === 'ArrowDown' ? 1 : -1))
    } else if (e.key === 'Enter') {
      e.preventDefault()
      list.children[selected]?.click()
    }
  })
  list.addEventListener('pointermove', e => {
    const row = e.target.closest('a')
    if (row && e.pointerType === 'mouse' && row !== list.children[selected]) select([...list.children].indexOf(row))
  })
  list.addEventListener('click', e => {
    if (e.target.closest('a') && !e.ctrlKey && !e.metaKey) dialog.close()
  })

  // Treat the stored position as a preference, never as a reason to put the window off screen.
  const movable = matchMedia('(min-width: 701px) and (min-height: 520px)')
  let drag
  let position
  try { position = JSON.parse(siteUI.read('finder')) } catch {}
  const viewport = window.visualViewport
  function place(point) {
    const height = viewport?.height || innerHeight
    const inset = viewport?.offsetTop || 0
    const keyboard = height < innerHeight * .8
    dialog.style.setProperty('--visible-height', height + 'px')
    dialog.classList.toggle('keyboard', keyboard)
    if (keyboard) {
      dialog.style.removeProperty('left')
      dialog.style.top = (inset + 10) + 'px'
      return
    }
    if (!movable.matches || !Number.isFinite(point?.x) || !Number.isFinite(point?.y)) {
      dialog.style.removeProperty('left')
      dialog.style.removeProperty('top')
      return
    }
    const rect = dialog.getBoundingClientRect()
    dialog.style.left = Math.max(10, Math.min(innerWidth - rect.width - 10, point.x)) + 'px'
    dialog.style.top = Math.max(10, Math.min(innerHeight - rect.height - 10, point.y)) + 'px'
  }
  bar.addEventListener('pointerdown', e => {
    if (!e.isPrimary || e.button !== 0 || !movable.matches || e.target.closest('button')) return
    e.preventDefault()
    const {left, top} = dialog.getBoundingClientRect()
    drag = {x:e.clientX - left, y:e.clientY - top, id:e.pointerId}
    bar.setPointerCapture(e.pointerId)
  })
  bar.addEventListener('pointermove', e => {
    if (drag?.id !== e.pointerId) return
    place({x:e.clientX - drag.x, y:e.clientY - drag.y})
  })
  bar.addEventListener('lostpointercapture', () => {
    if (!drag) return
    drag = null
    if (!dialog.open) return
    const {left:x, top:y} = dialog.getBoundingClientRect()
    position = {x,y}
    siteUI.save('finder', JSON.stringify(position))
  })
  const reposition = () => { if (dialog.open && !drag) place(position) }
  window.addEventListener('resize', reposition)
  viewport?.addEventListener('resize', reposition)
  viewport?.addEventListener('scroll', reposition)
  new ResizeObserver(reposition).observe(dialog)

  function open() {
    lastFocus = document.activeElement
    siteUI.showMenu(false)
    input.value = ''
    dialog.showModal()
    tabs.fit()
    tabs.reset()
    place(position)
    input.focus({preventScroll:true})
  }
  trigger.addEventListener('click', open)
  bar.querySelector('button').addEventListener('click', () => dialog.close())
  dialog.addEventListener('close', () => { drag = null; lastFocus?.focus({preventScroll:true}) })
  dialog.addEventListener('click', e => {
    if (e.target !== dialog) return
    const box = dialog.getBoundingClientRect()
    if (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom) dialog.close()
  })
  document.addEventListener('keydown', e => {
    if (e.defaultPrevented || e.isComposing) return
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault()
      if (!e.repeat) dialog.open ? dialog.close() : open()
    } else if (e.key === 'Escape' && dialog.open) {
      e.preventDefault()
      dialog.close()
    }
  })
})()
