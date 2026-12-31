'use strict'

;(() => {
  const dialog = document.querySelector('#finder')
  const trigger = document.querySelector('.open-finder')
  const bar = dialog.querySelector('.finder-bar')
  const input = dialog.querySelector('#find')
  const list = dialog.querySelector('#hits')
  const count = dialog.querySelector('#hit-count')
  const shortcut = /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘ K' : 'Ctrl K'
  trigger.title = '全站搜索与命令 · ' + shortcut
  trigger.hidden = false
  function closePanel() {
    leaveMenu()
    input.blur()
    dialog.close()
    lastFocus?.focus({preventScroll:true})
  }
  const cli = blogCLI
  const output = dialog.querySelector('.console-output')
  const button = dialog.querySelector('.commands')
  let selected = 0, historyIndex, lastFocus, menu, parentMenu, postsOnly = false
  const themes = [['light','浅色'],['dark','深色'],['system','跟随系统']]
  const helpText = '↑↓ 选择 · Tab 补全 · Enter 执行 · Esc 返回\nCtrl K 搜索 · S 首页筛选 · Z 专注阅读 · Ctrl L 清空'
  function leaveMenu() {
    if (menu==='theme') siteUI.setTheme(cli.theme(),true)
    menu = parentMenu = ''
  }
  function select(i) {
    const rows = list.children
    selected = Math.max(0,Math.min(rows.length-1,i))
    for (const row of rows) row.setAttribute('aria-selected',row===rows[selected])
    if (!rows[selected]) { input.removeAttribute('aria-activedescendant'); return }
    input.setAttribute('aria-activedescendant',rows[selected].id)
    rows[selected].scrollIntoView({block:'nearest'})
    if (menu==='theme') siteUI.setTheme(themes[selected][0],true)
  }
  function row(parts, action, href) {
    const item = document.createElement('a')
    item.id = 'hit-'+list.children.length
    item.tabIndex = -1
    item.setAttribute('role','option')
    if (href) item.href = href
    if (action) item.addEventListener('click',action)
    for (const text of parts) {
      const span = document.createElement('span')
      span.textContent = text || ''
      item.append(span)
    }
    list.append(item)
    return item
  }
  function show(text = '') {
    output.hidden = !text
    output.textContent = text
  }
  function reset(value = '') {
    leaveMenu()
    input.value = value
    postsOnly = false
    show()
    historyIndex = cli.logs.length
    input.focus({preventScroll:true})
  }
  function menuView(name,index=0) {
    parentMenu = name==='theme' && menu==='config' ? 'config' : ''
    menu = name
    historyIndex = cli.logs.length
    input.value = '/'+name
    dialog.classList.add('command-mode')
    show(name==='theme'?'选择主题 · 回车保存，Esc 取消':'偏好设置 · 回车切换')
    list.replaceChildren()
    if (name==='theme') {
      index = themes.findIndex(([key])=>key===cli.theme())
      for (const [key,title] of themes) {
        row(['❯',key,title+(key===cli.theme()?'  ✓':'')],()=>{
          siteUI.setTheme(key)
          if (parentMenu) menuView('config')
          else closePanel()
        })
      }
    } else {
      cli.config().forEach(([key,value,run],i)=>row(['❯',key,value],()=>{
        if (!run) return menuView('theme')
        run()
        menuView('config',i)
      }))
    }
    count.textContent = '/'+name
    select(index)
    input.focus({preventScroll:true})
  }
  const ui = {
    print(text) { reset(); render(); show(text) },
    help() { reset('/'); render(); show(helpText) },
    clear() { reset(); render() },
    close() { closePanel() },
    dismiss() { closePanel() },
    menu:menuView,
    results(q,only) { reset(q); postsOnly=only; render() }
  }
  function render() {
    const value = input.value.trimStart()
    const commands = /^[/>]/.test(value)
    dialog.classList.toggle('command-mode',commands)
    list.replaceChildren()
    if (commands) {
      const {key,arg} = cli.parse(value)
      for (const name of cli.options(value)) {
        const command = value[0]+name+(name===key && arg ? ' '+arg : '')
        const item = row(['❯','/'+name,cli.descriptions[name]],()=>cli.execute(command,ui))
        item.dataset.command = name
      }
    } else {
      const terms = siteUI.keywords(value)
      const results = postsOnly ? cli.posts : cli.search(value)
      for (const entry of results) {
        const number = postsOnly ? String(list.children.length+1).padStart(2,'0') : '❯'
        const item = row([number,entry.title,entry.date,entry.label],null,entry.href)
        if (postsOnly) item.className = 'numbered'
        const title = item.children[1]
        siteUI.highlight(title,terms)
        siteUI.highlight(item.lastElementChild,terms)
        if (terms.length && entry.summary) {
          const summary = document.createElement('small')
          summary.textContent = entry.summary
          siteUI.highlight(summary,terms)
          title.append(summary)
        }
      }
    }
    count.textContent = list.children.length ? list.children.length+(commands?' 条命令':' 条结果') : '没有匹配项'
    if (!list.children.length) document.dispatchEvent(new Event('nomatches'))
    list.scrollTop = 0
    select(0)
  }
  button.addEventListener('click',()=>{ reset('/'); render() })
  input.addEventListener('input',()=>{
    leaveMenu()
    show()
    historyIndex = cli.logs.length
    postsOnly = false
    if (input.value==='?') return ui.help()
    render()
  })
  input.addEventListener('keydown',e=>{
    if (e.isComposing || e.altKey || e.metaKey || e.shiftKey) return
    if (e.ctrlKey) {
      if (e.key.toLowerCase()==='l') { e.preventDefault(); cli.execute('/clear',ui) }
      return
    }
    const option = list.children[selected]
    if (e.key==='Tab' && option?.dataset.command && !cli.parse(input.value).arg && input.value !== '/'+option.dataset.command+' ') {
      e.preventDefault()
      input.value='/'+option.dataset.command+' '
      render()
    } else if (e.key==='ArrowDown' || e.key==='ArrowUp') {
      e.preventDefault()
      const dir = e.key==='ArrowUp' ? -1 : 1
      if (historyIndex<cli.logs.length || (!input.value && !postsOnly && !selected && dir<0 && cli.logs.length)) {
        historyIndex = Math.max(0,Math.min(cli.logs.length,historyIndex+dir))
        input.value=cli.logs[historyIndex] || ''
        show()
        render()
      } else select(selected+dir)
    } else if (e.key==='Enter') {
      e.preventDefault()
      option?.click()
    }
  })
  list.addEventListener('pointermove', e => {
    const item = e.target.closest('a')
    if (item && e.pointerType==='mouse' && item!==list.children[selected]) select([...list.children].indexOf(item))
  })
  list.addEventListener('click', e => {
    if (e.target.closest('a[href]') && !e.ctrlKey && !e.metaKey) closePanel()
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

  function open(value='') {
    lastFocus = document.activeElement
    siteUI.showMenu(false)
    dialog.showModal()
    reset(value)
    render()
    place(position)
  }
  trigger.addEventListener('click',()=>open())
  bar.querySelector('button').addEventListener('click',()=>closePanel())
  dialog.addEventListener('close',()=>{
    if (!dialog.open && menu) leaveMenu()
    drag=null
  })
  dialog.addEventListener('click',e=>{
    if (e.target!==dialog) return
    const box=dialog.getBoundingClientRect()
    if (e.clientX<box.left || e.clientX>box.right || e.clientY<box.top || e.clientY>box.bottom) closePanel()
  })
  document.addEventListener('keydown',e=>{
    if (e.defaultPrevented || e.isComposing) return
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase()==='k') {
      e.preventDefault()
      if (!e.repeat) dialog.open ? closePanel() : open()
    } else if (e.key==='Escape' && dialog.open) {
      e.preventDefault()
      if (parentMenu) { leaveMenu(); menuView('config') }
      else if (menu || postsOnly || !output.hidden) { reset('/'); render() }
      else if (/^[/>].+/.test(input.value)) { reset('/'); render() }
      else closePanel()
    } else if (!dialog.open && !e.metaKey && !e.ctrlKey && !e.altKey && ['/', '?'].includes(e.key)
      && !e.target.closest('input,textarea,select,[contenteditable]')) {
      e.preventDefault()
      if (terminal) { promptLine(e.key); return }
      open('/')
      if (e.key==='?') ui.help()
    }
  })

  const terminal = document.querySelector('.terminal')
  if (!terminal) return
  const form = terminal.querySelector('form')
  const field = form.querySelector('input')
  const suggestions = terminal.querySelector('#suggestions')
  const status = terminal.querySelector('[role=status]')
  const posts = terminal.querySelector('.term-posts')
  const links = [...posts.children]
  let active = -1
  let historyCursor = cli.logs.length
  let results = links

  function choose(index) {
    active = Math.max(0, Math.min(index, results.length-1))
    for (const item of results) {
      if (item.dataset.command) item.setAttribute('aria-selected', item===results[active])
      else item.classList.toggle('chosen', item===results[active])
    }
    const option = results[active]
    if (option?.dataset.command) field.setAttribute('aria-activedescendant', option.id)
    else field.removeAttribute('aria-activedescendant')
  }
  function update() {
    const value = field.value.trimStart()
    const commands = /^[/>]/.test(value)
    suggestions.hidden = !commands
    posts.hidden = commands
    field.setAttribute('aria-expanded', commands)
    suggestions.replaceChildren()
    if (commands) {
      const {key,arg} = cli.parse(value)
      for (const name of cli.options(value)) {
        const item = document.createElement('button')
        item.type = 'button'
        item.tabIndex = -1
        item.id = 'suggest-'+name
        item.setAttribute('role','option')
        item.dataset.command = value[0]+name+(name===key && arg ? ' '+arg : '')
        const label = document.createElement('span')
        label.textContent = '/'+name
        item.append(label,cli.descriptions[name])
        suggestions.append(item)
      }
      results = [...suggestions.children]
    } else {
      const terms = siteUI.keywords(value)
      results = links.filter((link,i)=>{
        link.hidden = !siteUI.matches(cli.posts[i].haystack,terms)
        return !link.hidden
      })
    }
    if (value.trim()) choose(0)
    else {
      active = -1
      field.removeAttribute('aria-activedescendant')
      for (const link of links) link.classList.remove('chosen')
    }
    status.textContent = results.length ? '' : commands ? '没有匹配的命令，输入 / 查看列表。' : '没有匹配的文章。'
  }
  function promptLine(value='') {
    historyCursor = cli.logs.length
    field.value = value==='?' ? '/' : value
    update()
    if (value==='?') status.textContent = '↑↓ 选择 · Tab 补全 · Enter 执行 · Esc 返回'
    field.focus({preventScroll:true})
  }
  const termUI = {
    print(text) { status.textContent = text },
    clear() { promptLine() },
    close() { document.querySelector('.brand').click() },
    dismiss() {},
    menu(name) { open(); menuView(name) },
    help() { promptLine('?') },
    results(q) { promptLine(q); choose(0) }
  }
  function submit() {
    const item = results[active]
    if (!item) return
    if (!item.dataset.command) return item.click()
    const line = item.dataset.command
    promptLine()
    cli.execute(line,termUI)
    historyCursor = cli.logs.length
  }
  form.hidden = false
  form.addEventListener('submit',e=>{ e.preventDefault(); submit() })
  form.querySelector('.slash').addEventListener('click',()=>promptLine(suggestions.hidden ? '/' : ''))
  suggestions.addEventListener('click',e=>{
    const item=e.target.closest('button')
    if (item) { choose(results.indexOf(item)); submit() }
  })
  field.addEventListener('input',()=>{
    historyCursor = cli.logs.length
    if (field.value==='?') promptLine('?')
    else update()
  })
  field.addEventListener('keydown',e=>{
    if (e.isComposing || e.altKey || e.metaKey || e.shiftKey) return
    if (e.ctrlKey) {
      if (e.key.toLowerCase()==='l') { e.preventDefault(); cli.execute('/clear',termUI) }
      return
    }
    if (e.key==='Escape') {
      e.preventDefault()
      if (field.value || status.textContent) promptLine()
      else field.blur()
    } else if (e.key==='Tab' && results[active]?.dataset.command) {
      const completion = results[active].dataset.command+' '
      if (field.value!==completion) { e.preventDefault(); promptLine(completion) }
    } else if (e.key==='ArrowUp' || e.key==='ArrowDown') {
      e.preventDefault()
      const direction = e.key==='ArrowUp' ? -1 : 1
      if (historyCursor<cli.logs.length || (!field.value && direction<0 && active<0 && cli.logs.length)) {
        historyCursor=Math.max(0,Math.min(cli.logs.length,historyCursor+direction))
        field.value=cli.logs[historyCursor] || ''
        update()
      } else {
        choose(active+direction)
        results[active]?.scrollIntoView({block:'nearest'})
      }
    }
  })
  if (innerWidth>900) field.focus({preventScroll:true})
})()
