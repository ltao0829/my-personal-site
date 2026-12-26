# Mazi — Personal Website & Writing

[![GitHub Pages](https://img.shields.io/badge/Deployment-GitHub%20Pages-2557D6?style=flat-square&logo=github)](https://ltao0829.github.io/my-personal-site/)
[![RSS](https://img.shields.io/badge/RSS-2.0-orange?style=flat-square&logo=rss&logoColor=white)](feed.xml)

A lightweight, privacy-friendly static personal homepage built with native **HTML5 / CSS3 / Vanilla JS** — no frameworks, no bundler, zero cookies. Designed in an **Editorial Minimalist + Bento** layout showcasing open-source tools, interactive physics courseware, and selected essays.

- **Live site (GitHub Pages)**: https://ltao0829.github.io/my-personal-site/
- **Mainland China direct-access & Twikoo guide**: [DEPLOY_CN.md](DEPLOY_CN.md)

---

## Highlights

- **Editorial Minimalist + Bento layout**: Asymmetric hero with a profile identity card, Bento grid for featured GitHub projects (`dsh-task-notify`, `ClawPal-Custom`, `matford`, `dsh-launcher`), and a clean writing & courseware archive.
- **Light & dark themes**: Respects `prefers-color-scheme` and user preference with a FOUC-free inline `<head>` initializer.
- **Mainland China friendly frontend**:
  - Self-hosted WOFF2 fonts (`fonts/inter-latin.woff2`, `fonts/plus-jakarta-sans-latin.woff2`, `fonts/jetbrains-mono-latin.woff2`) — no Google Fonts dependency.
  - China-first multi-CDN MathJax loader (`js/mathjax-loader.js`: BootCDN → Staticfile → npmmirror → jsDelivr fallback).
- **Writing archive & filtering**: Category filter pills (`全部`, `交互课件`, `物理笔记`, `随笔`) and live search backed by `data/blogs.json`.
- **Interactive physics decks preserved**: Standalone MathJax slide decks for Special Relativity (`posts/008.html`) and Gravitational Redshift (`posts/009.html`), plus Space Plasma Physics analysis notes (`posts/010.html`).
- **Twikoo guestbook** (`js/comments.js`): Self-hosted `twikoo@2.0.22` bundle (`js/vendor/twikoo.all.min.js`), replacing the defunct Cusdis service (`HTTP 521`). Supports anonymous comments & Mainland China direct access once `TWIKOO_CONFIG.envId` is configured.
- **RSS 2.0 & Cookie-free analytics**: Valid `feed.xml` and Umami Cloud analytics (disabled on localhost).
- **Manual publishing only**: The previous daily AI auto-blogging GitHub Actions workflow and generator script have been permanently removed.

---

## Project Structure

```text
├── css/
│   └── styles.css       # Design tokens, local @font-face, Editorial + Bento & Twikoo styles
├── fonts/               # Self-hosted Latin WOFF2 fonts (Inter, Plus Jakarta Sans, JetBrains Mono)
├── js/
│   ├── main.js          # Theme toggle, archive filtering/search, copy buttons, reading progress, Umami
│   ├── comments.js      # Twikoo guestbook mounting & setup guide fallback
│   ├── mathjax-loader.js# China-first multi-CDN MathJax loader
│   └── vendor/
│       └── twikoo.all.min.js  # Self-hosted Twikoo 2.0.22 frontend (includes zh-CN)
├── data/
│   └── blogs.json       # Curated metadata for articles & interactive courseware
├── posts/
│   ├── template.html    # Reusable article page template
│   ├── 001.html–003.html# Essays
│   ├── 008.html–009.html# Standalone interactive MathJax slide decks
│   └── 010.html         # Space plasma physics analysis notes
├── images/
│   └── avatar.png       # Avatar image
├── index.html           # Homepage (Hero, Projects Bento, Writing, Guestbook)
├── blog.html            # Filterable writing & courseware archive
├── about.html           # About, toolkit & colophon
├── contact.html         # Email, GitHub, npm & RSS links (with one-click copy)
├── feed.xml             # RSS 2.0 feed
├── DEPLOY_CN.md         # Mainland China direct-access (EdgeOne Pages) & Twikoo backend guide
└── start.bat            # One-click local HTTP server for Windows
```

---

## Local Development

No build step required. Start a local static server from the repository root:

- **Windows**: double-click `start.bat` (opens `http://localhost:8000`).
- **CLI**: `python -m http.server 8000` and open `http://localhost:8000`.

---

## Publishing a New Post (Manual)

1. Copy `posts/template.html` to `posts/XXX.html` and fill in the title, metadata, and article body.
2. Add a corresponding entry at the top of `data/blogs.json`.
3. Add a matching `<item>` to `feed.xml` and update `<lastBuildDate>`.
4. Commit and push to `main` — GitHub Pages (and linked EdgeOne Pages) updates automatically.
