# ddzipp.log

[首页](https://ddzipp.github.io/) · [归档](https://ddzipp.github.io/archives.html) · [Terminal](https://ddzipp.github.io/terminal/) · [订阅](https://ddzipp.github.io/feed.xml)

我的个人博客，记录技术笔记、和 AI 一起编程的经验，以及日常随笔。文章用 Markdown 写作，由 Jekyll 生成静态页面，发布在 GitHub Pages。前端使用原生 JavaScript 和 CSS，无需安装 Node.js 或运行前端打包工具。

## 找文章

在首页按 `S`，输入 `SELinux SSH`，就能找到《理解 SELinux 的访问控制》。搜索范围包括标题、摘要、主题、标签和作者。用空格分隔的关键词需要全部匹配。首页会把关键词和分类写入网址，方便分享或返回。

| 操作 | 快捷键 |
| --- | --- |
| 打开全站搜索 | `Ctrl K` / `⌘ K`，或点击放大镜 |
| 首页、归档、关于、终端 | `H`、`R`、`A`、`T` |
| 打开命令菜单、查看帮助 | `/`、`?` |
| 选择、补全、执行、返回 | `↑ ↓`、`Tab`、`Enter`、`Esc` |
| 切换专注阅读 | 在文章页按 `Z` |

[Terminal](https://ddzipp.github.io/terminal/) 可以直接输入关键词筛选文章。输入 `/open 1` 打开编号为 1 的文章，或输入 `/open SELinux` 按标题查找。菜单还提供 `/help`、`/resume`、`/config`、`/clear` 和 `/exit`。命令只调用预先定义的站内操作，不执行系统命令。

偏好设置、文章访问标记和阅读位置保存在当前浏览器。`/resume` 根据上次离开文章时的进度恢复阅读。`/clear` 只清空当前页面的输入和命令历史。可在 `/config` 调整字号、主题和动效，系统的“减少动态效果”设置优先。

## 本地运行

需要 Ruby 和 Bundler。此仓库已用 Ruby 3.2.6 和 Jekyll 3.10.0 验证。Windows 可使用带 Devkit 的 RubyInstaller。在仓库根目录运行：

```sh
bundle install
bundle exec jekyll serve --config _config.yml,_dev/_config.yml --drafts
```

打开 [本地预览](http://127.0.0.1:4100/)。预览包含草稿，输出到 `_site-dev/`。修改 `_config.yml` 后需要重启服务。

只看公开文章时，运行 `bundle exec jekyll serve --safe`，访问 [正式版预览](http://127.0.0.1:4000/)。

## 写一篇文章

在 `_drafts/` 下新建 Markdown 文件，例如 `first-note.md`。这个目录由 Git 忽略，未发布的草稿只保存在本机。

```markdown
---
title: 我的第一篇随笔
subtitle: 为什么又开始写博客？
topic: 随笔
tags: [写作, 博客]
print: page
---

## 起因

从一个具体的问题写起。
```

- `subtitle` 用作摘要，`topic` 用于分类和推荐，`tags` 参与搜索。
- `print` 指定像素图标，可选 `page`、`gate`、`orbit`、`field`、`net`、`stack`。
- 正文中的二级、三级标题自动生成目录。图片建议标注实际宽高，首屏外的图片可加 `loading="lazy"`。
- 发布时将文件移入 `_posts/`，命名为 `YYYY-MM-DD-slug.md`。修改旧文章时保留原文件名和 `categories`，避免已有链接失效。

## 构建与发布

```sh
bundle exec jekyll build --safe
git diff --check
```

正式构建写入 `_site/`，不含草稿。发布前检查首页、文章目录和 Terminal，并确认草稿没有出现在搜索结果和订阅源中。本站由 GitHub Pages 从 `main` 分支根目录构建。只提交源码与文章资源，不提交生成目录。推送后可在 [Actions](https://github.com/ddzipp/ddzipp.github.io/actions) 查看部署结果。

普通构建会通过 [Markdown 导出插件](_plugins/markdown_exports.rb) 生成文章的 Markdown 副本。安全模式禁用自定义插件，[分享组件](_includes/article-share.html) 会在页面中提供 Markdown，便于复制和下载。

## 维护入口

| 要修改的内容 | 位置 |
| --- | --- |
| 个人资料、站点地址和导航 | [`_config.yml`](_config.yml) |
| 页面布局和复用组件 | [`_layouts/`](_layouts/) · [`_includes/`](_includes/) |
| 搜索索引、命令与全局面板 | [`commands.js`](assets/commands.js) · [`finder.js`](assets/finder.js) |
| 首页、终端和文章页交互 | [`home.js`](assets/home.js) · [`terminal.js`](assets/terminal.js) · [`reader.js`](assets/reader.js) |
| 主题切换、背景颗粒与像素章鱼 | [`effects.js`](assets/effects.js) · [`octopus.js`](assets/octopus.js) |

更多排版说明、文章示例与检查步骤见 [DESIGN.md](DESIGN.md)。

本站基于 [Jekyll Theme YAT](https://github.com/jeffreytse/jekyll-theme-yat) 改造。原主题采用 [MIT 许可证](LICENSE.txt)，JetBrains Mono 字体许可见 [字体许可文件](assets/fonts/jetbrains-mono-LICENSE.txt)。
