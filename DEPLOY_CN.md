# 中国大陆无代理直连与 Twikoo 留言板部署指南

本文说明如何在审核通过并合并发布到 `main` 后，让 **Mazi 个人主页**在中国大陆境内免代理稳定直连，并正式启用首页 **Twikoo 留言板**。

---

## 一、前端已完成的相关改造

以下前端阻塞已在本地 `redesign-preview` 分支中全部解决：

1. **字体全本地化（告别 Google Fonts）**
   - `Plus Jakarta Sans`、`Inter`、`JetBrains Mono` 已自托管于 `fonts/*.woff2`（约 107 KB 总体积），彻底移除 `fonts.googleapis.com` 外部请求。
2. **MathJax 国内优先多源回退**
   - `posts/008.html`、`009.html`、`010.html` 已改用 `js/mathjax-loader.js` 动态加载。
   - 加载优先级：`cdn.bootcdn.net` → `cdn.staticfile.net` → `registry.npmmirror.com` → `cdn.jsdelivr.net`（仅作兜底）。
3. **Twikoo 留言板前端本地化**
   - 因原 Cusdis 官方服务（`https://cusdis.com`）已返回 `HTTP 521` 宕机，现已切换为 **Twikoo `2.0.22`**。
   - 前端完整构建包（内置简体中文 `zh-CN`）已本地化到 `js/vendor/twikoo.all.min.js`，并配备 `registry.npmmirror.com` 备用源与全站明暗主题样式适配。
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
5. 点击部署即可获得在线预览地址；后续每次 `git push origin main` 都会自动更新。
6. **关于域名与备案**：
   - 如需绑定自己的自定义域名并开启**中国大陆境内加速节点**，根据工信部规定，该域名需完成 **ICP 备案**。
   - 若暂无备案域名，可先在控制台选择全球（不含中国大陆）或按平台当前免费策略使用默认/临时域名测试。

---

## 三、启用 Twikoo 留言板后端

Twikoo 是前后端分离架构：前端脚本已就绪，只需部署一个轻量的 Twikoo 后端并填入地址即可持久化保存留言。

官方文档：[https://twikoo.js.org/backend.html](https://twikoo.js.org/backend.html)

### 推荐方式 A：腾讯云 EdgeOne Makers 部署
1. 获取 Twikoo 官方或社区适配 EdgeOne Makers 的部署包（详见上方官方文档）。
2. 在 EdgeOne Makers 控制台上传/导入部署。
3. **绑定自定义域名**（EdgeOne Makers 默认临时预览链接通常仅短期有效），在浏览器访问该域名确认返回 Twikoo 运行正常提示。

### 推荐方式 B：腾讯云 CloudBase（云开发）部署
1. 登录腾讯云云开发控制台创建环境（注意：CloudBase 免费体验版通常存在跨域白名单与 3 秒超时限制，如需稳定长期运行建议留意套餐说明或优先选方式 A）。
2. 上传并部署 Twikoo 云函数。

### 填入 `envId` 并生效
打开 [js/comments.js](js/comments.js)，在顶部填入你部署好的 Twikoo 地址或环境 ID：

```js
const TWIKOO_CONFIG = {
  envId: "https://你的twikoo域名", // 或腾讯云 CloudBase 环境 ID
  region: "",                      // 仅传统 CloudBase 且非 ap-shanghai 地域时填写
  lang: "zh-CN"
};
```

保存并刷新页面，首页留言板即会从引导卡片自动切换为完整的免登录留言输入框（支持昵称、邮箱、QQ 头像识别、Markdown 与管理后台）。
