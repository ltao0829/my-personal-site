# Mazi — Personal Website & Writing

[![GitHub Pages](https://img.shields.io/badge/Deployment-GitHub%20Pages-2557D6?style=flat-square&logo=github)](https://ltao0829.github.io/my-personal-site/)
[![RSS](https://img.shields.io/badge/RSS-2.0-orange?style=flat-square&logo=rss&logoColor=white)](feed.xml)

A lightweight, privacy-friendly static personal homepage built with native **HTML5 / CSS3 / Vanilla JS** — no frameworks, no bundler, zero cookies. Designed in an **Editorial Minimalist + Bento** layout showcasing open-source tools, interactive physics courseware, and selected essays.

- **Live site (GitHub Pages)**: https://ltao0829.github.io/my-personal-site/
- **Alternate mirror (Vercel)**: https://my-personal-site-one-kappa.vercel.app

---

## Highlights

- **Editorial Minimalist + Bento layout**: Asymmetric hero with a profile identity card, Bento grid for featured GitHub projects (`dsh-task-notify`, `ClawPal-Custom`, `matford`, `dsh-launcher`), and a clean writing & courseware archive.
- **Light & dark themes**: Respects `prefers-color-scheme` and user preference with a FOUC-free inline `<head>` initializer.
- **Writing archive & filtering**: Category filter pills (`全部`, `交互课件`, `物理笔记`, `随笔`) and live search backed by `data/blogs.json`.
- **Interactive physics decks preserved**: Standalone MathJax slide decks for Special Relativity (`posts/008.html`) and Gravitational Redshift (`posts/009.html`), plus Space Plasma Physics analysis notes (`posts/010.html`).
- **Privacy-friendly integrations**:
  - **Cusdis** homepage guestbook with automatic light/dark theme sync (`js/comments.js`).
  - **Umami Cloud** cookie-free analytics (`js/main.js`, disabled on localhost).
  - **RSS 2.0** feed (`feed.xml`).
- **Manual publishing only**: The previous daily AI auto-blogging GitHub Actions workflow and generator script have been permanently removed.

---

## Project Structure

```text
├── css/
│   └── styles.css       # Design tokens, Editorial + Bento layout, light/dark themes
├── js/
│   ├── main.js          # Theme toggle, archive filtering/search, copy buttons, reading progress, Umami
│   └── comments.js      # Cusdis guestbook mounting & theme sync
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
4. Commit and push to `main` — GitHub Pages (and linked Vercel) updates automatically.
