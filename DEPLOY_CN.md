# 中国大陆无代理直连部署指南

本文说明如何在审核通过并合并发布到 `main` 后，让 **Mazi 个人主页**在中国大陆境内免代理稳定直连。

---

## 一、前端已完成的相关改造

以下前端阻塞已在本地 `redesign-preview` 分支中全部解决：

1. **字体全本地化（告别 Google Fonts）**
   - `Plus Jakarta Sans`、`Inter`、`JetBrains Mono` 已自托管于 `fonts/*.woff2`（约 107 KB 总体积），彻底移除 `fonts.googleapis.com` 外部请求。
2. **MathJax 国内优先多源回退**
   - `posts/008.html`、`009.html`、`010.html` 及 Obsidian 自动发布的含公式文章统一使用 `js/mathjax-loader.js` 动态加载。
   - 加载优先级：`cdn.bootcdn.net` → `cdn.staticfile.net` → `registry.npmmirror.com` → `cdn.jsdelivr.net`（仅作兜底）。
3. **移除外部留言板依赖**
   - 已移除失效的第三方留言板（Cusdis / Twikoo），改为直接邮件联系（`ltao0829@gmail.com`），不再依赖任何外部评论接口。
4. **统计脚本非阻塞**
   - Umami Cloud 统计脚本仅在非 `localhost` 且异步加载时注入，不影响国内首屏渲染。

---

## 二、托管层：接入腾讯云 EdgeOne Pages（中国大陆直连）

原有的 Vercel（`*.vercel.app` 在中国大陆不可直连）与 GitHub Pages（直连易丢包超时）无法保证国内免代理稳定访问。推荐使用**腾讯云 EdgeOne Pages**：

1. 审核完本地页面后，先将 `redesign-preview` 合并并推送到 GitHub `main` 分支。
2. 登录 [腾讯云 EdgeOne Pages 控制台](https://console.cloud.tencent.com/edgeone/pages)（免费套餐即可起步）。
3. 选择 **导入 Git 仓库**，授权并选择 `ltao0829/my-personal-site`，分支选择 `main`。
4. 构建配置：
   - **框架预设**：`None` / 纯静态
   - **构建命令**：留空
   - **输出目录**：`.`（根目录）
5. 点击部署即可获得在线预览地址；后续每次通过 `publish.bat` 推送至 `main` 都会自动更新。
6. **关于域名与备案**：
   - 如需绑定自己的自定义域名并开启**中国大陆境内加速节点**，根据工信部规定，该域名需完成 **ICP 备案**。
   - 若暂无备案域名，可先按平台策略使用全球（不含中国大陆）或默认/临时域名测试。

---

## 三、日常内容发布：Obsidian 一键推送

详见 [obsidian-posts/使用说明.md](obsidian-posts/使用说明.md)：
- 在 Obsidian 中打开 `D:\Projects\my-personal-site\obsidian-posts`。
- 在 `文章/` 中编写笔记并将顶部 `publish: true` 后，双击根目录 **`publish.bat`** 即可自动转换 HTML、拷贝图片、更新 `blogs.json` / `feed.xml` 并推送到 `main`。
- 如需先本地预览不推送，执行：`node scripts/publish_obsidian.mjs --no-push`。
