import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { execSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const VAULT_DIR = path.join(ROOT, "obsidian-posts");
const ARTICLES_DIR = path.join(VAULT_DIR, "文章");
const ATTACHMENTS_DIR = path.join(VAULT_DIR, "附件");
const POSTS_OUT_DIR = path.join(ROOT, "posts");
const IMAGES_OUT_DIR = path.join(ROOT, "images", "posts");
const BLOGS_JSON_PATH = path.join(ROOT, "data", "blogs.json");
const FEED_XML_PATH = path.join(ROOT, "feed.xml");
const SITE_URL = "https://ltao0829.github.io/my-personal-site";

const args = new Set(process.argv.slice(2));
const DRY_RUN = args.has("--dry-run");
const NO_PUSH = args.has("--no-push") || args.has("--build-only") || DRY_RUN;

// Ensure draft directory exists locally (git-ignored)
const DRAFTS_DIR = path.join(VAULT_DIR, "草稿");
if (!fs.existsSync(DRAFTS_DIR) && !DRY_RUN) {
  fs.mkdirSync(DRAFTS_DIR, { recursive: true });
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function escapeXml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function walkMarkdownFiles(dir) {
  if (!fs.existsSync(dir)) return [];
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith(".")) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkMarkdownFiles(full));
    } else if (entry.isFile() && /\.md$/i.test(entry.name)) {
      results.push(full);
    }
  }
  return results;
}

function stripOuterQuotes(value) {
  const v = value.trim();
  if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
    return v.slice(1, -1);
  }
  return v;
}

function parseFrontmatter(raw) {
  const normalized = raw.replace(/\r\n/g, "\n");
  if (!normalized.startsWith("---\n")) {
    return { data: {}, body: normalized };
  }
  const endIdx = normalized.indexOf("\n---\n", 4);
  const endIdxEof = normalized.endsWith("\n---") ? normalized.length - 4 : -1;
  let fmText = "";
  let body = "";
  if (endIdx !== -1) {
    fmText = normalized.slice(4, endIdx);
    body = normalized.slice(endIdx + 5);
  } else if (endIdxEof !== -1) {
    fmText = normalized.slice(4, endIdxEof);
    body = "";
  } else {
    return { data: {}, body: normalized };
  }

  const data = {};
  const lines = fmText.split("\n");
  let currentKey = null;

  for (const line of lines) {
    if (!line.trim() || line.trim().startsWith("#")) continue;

    // Multiline list item
    const listMatch = line.match(/^\s+-\s+(.*)$/);
    if (listMatch && currentKey) {
      if (!Array.isArray(data[currentKey])) data[currentKey] = [];
      data[currentKey].push(stripOuterQuotes(listMatch[1]));
      continue;
    }

    const kvMatch = line.match(/^([A-Za-z0-9_-]+)\s*:\s*(.*)$/);
    if (!kvMatch) continue;
    const key = kvMatch[1];
    const rawVal = kvMatch[2].trim();
    currentKey = key;

    if (rawVal === "") {
      data[key] = [];
    } else if (rawVal.startsWith("[") && rawVal.endsWith("]")) {
      const inner = rawVal.slice(1, -1).trim();
      data[key] = inner
        ? inner.split(",").map((s) => stripOuterQuotes(s)).filter(Boolean)
        : [];
    } else if (/^(true|false)$/i.test(rawVal)) {
      data[key] = /^true$/i.test(rawVal);
    } else {
      data[key] = stripOuterQuotes(rawVal);
    }
  }

  return { data, body };
}

function makeSlug(rawSlug, filePath, dateStr) {
  const base = rawSlug && String(rawSlug).trim()
    ? String(rawSlug).trim()
    : path.basename(filePath, path.extname(filePath));

  const ascii = base
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");

  if (ascii && ascii.length >= 2) {
    return ascii;
  }

  const compactDate = String(dateStr || "00000000").replace(/[^0-9]/g, "").slice(0, 8) || "note";
  const hash = crypto.createHash("sha1").update(base).digest("hex").slice(0, 6);
  return `post-${compactDate}-${hash}`;
}

