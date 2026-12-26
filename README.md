# Mazi — Personal Website & Writing

[![GitHub Pages](https://img.shields.io/badge/Deployment-GitHub%20Pages-2557D6?style=flat-square&logo=github)](https://ltao0829.github.io/my-personal-site/)
[![RSS](https://img.shields.io/badge/RSS-2.0-orange?style=flat-square&logo=rss&logoColor=white)](feed.xml)

A lightweight, privacy-friendly static personal homepage built with native **HTML5 / CSS3 / Vanilla JS** — no frameworks, no bundler, zero cookies, no public comment box. Designed in an **Editorial Minimalist + Bento** layout showcasing open-source tools, interactive physics courseware, and selected essays.

- **Live site (GitHub Pages)**: https://ltao0829.github.io/my-personal-site/
- **Mainland China direct-access guide**: [DEPLOY_CN.md](DEPLOY_CN.md)
- **Contact**: [ltao0829@gmail.com](mailto:ltao0829@gmail.com)

---

## Highlights

- **Editorial Minimalist + Bento layout**: Asymmetric hero with a profile identity card, Bento grid for featured GitHub projects (`dsh-task-notify`, `ClawPal-Custom`, `matford`, `dsh-launcher`), filterable writing archive, and a direct email CTA (`ltao0829@gmail.com`, one-click copy).
- **Zero-comment simplicity**: Public guestbook removed to eliminate third-party comment dependencies and tracking; visitors reach out directly via email.
- **Mainland China friendly frontend**:
  - Self-hosted WOFF2 fonts (`fonts/inter-latin.woff2`, `fonts/plus-jakarta-sans-latin.woff2`, `fonts/jetbrains-mono-latin.woff2`) — no Google Fonts dependency.
  - China-first multi-CDN MathJax loader (`js/mathjax-loader.js`: BootCDN → Staticfile → npmmirror → jsDelivr fallback).
- **Dedicated Obsidian publishing pipeline**:
  - Write Markdown + LaTeX notes inside `obsidian-posts/文章/` (completely isolated from personal/research vaults; `obsidian-posts/草稿/` is git-ignored).
  - Run `publish.bat` (or `node scripts/publish_obsidian.mjs`) to convert notes with `publish: true` into static HTML pages, copy referenced images into `images/posts/<slug>/`, update `data/blogs.json` & `feed.xml`, and auto-commit/push on `main`.
- **Interactive physics decks preserved**: Standalone MathJax slide decks for Special Relativity (`posts/008.html`) and Gravitational Redshift (`posts/009.html`), plus Space Plasma Physics analysis notes (`posts/010.html`).
- **Light & dark themes**: Respects `prefers-color-scheme` and user preference with a FOUC-free inline `<head>` initializer.

---

## Project Structure

```text
├── css/
│   └── styles.css           # Design tokens, local @font-face, Editorial + Bento & callout styles
├── fonts/                   # Self-hosted Latin WOFF2 fonts (Inter, Plus Jakarta Sans, JetBrains Mono)
├── js/
│   ├── main.js              # Theme toggle, archive filtering/search, copy buttons, reading progress, Umami
│   └── mathjax-loader.js    # China-first multi-CDN MathJax loader
├── data/
│   └── blogs.json           # Curated metadata for articles & interactive courseware
├── obsidian-posts/          # Dedicated Obsidian vault (isolated from personal vaults)
│   ├── 文章/                # Published notes (frontmatter `publish: true`)
│   ├── 草稿/                # Private drafts (excluded via .gitignore)
│   ├── 附件/                # Local images referenced by notes
│   ├── 模板/文章模板.md     # Starter note template
│   └── 使用说明.md          # Quickstart guide inside Obsidian
├── scripts/
│   └── publish_obsidian.mjs # Zero-dependency Markdown/LaTeX -> HTML + RSS + Git publisher
├── posts/                   # Generated & manual article pages (001–003, 008–010, template)
├── images/                  # Site avatar and copied post images
├── index.html               # Homepage (Hero, Projects Bento, Writing, Email CTA)
├── blog.html                # Filterable writing & courseware archive
├── about.html               # About, toolkit & colophon
├── contact.html             # Email, GitHub, npm & RSS links (with one-click copy)
├── feed.xml                 # RSS 2.0 feed
├── publish.bat              # One-click Obsidian sync & publish (Windows)
├── DEPLOY_CN.md             # Mainland China direct-access (EdgeOne Pages) guide
└── start.bat                # One-click local HTTP server for Windows
```

---

## Local Development & Publishing

- **Preview locally**: double-click `start.bat` (or run `python -m http.server 8000`).
- **Build from Obsidian without pushing**: `node scripts/publish_obsidian.mjs --no-push`
- **Sync, build & publish to `main`**: double-click `publish.bat` (safety guard skips auto-push when not on `main`).
