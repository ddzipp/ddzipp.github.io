'use strict'

;(() => {
  const prose = document.querySelector('.body-grid .prose')
  const heading = document.querySelector('.post-head h1')
  const rail = document.querySelector('.rail-title')
  const contents = document.querySelector('.contents')
  const tree = contents.querySelector('nav')
  const meter = document.querySelector('.meter')
  const filled = meter.querySelector('b')
  const empty = meter.querySelector('.blocks span')
  const percent = meter.querySelector('output')
  const line = document.querySelector('.top-progress')
  const behavior = () => siteUI.still() ? 'auto' : 'smooth'
  const sections = [...prose.querySelectorAll('h2, h3')].filter(h => h.textContent.trim())
  const branches = new Map()
  let parent = null

  const links = sections.map((section, i) => {
    if (!section.id) {
      let id = 'section-' + (i + 1)
      while (document.getElementById(id)) id += '-'
      section.id = id
    }
    const link = document.createElement('a')
    link.style.setProperty('--row', Math.min(i, 9))
    link.href = '#' + encodeURIComponent(section.id)
    link.textContent = link.title = section.textContent.trim()
    const anchor = document.createElement('a')
    anchor.className = 'section-link'
    anchor.href = link.hash
    anchor.setAttribute('aria-label', '链接到 ' + link.title)
    section.prepend(anchor)
    if (section.tagName === 'H2' || !parent) {
      tree.append(link)
      if (section.tagName === 'H2') parent = link
    } else {
      if (!branches.has(parent)) {
        const group = document.createElement('div')
        group.id = 'branch-' + i
        group.className = 'branches'
        group.append(document.createElement('div'))
        parent.setAttribute('aria-controls', group.id)
        tree.append(group)
        branches.set(parent, group)
      }
      branches.get(parent).firstChild.append(link)
    }
    link.addEventListener('click', e => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey || e.button) return
      e.preventDefault()
      if (location.hash !== link.hash) history.pushState(null, '', link.hash)
      section.scrollIntoView({behavior:behavior(), block:'start'})
      if (e.detail === 0) {
        section.tabIndex = -1
        section.focus({preventScroll:true})
      }
    })
    return link
  })
  contents.hidden = !links.length
  meter.hidden = false
  let active = -1
  let frame = null
  let previous = -1
  function keepVisible() {
    const link = links[active]
    if (!link || !tree.clientHeight || tree.contains(document.activeElement)) return
    const box = tree.getBoundingClientRect()
    const current = link.getBoundingClientRect()
    if (current.bottom > box.bottom) tree.scrollTop += current.bottom - box.bottom
    if (current.top < box.top) tree.scrollTop -= box.top - current.top
  }
  tree.addEventListener('transitionend', keepVisible)
  function measure() {
    frame = null
    const end = prose.getBoundingClientRect().bottom + scrollY - innerHeight
    const ratio = end <= 0 ? 1 : Math.max(0, Math.min(1, scrollY / end))
    const count = Math.round(28 * ratio)
    // Headings follow document order. Read only the positions needed for this frame.
    let lo = 0, hi = sections.length
    const threshold = .4 * innerHeight
    while (lo < hi) {
      const mid = (lo + hi) >>> 1
      if (sections[mid].getBoundingClientRect().top < threshold) lo = mid + 1
      else hi = mid
    }
    const current = sections.length ? Math.max(0,lo-1) : -1
    rail.classList.toggle('shown', heading.getBoundingClientRect().bottom < 0)
    if (ratio !== previous) {
      line.style.transform = 'scaleX(' + ratio + ')'
      if (count !== Math.round(28 * previous)) {
        filled.textContent = '▓'.repeat(count)
        empty.textContent = '░'.repeat(28 - count)
      }
      const label = String(Math.round(100 * ratio)).padStart(2, '0') + '%'
      if (label !== percent.textContent) percent.textContent = label
      if (ratio === 1 && previous >= 0 && previous < 1) document.dispatchEvent(new Event('readcomplete'))
      previous = ratio
    }
    if (current !== active) {
      links[active]?.removeAttribute('aria-current')
      active = current
      const selected = links[active]
      selected.setAttribute('aria-current', 'location')
      for (const [head, group] of branches) {
        const open = head === selected || group.contains(selected)
        head.setAttribute('aria-expanded', open)
        group.classList.toggle('open', open)
      }
      requestAnimationFrame(keepVisible)
    }
  }
  const refresh = () => { if (frame === null) frame = requestAnimationFrame(measure) }
  window.addEventListener('scroll', refresh, {passive:true})
  window.addEventListener('resize', refresh)
  window.addEventListener('pageshow', refresh)
  const observer = new ResizeObserver(refresh)
  observer.observe(prose)
  observer.observe(document.querySelector('.post-head'))
  new ResizeObserver(keepVisible).observe(tree)
  const overflow = new ResizeObserver(entries => {
    for (const {target} of entries) {
      if (target.scrollWidth > target.clientWidth) target.tabIndex = 0
      else target.removeAttribute('tabindex')
    }
  })
  prose.querySelectorAll('pre, table').forEach(element => overflow.observe(element))
  document.addEventListener('keydown', e => {
    if (e.isComposing || e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return
    if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return
    if (document.querySelector('dialog[open]') || e.target.closest('input,textarea,select,[contenteditable],video,audio,[role=slider],.topic-pop')) return
    e.preventDefault()
    window.scrollBy({top:e.key === 'ArrowDown' ? 340 : -340, behavior:behavior()})
  })

  // Keep the action width unchanged while its label switches to a confirmation.
  const resets = new WeakMap()
  const status = document.createElement('span')
  status.className = 'sr'
  status.setAttribute('role', 'status')
  document.body.append(status)
  function copyLabel(button, title) {
    button.hidden = false
    button.classList.add('copy')
    button.setAttribute('aria-label', title)
    const label = document.createElement('span')
    label.textContent = title
    const done = document.createElement('span')
    done.textContent = '已复制'
    done.setAttribute('aria-hidden','true')
    button.replaceChildren(label, done)
  }
  function copied(button, what) {
    document.dispatchEvent(new Event('copysuccess'))
    clearTimeout(resets.get(button))
    button.classList.add('copied')
    status.textContent = what + '已复制'
    resets.set(button, setTimeout(() => {
      button.classList.remove('copied')
      if (status.textContent === what + '已复制') status.textContent = ''
    }, 2000))
  }
  async function copyText(value) {
    try {
      await navigator.clipboard.writeText(value)
      return true
    } catch {
      const field = document.createElement('textarea')
      const focus = document.activeElement
      field.value = value
      field.readOnly = true
      field.className = 'sr'
      document.body.append(field)
      field.focus({preventScroll:true})
      field.select()
      let ok = false
      try { ok = document.execCommand('copy') } catch {}
      field.remove()
      focus?.focus({preventScroll:true})
      return ok
    }
  }

  function codeBlocks() {
    for (const pre of prose.querySelectorAll('pre')) {
      const code = pre.querySelector('code') || pre
      const outer = pre.closest('.highlighter-rouge') || pre
      const token = [outer, pre, code].flatMap(node => [...node.classList]).find(c => c.startsWith('language-'))
      const lang = token?.slice(9) || 'text'
      const prompt = lang === 'prompt' || outer.matches('.prompt,[data-prompt]')
      const block = document.createElement('div')
      const bar = document.createElement('div')
      const kind = document.createElement('span')
      const copy = document.createElement('button')
      copy.type = 'button'
      kind.textContent = prompt ? 'PROMPT' : 'CODE'
      if (!prompt && code !== pre) {
        const lines = code.textContent.replace(/\n$/, '').split('\n').length
        if (lines > 1) {
          pre.dataset.lines = Array.from({length:lines}, (_, i) => i + 1).join('\n')
        }
      }
      if (!prompt) {
        const type = document.createElement('span')
        const names = {plaintext:'Text', text:'Text', sh:'Shell', bash:'Bash', python:'Python', js:'JavaScript', javascript:'JavaScript', json:'JSON', html:'HTML', css:'CSS', c:'C', cpp:'C++', yaml:'YAML'}
        type.textContent = Object.hasOwn(names, lang) ? names[lang] : lang
        kind.append(type)
      }
      copyLabel(copy, '复制')
      copy.setAttribute('aria-label', prompt ? '复制提示词' : '复制代码')
      copy.addEventListener('click', async () => {
        if (await copyText(code.textContent)) copied(copy, prompt ? '提示词' : '代码')
        else {
          const range = document.createRange()
          range.selectNodeContents(code)
          const selection = getSelection()
          selection.removeAllRanges()
          selection.addRange(range)
          siteUI.notice('内容已选中，请手动复制')
        }
      })
      block.className = 'snippet' + (prompt ? ' prompt' : '')
      bar.className = 'snippet-bar'
      bar.append(kind, copy)
      outer.before(block)
      block.append(bar, outer)
    }
  }

  function sharing() {
    const copyUrl = document.querySelector('#copy-url')
    copyLabel(copyUrl, '复制链接')
    copyUrl.addEventListener('click', async () => {
      if (await copyText(location.href)) copied(copyUrl, '链接')
      else siteUI.notice('请从地址栏复制当前链接')
    })

    const copyMd = document.querySelector('#copy-markdown')
    const inline = document.querySelector('#local-markdown')?.content.textContent
    const download = document.createElement('a')
    download.className = 'download'
    download.textContent = '↓'
    download.title = '下载 Markdown'
    download.setAttribute('aria-label', download.title)
    download.download = heading.textContent + '.md'
    copyLabel(copyMd, '复制 Markdown')
    const pair = document.createElement('div')
    pair.className = 'markdown-tools'
    copyMd.before(pair)
    pair.append(copyMd, download)
    const file = text => URL.createObjectURL(new Blob([text], {type:'text/markdown;charset=utf-8'}))
    download.href = inline ? file(inline) : copyMd.href
    let request
    function markdown() {
      if (inline) return Promise.resolve(inline)
      request ||= fetch(copyMd.href).then(async response => {
        if (!response.ok || response.headers.get('content-type')?.includes('text/html')) throw new Error('Markdown unavailable')
        const text = await response.text()
        if (text.startsWith('---')) return '# ' + heading.textContent + '\n\n' + text.replace(/^---\r?\n[\s\S]*?\r?\n---\s*/, '')
        return text
      }).catch(error => { request = null; throw error })
      return request
    }
    const warm = () => { markdown().catch(() => {}) }
    copyMd.addEventListener('pointerenter', warm)
    copyMd.addEventListener('focus', warm)
    if (copyMd.tagName === 'A') {
      copyMd.setAttribute('role', 'button')
      copyMd.addEventListener('keydown', e => {
        if (e.key === ' ') { e.preventDefault(); copyMd.click() }
      })
    }
    copyMd.addEventListener('click', async e => {
      if (e.button || e.altKey || e.metaKey || e.ctrlKey || e.shiftKey) return
      e.preventDefault()
      const data = markdown()
      let ok = false
      try {
        // Supply a promise on the original click for browsers requiring transient activation.
        if (window.ClipboardItem && navigator.clipboard?.write) {
          const blob = data.then(value => new Blob([value], {type:'text/plain'}))
          blob.catch(() => {})
          await navigator.clipboard.write([new ClipboardItem({'text/plain':blob})])
          ok = true
        }
      } catch {}
      try {
        if (ok || await copyText(await data)) copied(copyMd, 'Markdown')
        else {
          siteUI.notice('自动复制失败，请打开文件手动复制')
          window.open(download.href, '_blank', 'noopener')
        }
      } catch {
        siteUI.notice('未能读取文章，点击 ↓ 可直接打开 Markdown')
      }
    })
  }

  function relatedPosts() {
    const block = document.querySelector('.related')
    if (!block) return
    const feed = block.querySelector('.related-list')
    const more = block.querySelector('.load-more')
    const rows = [...feed.children]
    let limit = 5
    let topic = ''
    let animation
    function paint(animate) {
      const before = feed.getBoundingClientRect().height
      animation?.cancel()
      let n = 0
      for (const row of rows) {
        const match = !topic || topic === row.dataset.topic
        if (match) n++
        row.hidden = !match || n > limit
      }
      more.hidden = n <= limit
      block.querySelector('[role=status]').textContent = '共 ' + n + ' 篇，已显示 ' + Math.min(n, limit) + ' 篇'
      const after = feed.getBoundingClientRect().height
      if (animate && !siteUI.still() && before !== after) {
        animation = feed.animate([{height:before+'px'}, {height:after+'px'}], {duration:500,easing:'cubic-bezier(.19,1,.22,1)'})
      }
    }
    siteUI.filters(block.querySelector('.filters'), next => {
      topic = next
      limit = 5
      paint(true)
    })
    more.addEventListener('click', e => {
      const next = rows.find(row => row.hidden && (!topic || row.dataset.topic === topic))
      limit += 5
      paint(true)
      if (e.detail === 0) next?.focus({preventScroll:true})
    })
    siteUI.tapRows(feed, '.related-row')
    paint(false)
  }

  // Opt-in muted diagrams. Leave ordinary embedded players and their audio alone.
  for (const video of prose.querySelectorAll('video[data-demo]')) {
    const box = video.closest('figure')
    const caption = box?.querySelector('figcaption')
    if (!caption) continue
    const toggle = document.createElement('button')
    toggle.type = 'button'
    caption.append(toggle)
    video.controls = video.loop = false
    video.muted = true
    let visible = false
    let held = false
    let chosen = false
    let loopTimer
    const allowed = () => visible && !held && !document.hidden && (chosen || !siteUI.still())
    function label() {
      toggle.textContent = loopTimer || !video.paused ? '暂停' : '播放'
      toggle.setAttribute('aria-label', toggle.textContent + ' · ' + video.getAttribute('aria-label'))
    }
    function update() {
      if (!allowed()) {
        clearTimeout(loopTimer)
        loopTimer = null
        video.pause()
      } else if (!loopTimer) {
        video.play().catch(label)
      }
      label()
    }
    video.addEventListener('ended', () => {
      if (allowed()) loopTimer = setTimeout(() => { loopTimer = null; update() }, 3000)
      label()
    })
    video.addEventListener('playing', label)
    video.addEventListener('pause', label)
    toggle.addEventListener('click', () => {
      held = !!loopTimer || !video.paused
      chosen = !held
      update()
    })
    new IntersectionObserver(entries => {
      visible = entries[entries.length - 1].isIntersecting
      update()
    }).observe(box)
    document.addEventListener('visibilitychange', update)
    document.addEventListener('motionchange', () => { chosen = false; update() })
    label()
  }

  codeBlocks()
  sharing()
  relatedPosts()
  measure()
  // Restore deep links after the code headers and web font have settled.
  const initial = links.find(a => a.hash === location.hash)
  if (initial) {
    const y = scrollY
    document.fonts.ready.then(() => {
      if (location.hash === initial.hash && scrollY === y) sections[links.indexOf(initial)].scrollIntoView({block:'start'})
    })
  }
})()