function formatDateIso(val, filePath) {
  if (val && /^\d{4}-\d{2}-\d{2}/.test(String(val))) {
    return String(val).slice(0, 10);
  }
  const stat = fs.statSync(filePath);
  const d = stat.mtime;
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

function calcReadingTime(text) {
  const cleaned = text
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/\$\$[\s\S]*?\$\$/g, " ")
    .replace(/\$[^$\n]+\$/g, " ")
    .replace(/!\[\[[^\]]+\]\]/g, " ")
    .replace(/!\[[^\]]*\]\([^)]+\)/g, " ");
  const cjkCount = (cleaned.match(/[\u4e00-\u9fff]/g) || []).length;
  const enWords = (cleaned.replace(/[\u4e00-\u9fff]/g, " ").match(/[A-Za-z0-9_]+/g) || []).length;
  const mins = Math.max(1, Math.round(cjkCount / 320 + enWords / 200));
  return `${mins} 分钟`;
}

function getBadgeClass(category) {
  if (category === "交互课件") return "badge badge-interactive";
  if (category === "物理笔记") return "badge badge-physics";
  return "badge badge-essay";
}

function resolveLocalImage(ref, noteDir) {
  const cleanRef = ref.split("#")[0].trim();
  const candidates = [
    path.join(ATTACHMENTS_DIR, cleanRef),
    path.join(noteDir, cleanRef),
    path.join(VAULT_DIR, cleanRef)
  ];
  for (const c of candidates) {
    if (fs.existsSync(c) && fs.statSync(c).isFile()) {
      return c;
    }
  }
  // Fallback: match by basename inside attachments dir
  const targetBase = path.basename(cleanRef);
  if (fs.existsSync(ATTACHMENTS_DIR)) {
    const match = fs.readdirSync(ATTACHMENTS_DIR).find((f) => f === targetBase);
    if (match) return path.join(ATTACHMENTS_DIR, match);
  }
  return null;
}

function safeCopyImage(srcPath, slug, copiedMap) {
  const ext = path.extname(srcPath).toLowerCase();
  const baseName = path.basename(srcPath, ext)
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
  const finalBase = baseName || crypto.createHash("sha1").update(srcPath).digest("hex").slice(0, 8);
  const outName = `${finalBase}${ext}`;
  const outDir = path.join(IMAGES_OUT_DIR, slug);
  const outPath = path.join(outDir, outName);

  if (!DRY_RUN) {
    fs.mkdirSync(outDir, { recursive: true });
    fs.copyFileSync(srcPath, outPath);
  }
  copiedMap.add(outPath);
  return `../images/posts/${slug}/${outName}`;
}

