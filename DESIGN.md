# ddzipp.log

这是本站的默认 Jekyll 主题。首页按日期倒序展示文章，最上面的一篇随搜索结果或主题筛选变化。个人资料和导航在 `_config.yml`。主要参考 [claude.dev 的文章页](https://claude.dev/blog/rethinking-claude-code-best-practices/)。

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
| `↑` / `↓` | 在搜索窗中选结果，在文章里每次滚动 340 像素，在终端输入框中翻阅历史 |
| `Enter` / `Esc` | 打开搜索结果或退出当前操作 |
| `S` / `/` | 在首页筛选当前列表。其他页面按 `/` 打开全站搜索 |
| `H` / `R` / `A` / `T` | 首页、归档、关于、文章终端 |

在输入框中输入文字时，单字母导航会停用。终端的 `/help` 显示可用命令，所有查询在本页完成。页脚可以暂停动效，系统的“减少动态效果”设置优先。

## 发布

[个人主页](https://ddzipp.github.io/) 由 GitHub Pages 从 `main` 分支根目录自动构建。发布前运行 `bundle exec jekyll build --safe`，检查正式首页和文章链接。提交源文件并推送到 `main` 后，可以在仓库的 Actions 页面查看部署进度。无需提交 `_site/`、`_site-dev/` 或本地草稿。

## 维护和检查

- `_layouts/` 定义页面骨架，`assets/log.css` 和 `assets/log.js` 负责共用布局、导航、首页和终端。`assets/finder.js` 读取 `_includes/finder.html` 生成的本地索引。
- `assets/reader.css` 和 `assets/reader.js` 仅在文章页加载。阅读时间按每分钟约 380 个字符估算，阅读进度从页面顶部到正文结束，推荐区不计入进度。文末从最近的其他文章中选取至多 30 篇，每次展示 5 篇。
- `_plugins/markdown_exports.rb` 在普通构建时输出与文章同路径的 `.md`，内容为标题和 Markdown 正文，省略 YAML 头。禁用插件的构建通过 `_includes/article-share.html` 提供页内副本。发布前可用 `bundle exec jekyll build --safe` 检查该模式。
- 浏览器图标、终端左上角以及暂停动效时的导航使用静态占位图 `assets/placeholder.svg`。导航、星空和推荐区的互动章鱼共用 `_includes/octopus.html`，行为在 `assets/octopus.js`，替换时保留 `.face`、`.tentacle` 和 `.step` 分组。
- 验收时可用《网络攻防笔记》检查目录分组和锚点，用《理解 SELinux 的访问控制》检查复制与长代码滚动。检查窄屏导航、深色模式和减少动态效果，并确认正式的首页、搜索、订阅和站点地图都不含草稿。
