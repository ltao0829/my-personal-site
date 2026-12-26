(function () {
  "use strict";

  // Umami Analytics Configuration (Cookie-free)
  const UMAMI_CONFIG = {
    websiteId: "da57bb5b-03e4-499b-b8e3-efdafef92f63"
  };

  function initAnalytics() {
    if (
      UMAMI_CONFIG.websiteId &&
      UMAMI_CONFIG.websiteId !== "YOUR_UMAMI_WEBSITE_ID" &&
      location.hostname !== "localhost" &&
      location.hostname !== "127.0.0.1"
    ) {
      const script = document.createElement("script");
      script.async = true;
      script.defer = true;
      script.src = "https://cloud.umami.is/script.js";
      script.setAttribute("data-website-id", UMAMI_CONFIG.websiteId);
      document.head.appendChild(script);
    }
  }

  function setCurrentYear() {
    const yearElements = document.querySelectorAll("#year");
    const currentYear = new Date().getFullYear();
    yearElements.forEach(function (el) {
      el.textContent = currentYear;
    });
  }

  function formatDate(dateString) {
    if (!dateString) return "";
    // Keep ISO-like YYYY-MM-DD tabular style for clean editorial alignment
    const parts = String(dateString).split("-");
    if (parts.length === 3) {
      return parts[0] + "-" + parts[1].padStart(2, "0") + "-" + parts[2].padStart(2, "0");
    }
    const date = new Date(dateString);
    if (Number.isNaN(date.getTime())) {
      return dateString;
    }
    return new Intl.DateTimeFormat("zh-CN", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit"
    }).format(date);
  }

  function getCategoryBadgeClass(category) {
    if (category === "交互课件") return "badge badge-interactive";
    if (category === "物理笔记") return "badge badge-physics";
    return "badge badge-essay";
  }

  function createPostRow(post) {
    const link = document.createElement("a");
    link.className = "post-row";
    link.href = post.url;
    if (post.interactive) {
      link.target = "_blank";
      link.rel = "noopener noreferrer";
    }

    // Left meta column
    const meta = document.createElement("div");
    meta.className = "post-row-meta";

    const dateEl = document.createElement("span");
    dateEl.className = "post-date";
    dateEl.textContent = formatDate(post.date);
    meta.appendChild(dateEl);

    if (post.issue || post.readingTime) {
      const sub = document.createElement("span");
      sub.className = "post-issue";
      const parts = [];
      if (post.issue) parts.push("#" + post.issue);
      if (post.readingTime && post.readingTime !== "交互课件") parts.push(post.readingTime);
      sub.textContent = parts.join(" · ");
      meta.appendChild(sub);
    }

    // Body column
    const body = document.createElement("div");
    body.className = "post-row-body";

    const heading = document.createElement("div");
    heading.className = "post-row-heading";

    const title = document.createElement("h3");
    title.className = "post-row-title";
    title.textContent = post.title;
    heading.appendChild(title);

    if (post.category) {
      const badge = document.createElement("span");
      badge.className = getCategoryBadgeClass(post.category);
      badge.textContent = post.category;
      heading.appendChild(badge);
    }

    body.appendChild(heading);

    const desc = document.createElement("p");
    desc.className = "post-row-desc";
    desc.textContent = post.description;
    body.appendChild(desc);

    if (Array.isArray(post.tags) && post.tags.length > 0) {
      const tagRow = document.createElement("div");
      tagRow.className = "post-row-tags";
      post.tags.forEach(function (tag) {
        const t = document.createElement("span");
        t.className = "tag";
        t.textContent = tag;
        tagRow.appendChild(t);
      });
      body.appendChild(tagRow);
    }

    // Action column
    const action = document.createElement("span");
    action.className = "post-row-action";
    action.setAttribute("aria-hidden", "true");
    if (post.interactive) {
      action.innerHTML =
        '打开演示 <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 17 17 7"/><path d="M7 7h10v10"/></svg>';
    } else {
      action.innerHTML =
        '阅读 <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>';
    }

    link.appendChild(meta);
    link.appendChild(body);
    link.appendChild(action);
    return link;
  }

  async function fetchPosts() {
    const response = await fetch("data/blogs.json", {
      headers: { Accept: "application/json" }
    });
    if (!response.ok) {
      throw new Error("无法加载 data/blogs.json");
    }
    const data = await response.json();
    if (!Array.isArray(data)) return [];
    return data
      .filter(function (b) {
        return b && b.title && b.description && b.date && b.url;
      })
      .sort(function (a, b) {
        const dateDiff = new Date(b.date) - new Date(a.date);
        if (dateDiff !== 0) return dateDiff;
        return String(b.issue || "").localeCompare(String(a.issue || ""));
      });
  }

  async function initPosts() {
    const featuredContainer = document.querySelector("#featured-posts");
    const listContainer = document.querySelector("#blog-list");

    if (!featuredContainer && !listContainer) return;

    let posts = [];
    try {
      posts = await fetchPosts();
    } catch (err) {
      const target = featuredContainer || listContainer;
      target.innerHTML = "";
      const p = document.createElement("p");
      p.className = "muted";
      p.style.padding = "20px 0";
      p.textContent = "内容列表加载失败，请稍后再试。";
      target.appendChild(p);
      console.error(err);
      return;
    }

    // Homepage featured list
    if (featuredContainer) {
      featuredContainer.innerHTML = "";
      if (posts.length === 0) {
        const empty = document.createElement("p");
        empty.className = "muted";
        empty.textContent = "暂时还没有内容。";
        featuredContainer.appendChild(empty);
      } else {
        posts.slice(0, 6).forEach(function (post) {
          featuredContainer.appendChild(createPostRow(post));
        });
      }
    }

    // Full blog archive with filter + search
    if (listContainer) {
      const filterContainer = document.querySelector("#category-filters");
      const searchInput = document.querySelector("#blog-search");
      const summaryEl = document.querySelector("#results-summary");

      let activeCategory = "全部";
      let query = "";

      function renderFiltered() {
        const q = query.trim().toLowerCase();
        const filtered = posts.filter(function (post) {
          const matchCategory = activeCategory === "全部" || post.category === activeCategory;
          if (!matchCategory) return false;
          if (!q) return true;
          const haystack = [
            post.title,
            post.description,
            post.category || "",
            post.issue || "",
            Array.isArray(post.tags) ? post.tags.join(" ") : ""
          ]
            .join(" ")
            .toLowerCase();
          return haystack.includes(q);
        });

        if (summaryEl) {
          summaryEl.textContent =
            filtered.length === posts.length
              ? "共 " + posts.length + " 篇内容"
              : "显示 " + filtered.length + " / " + posts.length + " 篇内容";
        }

        listContainer.innerHTML = "";
        if (filtered.length === 0) {
          const empty = document.createElement("div");
          empty.className = "empty-state";
          empty.innerHTML = "<p>没有找到匹配的内容。</p>";
          const resetBtn = document.createElement("button");
          resetBtn.type = "button";
          resetBtn.className = "filter-pill";
          resetBtn.textContent = "重置筛选";
          resetBtn.addEventListener("click", function () {
            activeCategory = "全部";
            query = "";
            if (searchInput) searchInput.value = "";
            updateFilterButtons();
            renderFiltered();
          });
          empty.appendChild(resetBtn);
          listContainer.appendChild(empty);
          return;
        }

        filtered.forEach(function (post) {
          listContainer.appendChild(createPostRow(post));
        });
      }

      function updateFilterButtons() {
        if (!filterContainer) return;
        const buttons = filterContainer.querySelectorAll(".filter-pill");
        buttons.forEach(function (btn) {
          const isMatch = btn.getAttribute("data-category") === activeCategory;
          btn.setAttribute("aria-pressed", isMatch ? "true" : "false");
        });
      }

      if (filterContainer) {
        // Add live counts to filter pills
        const buttons = filterContainer.querySelectorAll(".filter-pill");
        buttons.forEach(function (btn) {
          const cat = btn.getAttribute("data-category");
          const count =
            cat === "全部"
              ? posts.length
              : posts.filter(function (p) {
                  return p.category === cat;
                }).length;
          btn.textContent = cat + " (" + count + ")";
          btn.addEventListener("click", function () {
            activeCategory = cat;
            updateFilterButtons();
            renderFiltered();
          });
        });
      }

      if (searchInput) {
        searchInput.addEventListener("input", function (e) {
          query = e.target.value || "";
          renderFiltered();
        });
      }

      renderFiltered();
    }
  }

  function initThemeToggle() {
    const mount = document.querySelector(".header-right") || document.querySelector(".site-nav");
    if (!mount) return;

    const sunIcon =
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>';
    const moonIcon =
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>';

    let currentTheme = document.documentElement.getAttribute("data-theme") || "light";

    const button = document.createElement("button");
    button.className = "theme-toggle";
    button.type = "button";
    button.setAttribute("aria-label", currentTheme === "dark" ? "切换到浅色模式" : "切换到深色模式");
    button.setAttribute("title", currentTheme === "dark" ? "切换到浅色模式" : "切换到深色模式");
    button.innerHTML = currentTheme === "dark" ? sunIcon : moonIcon;

    button.addEventListener("click", function () {
      const nextTheme = currentTheme === "light" ? "dark" : "light";
      document.documentElement.setAttribute("data-theme", nextTheme);
      localStorage.setItem("theme", nextTheme);
      button.innerHTML = nextTheme === "dark" ? sunIcon : moonIcon;
      button.setAttribute("aria-label", nextTheme === "dark" ? "切换到浅色模式" : "切换到深色模式");
      button.setAttribute("title", nextTheme === "dark" ? "切换到浅色模式" : "切换到深色模式");
      currentTheme = nextTheme;

      document.dispatchEvent(
        new CustomEvent("theme-changed", {
          detail: { theme: nextTheme }
        })
      );
    });

    mount.appendChild(button);
  }

  function initCopyButtons() {
    const buttons = document.querySelectorAll("[data-copy]");
    buttons.forEach(function (btn) {
      const labelEl = btn.querySelector("span") || btn;
      const originalText = labelEl.textContent;
      let timer = null;

      btn.addEventListener("click", async function () {
        const value = btn.getAttribute("data-copy");
        if (!value) return;

        try {
          if (navigator.clipboard && window.isSecureContext) {
            await navigator.clipboard.writeText(value);
          } else {
            const ta = document.createElement("textarea");
            ta.value = value;
            ta.style.position = "fixed";
            ta.style.opacity = "0";
            document.body.appendChild(ta);
            ta.select();
            document.execCommand("copy");
            document.body.removeChild(ta);
          }
          btn.classList.add("copied");
          labelEl.textContent = "已复制";
          if (timer) clearTimeout(timer);
          timer = setTimeout(function () {
            btn.classList.remove("copied");
            labelEl.textContent = originalText;
          }, 1800);
        } catch (err) {
          console.error("Copy failed:", err);
        }
      });
    });
  }

  function initReadingProgress() {
    const article = document.querySelector("article.content");
    if (!article) return;

    const bar = document.createElement("div");
    bar.className = "reading-progress";
    bar.setAttribute("aria-hidden", "true");
    document.body.appendChild(bar);

    function update() {
      const rect = article.getBoundingClientRect();
      const total = article.offsetHeight - window.innerHeight * 0.5;
      if (total <= 0) {
        bar.style.width = "100%";
        return;
      }
      const scrolled = Math.min(Math.max(-rect.top + window.innerHeight * 0.15, 0), total);
      bar.style.width = Math.round((scrolled / total) * 100) + "%";
    }

    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update, { passive: true });
    update();
  }

  setCurrentYear();
  initPosts();
  initThemeToggle();
  initCopyButtons();
  initReadingProgress();
  initAnalytics();
})();
