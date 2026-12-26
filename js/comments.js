(function () {
  "use strict";

  // ==========================================
  // Twikoo 评论系统配置（免登录，支持中国大陆直连）
  // 部署步骤见仓库根目录 DEPLOY_CN.md
  // ==========================================
  const TWIKOO_CONFIG = {
    // 填入部署后的 Twikoo 服务端地址（例如 "https://twikoo.yourdomain.com"）
    // 或腾讯云 CloudBase 环境 ID（例如 "my-env-xxxxx"）
    envId: "",
    // 仅使用传统腾讯云 CloudBase 且地域不是 ap-shanghai 时填写
    region: "",
    lang: "zh-CN"
  };

  const LOCAL_TWIKOO_SRC = "js/vendor/twikoo.all.min.js";
  const FALLBACK_TWIKOO_SRC =
    "https://registry.npmmirror.com/twikoo/2.0.22/files/dist/twikoo.all.min.js";

  function isConfigured(envId) {
    if (!envId) return false;
    const trimmed = String(envId).trim();
    return trimmed.length > 0 && trimmed !== "YOUR_TWIKOO_ENV_ID";
  }

  function renderSetupNotice(container) {
    container.innerHTML = "";
    const box = document.createElement("div");
    box.className = "guestbook-setup";
    box.innerHTML =
      '<div class="guestbook-setup-status">' +
      '<span class="guestbook-setup-dot" aria-hidden="true"></span>' +
      "Twikoo 前端已就绪 · 待配置后端 envId" +
      "</div>" +
      '<h3 class="guestbook-setup-title">原 Cusdis 服务已失效（HTTP 521），已切换至 Twikoo</h3>' +
      '<p class="guestbook-setup-desc">' +
      "本地前端脚本与主题样式已就绪（零海外 CDN 依赖）。完成以下两步即可正式开启免登录留言：" +
      "</p>" +
      '<ol class="guestbook-setup-steps">' +
      "<li>在腾讯云 <strong>EdgeOne Makers</strong> 或 <strong>CloudBase</strong> 部署 Twikoo 后端服务（详见仓库内 <code>DEPLOY_CN.md</code>）。</li>" +
      "<li>将获取到的服务端域名或环境 ID 填入 <code>js/comments.js</code> 的 <code>TWIKOO_CONFIG.envId</code>。</li>" +
      "</ol>" +
      '<div class="guestbook-setup-actions">' +
      '<a class="btn btn-primary" href="mailto:ltao0829@gmail.com" style="min-height: 36px; padding: 0 16px; font-size: 0.85rem;">发邮件打招呼 →</a>' +
      '<a class="btn btn-secondary" href="https://github.com/ltao0829/my-personal-site/issues" target="_blank" rel="noopener noreferrer" style="min-height: 36px; padding: 0 16px; font-size: 0.85rem;">GitHub Issues 交流 ↗</a>' +
      "</div>";
    container.appendChild(box);
  }

  function renderErrorNotice(container, message) {
    container.innerHTML = "";
    const box = document.createElement("div");
    box.className = "guestbook-setup";
    box.innerHTML =
      '<h3 class="guestbook-setup-title">留言板暂时未能连接</h3>' +
      '<p class="guestbook-setup-desc">' +
      message +
      "</p>" +
      '<div class="guestbook-setup-actions">' +
      '<a class="btn btn-secondary" href="mailto:ltao0829@gmail.com" style="min-height: 36px; padding: 0 16px; font-size: 0.85rem;">通过邮件联系我 →</a>' +
      "</div>";
    container.appendChild(box);
  }

  function loadScript(src, onSuccess, onError) {
    const script = document.createElement("script");
    script.async = true;
    script.src = src;
    script.onload = onSuccess;
    script.onerror = function () {
      script.remove();
      onError();
    };
    document.body.appendChild(script);
  }

  function mountTwikoo(container) {
    if (!window.twikoo || typeof window.twikoo.init !== "function") {
      renderErrorNotice(container, "Twikoo 脚本已加载但未找到初始化接口，请稍后刷新重试。");
      return;
    }

    const pageId = container.getAttribute("data-page-id") || window.location.pathname;
    const options = {
      envId: TWIKOO_CONFIG.envId.trim(),
      el: "#tcomment",
      path: pageId,
      lang: TWIKOO_CONFIG.lang || "zh-CN"
    };

    if (TWIKOO_CONFIG.region && String(TWIKOO_CONFIG.region).trim()) {
      options.region = String(TWIKOO_CONFIG.region).trim();
    }

    Promise.resolve(window.twikoo.init(options)).catch(function (err) {
      console.error("Twikoo init failed:", err);
      renderErrorNotice(container, "留言板后端响应异常，请检查 Twikoo 服务地址或网络状态。");
    });
  }

  function initComments() {
    const container = document.getElementById("comments-container");
    if (!container) return;

    if (!isConfigured(TWIKOO_CONFIG.envId)) {
      renderSetupNotice(container);
      return;
    }

    container.innerHTML = "";
    const mountEl = document.createElement("div");
    mountEl.id = "tcomment";
    container.appendChild(mountEl);

    loadScript(
      LOCAL_TWIKOO_SRC,
      function () {
        mountTwikoo(container);
      },
      function () {
        loadScript(
          FALLBACK_TWIKOO_SRC,
          function () {
            mountTwikoo(container);
          },
          function () {
            renderErrorNotice(container, "无法加载 Twikoo 前端脚本，请稍后刷新页面重试。");
          }
        );
      }
    );
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initComments);
  } else {
    initComments();
  }
})();