function convertMarkdown(body, ctx) {
  const { slug, noteDir, titleMap, copiedImages } = ctx;
  const codeBlocks = [];
  const mathBlocks = [];
  let hasMath = false;

  let text = body.replace(/\r\n/g, "\n");

  // 1. Protect fenced code blocks
  text = text.replace(/```([A-Za-z0-9_-]*)\n([\s\S]*?)```/g, (_, lang, code) => {
    const token = `@@CODE_BLOCK_${codeBlocks.length}@@`;
    const cls = lang ? ` class="language-${escapeHtml(lang)}"` : "";
    codeBlocks.push(`<pre><code${cls}>${escapeHtml(code.replace(/\n$/, ""))}</code></pre>`);
    return `\n\n${token}\n\n`;
  });

  // 2. Protect display math $$...$$ and \[...\]
  text = text.replace(/\$\$([\s\S]+?)\$\$/g, (match) => {
    hasMath = true;
    const token = `@@MATH_BLOCK_${mathBlocks.length}@@`;
    mathBlocks.push(`<div class="math-block">\n${match}\n</div>`);
    return `\n\n${token}\n\n`;
  });
  text = text.replace(/\\\[([\s\S]+?)\\\]/g, (match) => {
    hasMath = true;
    const token = `@@MATH_BLOCK_${mathBlocks.length}@@`;
    mathBlocks.push(`<div class="math-block">\n${match}\n</div>`);
    return `\n\n${token}\n\n`;
  });

  // 3. Safe inline rendering: stash tokens first, escape remaining plain text, then restore
  function renderSafeInline(line) {
    const stash = [];
    const put = (html) => {
      const tok = `@@STASH_${stash.length}@@`;
      stash.push(html);
      return tok;
    };

    let s = line;
    // Inline code
    s = s.replace(/`([^`]+)`/g, (_, code) => put(`<code>${escapeHtml(code)}</code>`));
    // Inline math
    s = s.replace(/\\\((.+?)\\\)/g, (match) => {
      hasMath = true;
      return put(match);
    });
    s = s.replace(/(^|[^\\])\$(?!\s)([^$\n]+?)(?<!\s)\$/g, (_, prefix, expr) => {
      hasMath = true;
      return `${prefix}${put(`$${expr}$`)}`;
    });
    // Obsidian images
    s = s.replace(/!\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (_, fileRef, altText) => {
      const resolved = resolveLocalImage(fileRef, noteDir);
      const alt = escapeHtml((altText || path.basename(fileRef, path.extname(fileRef))).trim());
      if (!resolved) {
        console.warn(`[warn] Image not found in note "${slug}": ${fileRef}`);
        return put(`<span class="muted">[图片未找到: ${escapeHtml(fileRef)}]</span>`);
      }
      const webSrc = safeCopyImage(resolved, slug, copiedImages);
      return put(`<img src="${webSrc}" alt="${alt}" loading="lazy" />`);
    });
    // Markdown images
    s = s.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, (_, altText, rawSrc) => {
      const src = rawSrc.trim();
      const alt = escapeHtml(altText.trim());
      if (/^https?:\/\//i.test(src) || src.startsWith("../")) {
        return put(`<img src="${escapeHtml(src)}" alt="${alt}" loading="lazy" />`);
      }
      const resolved = resolveLocalImage(decodeURIComponent(src), noteDir);
      if (!resolved) {
        console.warn(`[warn] Relative image not found in note "${slug}": ${src}`);
        return put(`<span class="muted">[图片未找到: ${escapeHtml(src)}]</span>`);
      }
      const webSrc = safeCopyImage(resolved, slug, copiedImages);
      return put(`<img src="${webSrc}" alt="${alt}" loading="lazy" />`);
    });
    // Wikilinks
    s = s.replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (_, target, label) => {
      const key = target.split("#")[0].trim();
      const display = escapeHtml((label || key).trim());
      const targetSlug = titleMap.get(key) || titleMap.get(key.toLowerCase());
      if (targetSlug) {
        return put(`<a href="${targetSlug}.html">${display}</a>`);
      }
      return put(display);
    });
    // Standard links
    s = s.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, label, url) => {
      const safeUrl = escapeHtml(url.trim());
      const isExternal = /^https?:\/\//i.test(url.trim());
      const extra = isExternal ? ' target="_blank" rel="noopener noreferrer"' : "";
      const formattedLabel = escapeHtml(label)
        .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
        .replace(/~~([^~]+)~~/g, "<del>$1</del>");
      return put(`<a href="${safeUrl}"${extra}>${formattedLabel}</a>`);
    });

    // Escape remaining plain text then apply bold/italic/strike
    s = escapeHtml(s)
      .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
      .replace(/~~([^~]+)~~/g, "<del>$1</del>")
      .replace(/(^|[^*])\*([^*\n]+)\*(?!\*)/g, "$1<em>$2</em>");

    // Restore stashed HTML tokens (iteratively in case nested)
    let prev;
    do {
      prev = s;
      s = s.replace(/@@STASH_(\d+)@@/g, (_, i) => stash[Number(i)]);
    } while (s !== prev);
    return s;
  }

  // 4. Block-level parsing
  const lines = text.split("\n");
  const out = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    // Code block placeholder
    const codeMatch = trimmed.match(/^@@CODE_BLOCK_(\d+)@@$/);
    if (codeMatch) {
      out.push(codeBlocks[Number(codeMatch[1])]);
      i++;
      continue;
    }

    // Display math placeholder
    const mathMatch = trimmed.match(/^@@MATH_BLOCK_(\d+)@@$/);
    if (mathMatch) {
      out.push(mathBlocks[Number(mathMatch[1])]);
      i++;
      continue;
    }

    // Horizontal rule
    if (/^(---|\*\*\*|___)$/.test(trimmed)) {
      out.push("<hr />");
      i++;
      continue;
    }

    // Headings
    const headingMatch = line.match(/^(#{1,4})\s+(.*)$/);
    if (headingMatch) {
      const level = Math.min(4, Math.max(2, headingMatch[1].length));
      out.push(`<h${level}>${renderSafeInline(headingMatch[2].trim())}</h${level}>`);
      i++;
      continue;
    }

    // Blockquote or Obsidian Callout
    if (line.startsWith(">")) {
      const quoteLines = [];
      while (i < lines.length && lines[i].startsWith(">")) {
        quoteLines.push(lines[i].replace(/^>\s?/, ""));
        i++;
      }
      const calloutHead = quoteLines[0].match(/^\[!([A-Za-z-]+)\]\s*(.*)$/);
      if (calloutHead) {
        const type = calloutHead[1].toLowerCase();
        const titleMapLabels = {
          note: "说明",
          tip: "提示",
          warning: "注意",
          caution: "警告",
          important: "重要"
        };
        const title = calloutHead[2].trim() || titleMapLabels[type] || calloutHead[1];
        const bodyLines = quoteLines.slice(1).filter((l) => l.trim() !== "");
        const bodyHtml = bodyLines.map((l) => `<p>${renderSafeInline(l)}</p>`).join("\n");
        out.push(
          `<div class="callout callout-${escapeHtml(type)}">\n  <p class="callout-title">${escapeHtml(title)}</p>\n  ${bodyHtml}\n</div>`
        );
      } else {
        const paras = [];
        let buf = [];
        for (const ql of quoteLines) {
          if (!ql.trim()) {
            if (buf.length) { paras.push(buf.join(" ")); buf = []; }
          } else {
            buf.push(ql.trim());
          }
        }
        if (buf.length) paras.push(buf.join(" "));
        out.push(`<blockquote>\n${paras.map((p) => `  <p>${renderSafeInline(p)}</p>`).join("\n")}\n</blockquote>`);
      }
      continue;
    }

    // GFM Table
    if (
      line.includes("|") &&
      i + 1 < lines.length &&
      /^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)+\|?\s*$/.test(lines[i + 1])
    ) {
      const parseCells = (rowLine) =>
        rowLine
          .trim()
          .replace(/^\|/, "")
          .replace(/\|$/, "")
          .split("|")
          .map((c) => c.trim());

      const headers = parseCells(line);
      i += 2; // skip header and separator
      const rows = [];
      while (i < lines.length && lines[i].trim() && lines[i].includes("|")) {
        rows.push(parseCells(lines[i]));
        i++;
      }
      const thead = `<thead>\n<tr>${headers.map((h) => `<th>${renderSafeInline(h)}</th>`).join("")}</tr>\n</thead>`;
      const tbody = `<tbody>\n${rows
        .map((r) => `<tr>${r.map((c) => `<td>${renderSafeInline(c)}</td>`).join("")}</tr>`)
        .join("\n")}\n</tbody>`;
      out.push(`<table>\n${thead}\n${tbody}\n</table>`);
      continue;
    }

    // Unordered list
    if (/^\s*[-*+]\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^\s*[-*+]\s+/.test(lines[i])) {
        items.push(`  <li>${renderSafeInline(lines[i].replace(/^\s*[-*+]\s+/, ""))}</li>`);
        i++;
      }
      out.push(`<ul>\n${items.join("\n")}\n</ul>`);
      continue;
    }

    // Ordered list
    if (/^\s*\d+\.\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
        items.push(`  <li>${renderSafeInline(lines[i].replace(/^\s*\d+\.\s+/, ""))}</li>`);
        i++;
      }
      out.push(`<ol>\n${items.join("\n")}\n</ol>`);
      continue;
    }

    // Standalone image embed line -> wrap cleanly in <figure>
    if (/^!\[\[[^\]]+\]\]$/.test(trimmed) || /^!\[[^\]]*\]\([^)]+\)$/.test(trimmed)) {
      const rendered = renderSafeInline(trimmed);
      const altMatch = rendered.match(/alt="([^"]*)"/);
      const caption = altMatch && altMatch[1] ? `<figcaption>${altMatch[1]}</figcaption>` : "";
      out.push(`<figure class="article-figure">${rendered}${caption}</figure>`);
      i++;
      continue;
    }

    // Paragraph
    const pLines = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !/^@@(CODE|MATH)_BLOCK_\d+@@$/.test(lines[i].trim()) &&
      !/^(#{1,4})\s+/.test(lines[i]) &&
      !lines[i].startsWith(">") &&
      !/^\s*[-*+]\s+/.test(lines[i]) &&
      !/^\s*\d+\.\s+/.test(lines[i]) &&
      !/^(---|\*\*\*|___)$/.test(lines[i].trim())
    ) {
      pLines.push(lines[i].trim());
      i++;
    }
    if (pLines.length) {
      out.push(`<p>${renderSafeInline(pLines.join(" "))}</p>`);
    }
  }

  return { html: out.join("\n\n"), hasMath };
}

function buildArticleHtml(post, bodyHtml, hasMath) {
  const mathTag = hasMath
    ? '\n  <script id="MathJax-script" defer src="../js/mathjax-loader.js"></script>'
    : "";
  const badgeClass = getBadgeClass(post.category);
  const tagHtml =
    Array.isArray(post.tags) && post.tags.length > 0
      ? `\n        <div class="post-row-tags" style="margin-top: 14px;">${post.tags
          .map((t) => `<span class="tag">${escapeHtml(t)}</span>`)
          .join("")}</div>`
      : "";

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <script>
    (function () {
      var saved = localStorage.getItem("theme");
      var t = saved || (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
      document.documentElement.setAttribute("data-theme", t);
    })();
  </script>
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />

  <title>${escapeHtml(post.title)} · Mazi</title>
  <meta name="description" content="${escapeHtml(post.description)}" />
  <link rel="icon" type="image/png" href="../images/avatar.png" />

  <link rel="stylesheet" href="../css/styles.css" />${mathTag}
</head>
<body>
  <header class="site-header">
    <div class="container header-inner">
      <a class="site-brand" href="../index.html">
        <span class="brand-mark" aria-hidden="true">M</span>
        <span>Mazi</span>
      </a>

      <div class="header-right">
        <nav class="site-nav" aria-label="主导航">
          <a href="../index.html">首页</a>
          <a href="../index.html#projects">项目</a>
          <a href="../blog.html" aria-current="page">写作</a>
          <a href="../about.html">关于</a>
          <a href="../contact.html">联系</a>
        </nav>
      </div>
    </div>
  </header>

  <main>
    <div class="container-prose">
      <div class="article-back">
        <a href="../blog.html">← 返回写作列表</a>
      </div>

      <section class="article-heading">
        <div class="article-meta-bar">
          <span class="${badgeClass}">${escapeHtml(post.category)}</span>
          <span>${escapeHtml(post.date)}</span>
          <span>·</span>
          <span>约 ${escapeHtml(post.readingTime)}</span>
        </div>
        <h1>${escapeHtml(post.title)}</h1>
        <p class="article-summary">${escapeHtml(post.description)}</p>${tagHtml}
      </section>

      <article class="content">
${bodyHtml}
      </article>

      <div class="article-footer-nav">
        <a class="text-link" href="../blog.html">← 返回写作列表</a>
        <a class="text-link" href="mailto:ltao0829@gmail.com">有问题？发邮件交流 →</a>
      </div>
    </div>
  </main>

  <footer class="site-footer">
    <div class="container footer-inner">
      <div class="footer-meta">
        <span>© <span id="year"></span> Mazi</span>
        <span class="footer-sep" aria-hidden="true">·</span>
        <span class="mono" style="font-size: 0.78rem;">Pure HTML / CSS / JS</span>
      </div>
      <div class="footer-links">
        <a href="https://github.com/ltao0829" target="_blank" rel="noopener noreferrer">GitHub</a>
        <a href="../feed.xml" target="_blank" rel="noopener noreferrer">RSS</a>
        <a href="mailto:ltao0829@gmail.com">Email</a>
        <a href="../about.html">关于</a>
      </div>
    </div>
  </footer>

  <script src="../js/main.js"></script>
</body>
</html>
`;
}

