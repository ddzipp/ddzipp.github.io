'use strict'

;(() => {
  const catalog = document.querySelector('.catalog')
  const search = catalog.querySelector('.search')
  const box = catalog.querySelector('#searchbox')
  const query = box.querySelector('input')
  const empty = catalog.querySelector('#empty')
  const status = catalog.querySelector('[role=status]')
  const params = new URLSearchParams(location.search)
  // Both lists are rendered in site.posts order.
  const articles = [...catalog.querySelectorAll('.story')].map((link,i) => ({
    link, post:blogCLI.posts[i], labels:link.querySelectorAll('h2, .summary, .category')
  }))
  let visible = []
  let topic = ''

  function render(animate = false) {
    const phrase = query.value.trim()
    const terms = siteUI.keywords(phrase)
    const highlight = siteUI.highlighter(terms)
    visible = []
    for (const {link,post,labels} of articles) {
      const match = (!topic || topic === post.label) && siteUI.matches(post.haystack,terms)
      link.hidden = !match
      link.classList.toggle('featured',match && !visible.length)
      if (!match) continue
      visible.push(link)
      labels.forEach(highlight)
      if (animate && !siteUI.still()) {
        link.animate([{opacity:0,transform:'translateY(4px)'},{opacity:1,transform:'none'}],
          {duration:200,easing:'ease-out'})
      }
    }
    empty.hidden = !!visible.length
    if (!visible.length) document.dispatchEvent(new Event('nomatches'))
    status.textContent = visible.length ? '共 ' + visible.length + ' 篇文章' : '没有找到匹配的文章。'
    catalog.classList.toggle('searching',!!terms.length)
    const url = new URL(location.href)
    for (const [key,value] of [['topic',topic],['q',phrase]]) {
      if (value) url.searchParams.set(key,value)
      else url.searchParams.delete(key)
    }
    if (url.href !== location.href) history.replaceState(history.state,'',url)
  }
  const topics = siteUI.filters(catalog.querySelector('.filters'), (next,restore) => {
    const changed = topic !== next
    topic = next
    render(changed && !restore)
  })
  function show(open) {
    box.hidden = !open
    search.hidden = open
    search.setAttribute('aria-expanded',open)
  }
  function start() {
    siteUI.showMenu(false)
    show(true)
    query.focus()
  }
  function close(clearTopic = false) {
    show(false)
    query.value = ''
    if (clearTopic) topics.reset()
    else render()
    search.focus()
  }
  query.value = params.get('q') || ''
  show(!!query.value)
  topics.restore(params.get('topic'))
  search.addEventListener('click',start)
  box.querySelector('button').addEventListener('click',()=>close())
  empty.querySelector('button').addEventListener('click',()=>close(true))
  query.addEventListener('input',()=>render())
  document.addEventListener('keydown',e=>{
    if (e.isComposing || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || e.target.closest('dialog')) return
    if (e.key==='Escape' && !box.hidden) {
      e.preventDefault()
      close()
    } else if (e.key.toLowerCase()==='s' && !e.repeat && !e.target.closest('input,textarea,select,[contenteditable]')) {
      e.preventDefault()
      start()
    } else if (!box.hidden) {
      const row = e.target.closest('.story')
      if (!row && e.target !== query) return
      if (e.key==='Enter' && !row) {
        e.preventDefault()
        visible[0]?.click()
      } else if (e.key==='ArrowDown' || e.key==='ArrowUp') {
        e.preventDefault()
        const next = visible.indexOf(row) + (e.key==='ArrowDown' ? 1 : -1)
        const target = next < 0 ? query : visible[next]
        target?.focus()
      }
    }
  })
})()
