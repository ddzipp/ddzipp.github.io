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
    rows[selected]?.setAttribute('aria-selected', false)
    selected = Math.max(0,Math.min(rows.length-1,i))
    rows[selected]?.setAttribute('aria-selected',true)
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
    item.setAttribute('aria-selected',false)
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
    close:closePanel,
    dismiss:closePanel,
    menu:menuView,
    results(q,only) { reset(q); postsOnly=only; render() }
  }
  function render() {
    const value = input.value.trimStart()
    const commands = /^[/>]/.test(value)
    dialog.classList.toggle('command-mode',commands)
    list.replaceChildren()
    if (commands) {
      for (const {name,command} of cli.options(value)) {
        const item = row(['❯','/'+name,cli.descriptions[name]],()=>cli.execute(command,ui))
        item.dataset.command = name
      }
    } else {
      const terms = siteUI.keywords(value)
      const highlight = siteUI.highlighter(terms)
      const results = postsOnly ? cli.posts : cli.search(terms)
      for (const entry of results) {
        const number = postsOnly ? String(list.children.length+1).padStart(2,'0') : '❯'
        const item = row([number,entry.title,entry.date,entry.label],null,entry.href)
        if (postsOnly) item.className = 'numbered'
        const title = item.children[1]
        highlight(title)
        highlight(item.lastElementChild)
        if (terms.length && entry.summary) {
          const summary = document.createElement('small')
          summary.textContent = entry.summary
          highlight(summary)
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

  dialog.addEventListener('settings', e => { open(); menuView(e.detail) })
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
    } else if (!dialog.open && !document.body.classList.contains('command-view') && !e.metaKey && !e.ctrlKey && !e.altKey && ['/', '?'].includes(e.key)
      && !e.target.closest('input,textarea,select,[contenteditable]')) {
      e.preventDefault()
      open('/')
      if (e.key==='?') ui.help()
    }
  })
})()