function formatRssDate(dateStr) {
  const d = new Date(`${dateStr}T12:00:00+08:00`);
  if (Number.isNaN(d.getTime())) return new Date().toUTCString();
  return d.toUTCString();
}

function buildFeedXml(entries) {
  const lastBuild = new Date().toUTCString();
  const items = entries
    .map((entry) => {
      const fullUrl = `${SITE_URL}/${entry.url}`;
      const cat = entry.category ? `\n      <category>${escapeXml(entry.category)}</category>` : "";
      return `    <item>
      <title>${escapeXml(entry.title)}</title>
      <link>${escapeXml(fullUrl)}</link>
      <guid>${escapeXml(fullUrl)}</guid>${cat}
      <pubDate>${escapeXml(formatRssDate(entry.date))}</pubDate>
      <description>${escapeXml(entry.description)}</description>
    </item>`;
    })
    .join("\n\n");

  return `<?xml version="1.0" encoding="utf-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>Mazi</title>
    <link>${SITE_URL}/</link>
    <description>Mazi 的个人主页与写作空间 — 开源工具、交互物理课件与技术随笔。</description>
    <language>zh-cn</language>
    <lastBuildDate>${escapeXml(lastBuild)}</lastBuildDate>
    <atom:link href="${SITE_URL}/feed.xml" rel="self" type="application/rss+xml"/>

${items}
  </channel>
</rss>
`;
}

