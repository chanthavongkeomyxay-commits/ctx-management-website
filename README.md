# CTX Management 官方软件下载网站

网址（GitHub Pages）：https://chanthavongkeomyxay-commits.github.io/ctx-management-website/

## 发布软件新版本（客户更新）
1. 打开网站 → 右上角 **登记** → 输入业主邮箱和密码。
2. 设置 → 产品管理 → 点软件旁边的 **⬆**（会打开 GitHub 的新版本页面）。
3. 在 Tag 里补上版本号，例如 `my-money-reset-v2.8`（格式：`软件id-v版本号`）。
4. 把新的安装包（APK / EXE）拖进页面下方，写上更新内容，点 **Publish release**。
5. 1–2 分钟后网站自动显示新版本、新下载链接、文件大小、SHA-256 和更新日志。

软件 id：`my-money-reset`、`inventory`、`restaurant`（新增的软件在设置模式里可以看到它的 id）。

### App 内检查更新
每个软件都有一个固定的版本信息地址，App 可以读取它，发现新版本就提示用户下载：
`https://chanthavongkeomyxay-commits.github.io/ctx-management-website/updates/my-money-reset.json`
里面有 `version`（最新版本号）、`url`（下载地址）、`sha256`、`notes`（更新内容）。

## 修改网站内容
登记后在设置模式里修改 → 设置 → 发布 / 安全 → **导出配置文件** → **上传到 GitHub** → 把下载的 `site-config.js` 拖进去 → Commit。1–2 分钟后网站更新。

## 客户评价（星级 + 评论）
评价保存在 Firebase Firestore（免费版即可）。没有填写下面的配置时，访客看不到评价区。
1. 新建一个 **单独的** Firebase 项目（不要用 App 正在使用的项目，否则会覆盖它的安全规则），创建 Firestore 数据库（Production mode）。
2. Authentication → 启用 Email/Password → 添加业主账号。**先建账号，再发布规则。**
3. Firestore → Rules：粘贴 `firebase/firestore.rules`，把 `OWNER_EMAIL` 换成业主邮箱，点 Publish。
4. 在 `site-config.js` 的 `site` 里加上 `"reviews": { "projectId": "...", "apiKey": "..." }`（Firebase 网页应用配置里的值，可以公开）。

新评价会立即公开；含有链接的评价先进入「设置 → 客户评价 → 待审核」，业主批准后才公开。不合适的评价可以在那里删除。（如果规则里没有 `reviews` 的 `allow create`，所有评价都会先进入待审核。）「总结」里有每款软件的得分、满意 / 不满意的原因，以及每日、每月、每年的评价数量。

## 搜索引擎（Google / Bing）
每次部署时 `.github/scripts/build_seo.mjs` 会自动生成：各语言首页（`/`、`/en/`、`/th/`、`/lo/`）、每款软件的独立页面（`/apps/<软件id>/`）和 `sitemap.xml`。内容来自 `site-config.js`，不需要手动修改。
- 别名 / 缩写：`site-config.js` 里的 `aliases`（网站和每款软件各有一个）。
- Google Search Console 验证码：填在 `site.googleVerification`，验证后提交 `sitemap.xml`。

## 文件说明
- `index.html` 首页；`assets/css/style.css` 样式
- `assets/js/site-config.js` 网站内容（软件名称、介绍、颜色、照片、业主账号）
- `assets/js/companions.js` 附属应用（如 MANGKHANG MOBILE，显示在 MANGKHANG 卡片里）；新版本用标签 `inventory-mobile-v<版本>` 发布
- `assets/js/screenshots.js` 每款软件的宣传图和说明；图片在 `assets/img/screenshots/<软件id>/`，每张两个文件：`名称.webp`（1080×1920）和 `名称-small.webp`（480×853）
- `assets/js/gallery.js` 点击宣传图放大查看
- `assets/js/i18n.js` 界面文字（中文 / English / ไทย / ລາວ）
- `assets/js/app.js` 网站功能
- `assets/js/reviews.js` 客户评价；`firebase/firestore.rules` 评价数据库的安全规则
- `updates/*.json` 各软件最新版本信息（发布新版本时自动更新）
- `downloads/` 首个版本的安装包
- `.github/workflows/deploy.yml` 自动部署和版本更新

照片来自 Unsplash（Unsplash License，可免费商用）。

## 以后换成自己的 www 域名
买好域名后：仓库 Settings → Pages → Custom domain 填 `www.你的域名.com`，再到域名商那里加一条 CNAME 记录指向 `chanthavongkeomyxay-commits.github.io`，勾选 Enforce HTTPS。
