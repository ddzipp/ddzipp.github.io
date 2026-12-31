'use strict'

;(() => {
  const terminal = document.querySelector('.terminal')
  const cli = blogCLI
  const form = terminal.querySelector('form')
  const field = form.querySelector('input')
  const suggestions = terminal.querySelector('#suggestions')
  const status = terminal.querySelector('[role=status]')
  const posts = terminal.querySelector('.term-posts')
  const links = [...posts.children]
  let active = -1
  let historyCursor = cli.logs.length
  let results = links

  function mark(item,selected) {
    if (!item) return
    if (item.dataset.command) item.setAttribute('aria-selected',selected)
    else item.classList.toggle('chosen',selected)
  }
  function choose(index) {
    mark(results[active],false)
    active = Math.max(0,Math.min(index,results.length-1))
    const option = results[active]
    mark(option,true)
    if (option?.dataset.command) field.setAttribute('aria-activedescendant',option.id)
    else field.removeAttribute('aria-activedescendant')
  }
  function update() {
    const value = field.value.trimStart()
    const commands = /^[/>]/.test(value)
    suggestions.hidden = !commands
    posts.hidden = commands
    field.setAttribute('aria-expanded', commands)
    mark(results[active],false)
    active = -1
    suggestions.replaceChildren()
    if (commands) {
      for (const {name,command} of cli.options(value)) {
        const item = document.createElement('button')
        item.type = 'button'
        item.tabIndex = -1
        item.id = 'suggest-'+name
        item.setAttribute('role','option')
        item.setAttribute('aria-selected',false)
        item.dataset.command = command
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
    if (value) choose(0)
    else field.removeAttribute('aria-activedescendant')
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
    menu(name) { document.querySelector('#finder').dispatchEvent(new CustomEvent('settings',{detail:name})) },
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
  document.addEventListener('keydown',e=>{
    if (e.defaultPrevented || e.isComposing || e.metaKey || e.ctrlKey || e.altKey || !['/', '?'].includes(e.key)) return
    if (e.target.closest('dialog,input,textarea,select,[contenteditable]')) return
    e.preventDefault()
    promptLine(e.key)
  })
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