function main() {
  console.log("=== Mazi Obsidian 同步发布工具 ===");
  if (DRY_RUN) console.log("[mode] --dry-run（仅预检，不写入文件）");
  else if (NO_PUSH) console.log("[mode] --no-push（仅本地构建，不执行 Git 提交与推送）");

  // 1. Read existing blogs.json and separate manual vs previous obsidian entries
  const existing = fs.existsSync(BLOGS_JSON_PATH)
    ? JSON.parse(fs.readFileSync(BLOGS_JSON_PATH, "utf-8"))
    : [];
  const manualEntries = existing.filter((e) => e.source !== "obsidian");
  const prevObsidianEntries = existing.filter((e) => e.source === "obsidian");

  // 2. Scan obsidian-posts/文章/**/*.md
  const mdFiles = walkMarkdownFiles(ARTICLES_DIR);
  const candidates = [];
  const titleMap = new Map();

  for (const filePath of mdFiles) {
    const raw = fs.readFileSync(filePath, "utf-8");
    const { data, body } = parseFrontmatter(raw);
    if (data.publish !== true) continue;

    const noteTitle = data.title || path.basename(filePath, path.extname(filePath));
    const date = formatDateIso(data.date, filePath);
    const slug = makeSlug(data.slug, filePath, date);

    const fileBase = path.basename(filePath, path.extname(filePath));
    titleMap.set(fileBase, slug);
    titleMap.set(fileBase.toLowerCase(), slug);
    titleMap.set(noteTitle, slug);
    titleMap.set(noteTitle.toLowerCase(), slug);

    candidates.push({ filePath, data, body, title: noteTitle, date, slug });
  }

  console.log(`[scan] 找到 ${mdFiles.length} 个 Markdown 文件，其中 ${candidates.length} 篇标记 publish: true`);

  // 3. Convert published notes
  const newObsidianEntries = [];
  const activeSlugs = new Set();

  for (const item of candidates) {
    const copiedImages = new Set();
    const { html, hasMath } = convertMarkdown(item.body, {
      slug: item.slug,
      noteDir: path.dirname(item.filePath),
      titleMap,
      copiedImages
    });

    const category = item.data.category || "随笔";
    const tags = Array.isArray(item.data.tags) ? item.data.tags : [];
    const description =
      item.data.description ||
      item.body
        .replace(/[#>*`$\[\]()]/g, "")
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, 96);
    const readingTime = calcReadingTime(item.body);
    const useMath = hasMath || item.data.math === true;
    const outHtmlPath = path.join(POSTS_OUT_DIR, `${item.slug}.html`);

    const entry = {
      title: item.title,
      description,
      date: item.date,
      category,
      tags,
      interactive: category === "交互课件",
      readingTime,
      url: `posts/${item.slug}.html`,
      source: "obsidian",
      slug: item.slug
    };

    newObsidianEntries.push(entry);
    activeSlugs.add(item.slug);

    if (!DRY_RUN) {
      fs.writeFileSync(outHtmlPath, buildArticleHtml(entry, html, useMath), "utf-8");
    }
    console.log(`[build] ${path.relative(ROOT, item.filePath)} -> posts/${item.slug}.html (math=${useMath}, images=${copiedImages.size})`);
  }

  // 4. Prune stale previously generated Obsidian posts & image folders
  for (const prev of prevObsidianEntries) {
    const oldSlug = prev.slug || path.basename(prev.url, ".html");
    if (!activeSlugs.has(oldSlug)) {
      const oldHtml = path.join(POSTS_OUT_DIR, `${oldSlug}.html`);
      const oldImgDir = path.join(IMAGES_OUT_DIR, oldSlug);
      if (!DRY_RUN) {
        if (fs.existsSync(oldHtml)) fs.unlinkSync(oldHtml);
        if (fs.existsSync(oldImgDir)) fs.rmSync(oldImgDir, { recursive: true, force: true });
      }
      console.log(`[prune] 移除已取消发布的旧生成文件: posts/${oldSlug}.html`);
    }
  }

  // 5. Merge and sort entries (newest first)
  const merged = [...manualEntries, ...newObsidianEntries].sort((a, b) => {
    const diff = new Date(b.date) - new Date(a.date);
    if (diff !== 0) return diff;
    return String(b.issue || b.slug || "").localeCompare(String(a.issue || a.slug || ""));
  });

  if (!DRY_RUN) {
    fs.writeFileSync(BLOGS_JSON_PATH, `${JSON.stringify(merged, null, 2)}\n`, "utf-8");
    fs.writeFileSync(FEED_XML_PATH, buildFeedXml(merged), "utf-8");
  }
  console.log(`[index] 已更新 data/blogs.json 与 feed.xml（共 ${merged.length} 篇：手动 ${manualEntries.length} + Obsidian ${newObsidianEntries.length}）`);

  if (NO_PUSH) {
    console.log("[done] 本地构建完成（未执行 Git 提交/推送）。");
    return;
  }

  // 6. Git commit & push (safety: only auto-push on main branch)
  const currentBranch = execSync("git branch --show-current", { cwd: ROOT, encoding: "utf-8" }).trim();
  if (currentBranch !== "main") {
    console.log(
      `[safe] 当前位于分支 "${currentBranch}"，为避免误推送未审核分支，仅完成了本地构建；切回 main 后再次运行即可自动提交并推送上线。`
    );
    return;
  }

  execSync("git add posts data/blogs.json feed.xml obsidian-posts/文章 obsidian-posts/附件", {
    cwd: ROOT,
    stdio: "inherit"
  });
  if (fs.existsSync(IMAGES_OUT_DIR)) {
    execSync("git add images/posts", { cwd: ROOT, stdio: "inherit" });
  }

  let hasChanges = false;
  try {
    execSync("git diff --staged --quiet", { cwd: ROOT });
  } catch {
    hasChanges = true;
  }

  if (!hasChanges) {
    console.log("[git] 没有需要提交的新改动。");
    return;
  }

  execSync('git commit -m "docs(blog): sync and publish from Obsidian"', {
    cwd: ROOT,
    stdio: "inherit"
  });
  execSync("git push origin main", {
    cwd: ROOT,
    stdio: "inherit"
  });
  console.log("[done] 已提交并推送至 origin/main，线上站点将自动更新！");
}

main();
