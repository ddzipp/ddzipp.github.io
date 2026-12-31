'use strict'

// Both prompts use these entries. Only these actions can be invoked.
const blogCLI = (() => {
  const {read,save,normalize,matches} = siteUI
  const index = document.querySelector('#finder-index')
  const entries = [...index.content.children].map(a => {
    const {type,label,author,summary,tags,date} = a.dataset
    return {href:a.getAttribute('href'),type,label,date,summary,title:a.textContent,
      haystack:normalize([a.textContent,label,author,summary,tags].join(' '))}
  })
  const posts = entries.filter(e => e.type === 'post')
  const current = posts.find(p => p.href === location.pathname)
  const theme = () => read('scheme') || 'system'
  const active = key => read(key) !== 'off'
  const motion = () => read('still') !== 'yes'
  const article = document.querySelector('.body-grid .prose')
  function setting(key,value) {
    save(key,value)
    siteUI.preferences()
  }
  function navigate(href) { location.assign(href) }
  function page(label) { return entries.find(e => e.type==='page' && e.label===label)?.href }
  function search(terms) {
    return entries.filter(e => matches(e.haystack,terms))
  }
  const logs = []
  function progress() {
    return article ? Math.min(1,scrollY/Math.max(1,article.getBoundingClientRect().bottom+scrollY-innerHeight)) : 0
  }
  function remember() {
    if (!current || !article) return
    save('last',current.href)
    save('progress.'+current.href,String(progress()))
  }
  if (current && article) {
    const previous = Number(read('progress.'+current.href)) || 0
    if (location.hash === '#resume') {
      history.replaceState(history.state,'',location.pathname+location.search)
      addEventListener('load',()=>window.scrollTo(0,previous*Math.max(0,article.getBoundingClientRect().bottom+scrollY-innerHeight)),{once:true})
    }
    save('last',current.href)
    save('visited.'+current.href,'yes')
    addEventListener('pagehide',remember)
    document.addEventListener('visibilitychange',()=>{ if (document.hidden) remember() })
  }
  const descriptions = {
    help:'查看快捷键', theme:'选择浅色、深色或跟随系统', status:'查看站点状态', config:'调整偏好设置',
    search:'搜索文章和页面', posts:'浏览全部文章', open:'按编号或标题打开文章', resume:'继续上次阅读',
    random:'随机阅读一篇', stats:'查看文章与阅读统计', compact:'切换紧凑布局', zen:'切换专注阅读',
    motion:'暂停或恢复动效', pet:'召唤或收起小章鱼', tags:'浏览标签', about:'关于我',
    github:'访问 GitHub ↗', home:'返回首页', terminal:'打开完整终端', clear:'清空输入和历史', exit:'退出终端或面板'
  }
  // Keep older shortcuts callable by exact name without crowding the menu.
  const primary = ['help','open','resume','config','clear','exit']
  function parse(line) {
    const [name,...args] = line.trim().replace(/^[/>]\s*/,'').split(/\s+/)
    return {key:name.toLowerCase(), arg:args.join(' ')}
  }
  function options(line) {
    const {key,arg} = parse(line)
    const names = Object.hasOwn(descriptions,key) ? [key]
      : primary.filter(k=>k.startsWith(key) || descriptions[k].includes(key))
    return names.map(name=>({name,command:line[0]+name+(name===key && arg ? ' '+arg : '')}))
  }
  function config() {
    const flag = value => value ? '开启' : '关闭'
    return [
      ['主题',theme(),null],
      ['动态效果',matchMedia('(prefers-reduced-motion: reduce)').matches ? '系统已减少动效' : flag(motion()),()=>setting('still',motion()?'yes':'no')],
      ['背景颗粒',flag(active('dust')),()=>setting('dust',active('dust')?'off':'on')],
      ['小章鱼互动',flag(active('pet')),()=>setting('pet',active('pet')?'off':'on')],
      ['紧凑布局',flag(read('compact')==='on'),()=>setting('compact',read('compact')==='on'?'off':'on')],
      ['阅读字号',(read('font')||'17')+' px',()=>setting('font',String((Number(read('font')||17)-15)%5+16))]
    ]
  }
  function execute(line, ui) {
    const {key,arg} = parse(line)
    const value = arg.toLowerCase()
    if (!Object.hasOwn(descriptions,key)) return ui.print('未知命令，输入 /help 查看帮助')
    if (key !== 'clear') {
      logs.push(line.trim())
      if (logs.length>60) logs.shift()
    }
    switch (key) {
      case 'help': return ui.help()
      case 'clear': logs.length=0; return ui.clear()
      case 'exit': return ui.close()
      case 'theme':
        if (line.startsWith('>') && !arg) { ui.dismiss(); document.querySelector('.scheme').click(); return }
        if (!arg) return ui.menu('theme')
        if (!['system','light','dark'].includes(value)) return ui.print('/theme light | dark | system')
        ui.dismiss()
        siteUI.setTheme(value)
        return
      case 'config': return ui.menu('config')
      case 'status': return ui.print(['ddzipp.log   ·   Jekyll','主题  '+theme(),'位置  ~'+location.pathname,
        '动效  '+(siteUI.still()?'已暂停':'已开启')].join('\n'))
      case 'stats': {
        const drafts = posts.filter(p=>p.date==='草稿').length
        const visited = posts.filter(p=>read('visited.'+p.href)).length
        return ui.print(posts.length+' 篇文章 · '+new Set(posts.map(p=>p.label)).size+' 个主题 · '+drafts+' 篇草稿\n此浏览器已访问 '+visited+' 篇')
      }
      case 'motion':
        if (value && !['on','off'].includes(value)) return ui.print('/motion on | off')
        setting('still',(value ? value==='off' : motion()) ? 'yes' : 'no')
        return ui.print(siteUI.still()?'动效已暂停（遵循系统设置）':'动效已开启')
      case 'compact':
        setting('compact',read('compact')==='on'?'off':'on')
        ui.dismiss()
        return
      case 'pet':
        ui.dismiss()
        document.querySelector('.companion').dispatchEvent(new Event('summon'))
        return
      case 'zen':
        if (!article) return ui.print('请在文章页输入 /zen 或按 Z')
        ui.dismiss()
        siteUI.setZen(!document.documentElement.classList.contains('zen'))
        return
      case 'search': return ui.results(arg,false)
      case 'posts': return ui.results('',true)
      case 'open': {
        if (!arg) return ui.results('',true)
        const found = /^\d+$/.test(arg) ? posts[Number(arg)-1] : posts.find(p=>normalize(p.title).includes(normalize(arg)))
        if (!found) return ui.print('没有匹配的文章，输入 /posts 查看编号')
        return navigate(found.href)
      }
      case 'resume': {
        const post = posts.find(p=>p.href===read('last'))
        if (!post) return ui.print('还没有阅读记录')
        if (post===current) { ui.dismiss(); return }
        return navigate(post.href+'#resume')
      }
      case 'random': {
        const pool = posts.filter(p=>p!==current)
        return pool.length ? navigate(pool[Math.floor(Math.random()*pool.length)].href) : ui.print('暂无其他文章')
      }
      case 'github': return navigate(index.dataset.github)
      default: {
        const href = page(key.toUpperCase())
        return href ? navigate(href) : ui.print('当前没有这个页面')
      }
    }
  }
  return {execute,config,options,parse,descriptions,logs,search,posts,theme}
})()
