# 我想要静静 · jjyxw.top

内容在 VS Code 编辑。GitHub 的 main 分支推送后会触发 Cloudflare Pages 运行 `npm run build`，只发布 dist。浏览器没有管理入口。主题和特效偏好仅保存到访问者自己的浏览器。

## 日常使用

Windows 上使用 Node.js 22.18 以上、Git 和 Cloudflare 的 cf CLI。新电脑首次拉取后运行 `npm ci`。上传图片前用 `cf auth whoami` 检查账号，失效时使用 `cf auth login`。请在本机配置好 Git 署名和 GitHub 推送权限。

1. 在相应目录新建 UTF-8 的 .md 文件。文件名可以是中文，建议不用空格，或指定 slug。
2. 有新图片时，放入 images 文件夹，执行 `npm run media`。只修改已有完整链接时无需上传。
3. 运行 `npm run preview`，打开 http://127.0.0.1:4173 查看包括草稿在内的本地内容。修改后用 Ctrl+C 停止再启动。
4. 检查 `git status`，确认 src、scripts、public 下只有准备提交的改动，运行 `npm run sync`。它会上传新图片、检查构建、提交项目目录下的修改、记录内容时间并推送 main。若 Git 已有暂存项，请先自行检查并提交。只改文字也可正常使用 Git 提交推送。
5. 删除内容时删除对应文件再同步。改文件名时如需保持原网址，请显式填写原来的 slug。

**草稿设置只隐藏网站内容，Git 仓库仍会保存草稿。** 不要在项目中存放密码、个人证件或私密图片。MDX 可以在构建时执行代码，只使用自己信任的文件。

## 六个目录

每个栏目支持 Markdown 和 MDX。以下示例放在说明中，不会成为网站内容。

| 目录 | 示例文件 | 正文示例 |
|---|---|---|
| src/content/records | 日记.md | 今天去了公园。 |
| src/content/study | 数学.md | ## 复习要点 |
| src/content/projects | blog.md | 项目说明和进展 |
| src/content/dynamic | 随拍.md | ![随拍](/images/photo.webp) |
| src/content/tools | 计算器.md | 使用说明，可配置 link |
| src/content/navigation | GitHub.md | 网站简介，可配置 link |

首页按发布日期汇总前四栏。站点统计、搜索、分类、标签和热力图覆盖六栏。每页四条。点击分类和标签跨栏目筛选。

### 最简模板

```md
---
published: 2026-12-15
---

今天的随笔。纯图片时，把这行替换为 ![图注](/images/photo.webp) 即可。
```

### 完整模板

```md
---
title: 个人博客
slug: blog
published: 2026-12-15 12:00
updated: 2026-12-16 09:30
draft: false
order: 1
description: 这里是卡片简介
image: /images/wallpaper.avif
category: 网站
tags: [GitHub, Cloudflare]
status: developing
lang: zh_CN
link:
  - label: GitHub
    icon: fa7-brands:github
    value: https://github.com/FFJ8/blog
---

## 项目介绍

正文可以包含 **加粗**、列表、代码和 [链接](https://jjyxw.top)。
```

仅 published 必填。日期默认北京时间，updated 省略时取文件最后一次 Git 提交时间，未提交时取发布日期。title 可省略，slug 默认使用无扩展名的文件名。同栏目内禁止重名。draft 为 true 时正式构建跳过。order 越大越靠前，同权重按发布时间倒序。description 和 image 缺省时提取正文摘要、首图。category 为单个分类，tags 为标签数组。lang 标记详情正文语言。link 可添加多个按钮，图标支持 GitHub、书籍及通用链接。status 只用于项目，支持 planning、developing、published、archived 和自定义文字。自定义状态不单独生成筛选项。

## 修改站点

编辑 src/config/siteConfig.ts。name、bio、github、email、avatar 分别对应昵称、签名、GitHub、邮箱、头像。background 是全端共用背景。banner 数组是两行横幅，announcement 是公告，started 是带时区的计时起点。hue 为色相 0 到 360，petals 和 clicks 为特效开关。已保存偏好的浏览器可以在调色板恢复默认设置。

## 图片和访问控制

- 推荐将 WebP、AVIF、JPEG、PNG 或 GIF 放在根目录 images 下。所有受支持的文件都会上传，包含子目录。用 /images/文件名 引用，文件名大小写须一致。原图保留在本机与私有 R2，GitHub 仅保存 src/media.json 的映射。按文件内容去重，替换同名文件后再次同步即可。旧对象不会自动删除。
- 也可用 HTTPS 链接。Markdown 同目录相对路径图片随 Git 提交，由 Pages 直接托管，不经过 R2 保护。public 目录也直接公开。新电脑没有原图时，预览会请求已发布的媒体地址。
- 新站专用桶 jjyxw-media，生产环境绑定 MEDIA。USAGE 绑定 D1 的 jjyxw-usage，表结构见 scripts/usage.sql。只统计请求与用量，不保存文章、图片或原始 IP 地址。
- /media/ 只允许 GET、HEAD。每个 IP 每自然分钟最多 60 次，有效路径超限返回 429。UTC 月累计 800 万次回源读取、80 万次脚本写入或累计上传达到 80 亿字节时，停止新站公网图片请求并返回 503。本机原图和授权 cf 操作仍可用。浏览器已缓存的数据不会被远程撤销。
- 这些是新站估算值，失败上传和旧版本可能多计，其他桶、手工修改及账号其他用量不计入。计数服务异常时图片请求也会关闭。不要把这些限制当作账号账单上限。

