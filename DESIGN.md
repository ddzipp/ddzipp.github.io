# ddzipp.log

这是本站的默认 Jekyll 主题。首页按日期倒序展示文章，首篇展示摘要，标记为“最新”或“草稿”，随搜索结果或主题筛选变化。首页地址中的 q 和 topic 分别保存关键词和主题，空格分隔的关键词需要全部匹配。个人资料和导航在 `_config.yml`。主要参考 [claude.dev 的文章页](https://claude.dev/blog/rethinking-claude-code-best-practices/)。

## 本地预览

在仓库根目录运行以下命令。Ruby 环境需要 Bundler，Windows 上编译依赖可使用 RubyInstaller + Devkit。

```sh
bundle install
bundle exec jekyll serve --config _config.yml,_dev/_config.yml --drafts
```

[含草稿的预览](http://127.0.0.1:4100/) 写入 `_site-dev/`，带有禁止搜索引擎索引的标记。正式构建使用 `bundle exec jekyll build`，输出到 `_site/`，不收录 `_drafts/`。本地服务运行时应避免另一个服务占用相同端口。

## 写文章

在 `_drafts/` 新建 Markdown 文件。Git 默认忽略这个目录，草稿只保存在本机。可以从下面的结构开始。

````markdown
---
title: 我的第一篇随笔
subtitle: 在开头留下当时最想弄明白的那个问题。
topic: 随笔
print: page
---

## 当时遇到的问题

### 第一次尝试

```prompt
帮我整理这次尝试里的假设、证据和还没解决的问题。
```

```python
print("Hello")
```
````

- 定稿时移入 `_posts/`，改为 `YYYY-MM-DD-slug.md`。短文件名用英文、数字和连字符，文章标题可以用中文。保留旧文章的 `categories` 值可以保持原有链接。
- `topic` 默认是“随笔”，它决定首页、搜索和推荐中的主题。可选的 `tags` 参与搜索。`print` 选择像素图，支持 `page`、`gate`、`orbit`、`field`、`net` 和 `stack`，未填写时使用文件图标。
- 二级标题组成主目录，三级标题按所属章节展开。目录跟随距离屏幕顶部 40% 的位置，点击目录可以得到带锚点的链接。移动端隐藏目录，改用顶部细进度线。
- `prompt` 代码围栏适合可复用的提示词，会自动换行。普通代码保留缩进，过长时可以横向滚动。两者都可以一键复制。
- 想在正文中放一段静音演示，可以把视频和封面放到 `assets/` 下，再写下方的 Liquid 标签。文件名换成自己的路径，宽高使用视频原始尺寸。

```liquid
{% include demo.html src="/assets/demo.webm" poster="/assets/poster.png" caption="操作演示" width=1280 height=720 %}
```

演示进入视野时播放，离开视野或页面被隐藏时暂停，结束后等待 3 秒再循环。手动暂停后不会自行恢复。普通视频不受影响。

## 使用快捷键

| 按键 | 用途 |
| --- | --- |
| `Ctrl/⌘ + K` | 在任意页面搜索标题、作者、主题、标签、摘要或站内页面。桌面可以拖动标题栏，位置保留在本机 |
| `↑` / `↓` | 在搜索窗中选结果，在文章里每次滚动 340 像素，在终端选择文章或命令，空输入时按 ↑ 翻阅命令历史 |
| `Enter` / `Esc` | 打开搜索结果或退出当前操作 |
| `S` | 首页筛选当前列表 |
| `/` / `?` | 打开命令菜单或快捷键帮助 |
| `H` / `R` / `A` / `T` | 首页、归档、关于、文章终端 |

在输入框中输入文字时，单字母导航会停用。终端的 `/help` 显示可用命令，所有查询在本页完成。页脚可以暂停动效，系统的“减少动态效果”设置优先。

## 发布

[个人主页](https://ddzipp.github.io/) 由 GitHub Pages 从 `main` 分支根目录自动构建。发布前运行 `bundle exec jekyll build --safe`，检查正式首页和文章链接。提交源文件并推送到 `main` 后，可以在仓库的 Actions 页面查看部署进度。无需提交 `_site/`、`_site-dev/` 或本地草稿。

## 维护和检查

- `_layouts/` 定义页面骨架，`assets/log.css` 和 `assets/log.js` 负责共用布局和导航。`assets/commands.js` 读取 `_includes/finder.html` 生成的本地索引，供首页、命令面板和终端共用。首页和终端分别加载 `assets/home.js` 和 `assets/terminal.js`。
- `assets/reader.css` 和 `assets/reader.js` 仅在文章页加载。阅读时间按每分钟约 380 个字符估算，阅读进度从页面顶部到正文结束，推荐区不计入进度。文末从最近的其他文章中选取至多 30 篇，每次展示 5 篇。
- `_plugins/markdown_exports.rb` 在普通构建时输出与文章同路径的 `.md`，内容为标题和 Markdown 正文，省略 YAML 头。禁用插件的构建通过 `_includes/article-share.html` 提供页内副本。发布前可用 `bundle exec jekyll build --safe` 检查该模式。
- 导航、Terminal、星空和文章末尾共用 `_includes/octopus.html`。眼神跟随、挥手和行走由 `assets/octopus.js` 控制，替换图形时保留 `.face`、`.tentacle.right` 和 `.step` 分组。
- 验收时可用《网络攻防笔记》检查目录分组和锚点，用《理解 SELinux 的访问控制》检查复制与长代码滚动。检查窄屏导航、深色模式和减少动态效果，并确认正式的首页、搜索、订阅和站点地图都不含草稿。

## 首页与阅读交互

点击放大镜或按 Ctrl / ⌘ + K 打开全站搜索。点击「/ 命令」或输入 `/` 查看可用操作。上下键选择，Tab 补全，回车执行，Esc 逐级返回。兼容原有 `>` 前缀。面板和 Terminal 共用六条常用命令 `/help`、`/open`、`/resume`、`/config`、`/clear`、`/exit`。旧命令仍可完整输入。Terminal 输入关键词实时筛选文章，按 Enter 打开选中项。

- `/theme` 用方向键预览，回车保存，Esc 恢复。可直接指定 light、dark 或 system。`/config` 调整动效、星尘、小章鱼、紧凑布局和字号。
- `/search 关键词` 搜索，`/posts` 查看编号，`/open 1` 打开文章。`/stats` 展示本地访问统计，`/resume` 恢复上次离开时的阅读位置。访问标记和阅读位置保存在当前浏览器的 localStorage，命令历史只在当前页内存中保留。
- 在文章页用 `/zen` 或 Z 进入专注阅读，Esc 或右上角按钮退出。
- 左上角小章鱼单击回首页，拖动超过 6px 或触屏长按 300ms 后可拖出。拖回原位、按 Esc 或用 `/pet` 收起。

主题切换使用 Bayer 抖动遮罩。首页和文章之间的跨文档转场按路径匹配标题和图标，窄屏只过渡标题。浏览器缺少相关支持时使用普通切换。系统减少动态效果或页脚暂停动效会关闭转场、星尘和自动移动。
