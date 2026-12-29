# SPN 档案终端

一个纯静态的 SCP 基金会风格个人档案网站，以 **SPN** 为用户自己的档案终端字标。访客无需账号即可阅读全部公开档案；站主在 `/admin` 用表单维护档案、首页公告板、超凡之路卡片和栏目标题，保存即提交到 GitHub，并由 GitHub Actions 重新构建、发布到 GitHub Pages。

**线上站点：** <https://lohejaht.github.io/spn-archive/>  
**管理入口：** <https://lohejaht.github.io/spn-archive/admin/>（仅此入口使用 GitHub 身份写入）

## 技术方案

- **内容唯一事实来源：** 档案直接存放在 `content/*.md`，每篇一个文件；首页公告、攻略和栏目文案存放在 `content/home/`，共同由构建脚本读取生成静态页面。
- **生成器：** Node.js 静态生成脚本，直接输出完整 HTML。没有数据库、SSR、API 路由或服务端运行时，访客页面不加载追踪脚本。
- **托管：** GitHub Pages；每次推送到 `main` 都触发 `.github/workflows/deploy.yml`，测试 → 生成 → 上传 → 部署。
- **管理面板：** 自托管的 Sveltia CMS `5.26.0`。`scripts/build.mjs` 以 `site.config.json` 为唯一配置源生成 `admin/config.yml`。面板包含「档案」集合（新建 / 编辑 / 删除档案、上传可选配图），以及「首页 · 公告板」「首页 · 超凡之路」「首页 · 栏目文案」三个首页管理入口。
- **认证：** Sveltia 的 GitHub backend。公开页面没有登录入口；CMS 的写入能力由 GitHub 校验。当前采用访问令牌方式，不使用任何自建用户名 / 密码系统。
- **离线预览：** `dist/` 随仓库保留，可直接双击 `dist/index.html` 打开首页以及公开页面。CSS、脚本和图片都是相对路径；`/admin` 在 `file://` 下只显示部署说明，不会假装可用。

## 目录结构

```text
spn-archive/
├─ content/                     # 唯一内容源：档案 Markdown 直接在 content/ 下
│  ├─ goc-1079-5-jiangye.md
│  ├─ ex-14-4-yangsuihan.md
│  ├─ spn-adm-001.md           # 由 /admin 实际创建并再次编辑的测试条目
│  ├─ home/                    # 首页可编辑内容（不是档案，不生成档案页）
│  │  ├─ settings.json         # 首页两个栏目的标题与说明文案
│  │  ├─ bulletins/*.md        # 01 公告板卡片
│  │  └─ guides/*.md           # 03 超凡之路路线卡片
│  └─ …
├─ public/
│  ├─ assets/css/site.css       # 全站样式（响应式、打印、无渐变）
│  ├─ assets/js/site.js         # 索引搜索/筛选、菜单、目录等渐进增强
│  ├─ assets/favicon.svg
│  ├─ uploads/                  # 配图：jiangye.webp、wendigo.webp，CMS 新图也放这里
│  ├─ admin.html                # /admin（GitHub Pages 的无斜杠入口）跳转页
│  ├─ admin/index.html          # 离线提示 + Sveltia CMS 壳与自托管资源装载
│  ├─ admin/config.yml          # 构建时生成的真实 CMS 配置；此文件只是占位/说明
│  ├─ admin/vendor/             # Sveltia 主脚本、chunks、locales、字体与许可
│  └─ .nojekyll
├─ scripts/
│  ├─ build.mjs                 # 校验内容、渲染页面、生成 sitemap / robots / CMS 配置
│  ├─ configure.mjs             # 按仓库一键更新 site.config.json
│  ├─ serve.mjs                 # 本地零依赖静态服务器（pnpm dev）
│  ├─ templates.mjs             # 首页、索引、档案页、说明页、404 的 HTML 模板
│  ├─ lib/content.mjs           # 档案 frontmatter 解析与校验
│  ├─ lib/home-content.mjs      # 首页公告/攻略/文案加载、校验与默认值
│  └─ lib/render.mjs            # Markdown 渲染（原始 HTML 转义、表格包装、目录锚点）
├─ tests/
│  ├─ build.test.mjs            # 10 项生成器 / 首页内容 / 安全 / CMS 配置测试
│  └─ e2e.mjs                   # 浏览器冒烟测试（桌面、移动、源码文章、CMS 壳）
├─ dist/                        # 已生成、可直接双击预览的完整静态产物
├─ docs/ARCHIVE_TEMPLATE.md     # 可直接复制的新档案模板与字段说明
├─ docs/admin-guide.md          # 管理面板完整使用说明（含首页公告与攻略编辑）
├─ site.config.json             # 站名、域名、仓库、分支、分类、状态、认证方式
├─ package.json / pnpm-lock.yaml
├─ .github/workflows/deploy.yml
├─ .editorconfig / .gitignore
└─ README.md
```

## 立即预览

### 双击预览（无需安装任何东西）

用 Edge / Chrome 打开 [`dist/index.html`](dist/index.html)。首页的「档案公告板」「检索档案」「超凡之路」「公告与说明」以及公告链接、单篇档案、搜索、筛选、目录、移动端导航都可以使用。档案配图在 `dist/uploads/`，已随产物打包。

> `dist/` 是生成结果，不要手改。改 `content/` 或 `public/` 后运行 `pnpm build` 重新生成。

### 本地开发与 CMS

要求 Node.js ≥ 22（仓库的 Actions 使用 Node.js 24），包管理器为 pnpm 11。

```powershell
cd spn-archive
pnpm install --frozen-lockfile
pnpm build                 # 重新生成 dist/
pnpm test                  # 10 项单元/集成测试
pnpm test:e2e              # 可选：需要本机 Edge / Chrome，或设 E2E_BROWSER_PATH
pnpm dev                   # http://127.0.0.1:4173/ ，端口可用 --port 4180 修改
```

访问 <http://127.0.0.1:4173/admin/> 可在本地使用真实 CMS。本地页默认使用随仓库打包的 Sveltia 资源。离线双击的 `file://` 仍只显示部署说明。

## 内容模型（`content/*.md`）

`content/` 下直接的 Markdown 文件才是档案，每篇是一个 UTF-8 文件，**文件名只能使用英文字母、数字、点、下划线和连字符**；文件名决定公开 URL：`archives/<文件名去掉 .md>.html`。`/admin` 里填写的「编号」在新建时会转成小写文件名（测试条目编号 `SPN-ADM-001` 对应 `spn-adm-001.md`）。手工新建时推荐文件名直接写编号的小写 slug。`content/home/` 子目录是首页编辑内容，不会被当作档案读取。

```markdown
---
code: "SPN-000-01"                 # 必填。唯一编号，显示在列表与档案页
title: "新档案标题"                  # 必填。页面大标题
category: "人物档案"                 # 必填。必须是 site.config.json 的 categories 之一
status: "已归档"                    # 必填。必须是 statuses 之一
classification: "S 级权限"          # 可选。有值时显示「档案等级」元数据
summary: "一两句话的档案摘要。"       # 可选。用于首页、索引与档案页副标题
alert: "危险等级 S 级"               # 可选。有值时用警示红显示异常警示
image: "uploads/example.webp"        # 可选。相对站点根目录的 public/ 路径；无图不要写
image_alt: "配图替代文本与图注。"     # 可选。有图时建议填写
source: "来源或版本依据。"            # 可选。显示在档案末尾的来源备注
updated: "2026-12-28"               # 可选。必须 YYYY-MM-DD
order: 100                          # 可选。数值越小越靠前；手工省略默认 999，CMS 新建默认 100
featured: false                     # 可选。true 的条目优先出现在首页，最多取前六条
---

## 一级章节

正文全部是 Markdown：标题（`##` / `###`）、段落、列表、引用、表格、加粗、行内代码、链接、分隔线等。
```

- 支持的字段就是上表这些；拼错或填入未知字段会使构建直接失败，并在错误中给出文件名与原因，避免默默丢内容。
- 新增分类或状态：改 `site.config.json` 的 `categories` / `statuses`，然后 `pnpm build`（CMS 配置与筛选按钮自动同步）。
- 手工添加配图：把文件放入 `public/uploads/`，frontmatter 的 `image` 写 `uploads/<文件名>`（**不写前导斜杠**；CMS 会写入同样的语义值并自动上传图片）。
- 手工增删改后必须运行 `pnpm build`，把 `content/`、`public/` 与更新后的 `dist/` 一并提交；远程保存由 CMS 直接提交 `content/` 与 `public/uploads/`，然后由 Actions 重新生成 `dist/`。
- 可复制模板见 [`docs/ARCHIVE_TEMPLATE.md`](docs/ARCHIVE_TEMPLATE.md)。

### 首页可编辑内容（`content/home/`）

首页的公告板与超凡之路不再写死在模板里，内容和显示顺序由以下文件决定；它们与档案分目录存放，不参与 `archives` 列表，也不会生成额外页面。

```text
content/home/
├─ settings.json                 # 公告板、超凡之路的栏目标题、英文栏目名、右侧说明与底部注记
├─ bulletins/
│  ├─ 01-reading-notice.md      # 01 区卡片：frontmatter 含 title/tag/text/action/link/order/pinned
│  ├─ 02-revision-summary.md
│  └─ 03-ascension-guide.md
└─ guides/
   ├─ 01-true-self.md           # 03 区路线：title/level/text/facts/trace_label/trace/source_*
   ├─ 02-true-name.md
   └─ 03-divinity.md
```

- 公告与路线按 `order` 升序排列，卡片编号自动生成；增删任意条数后布局会自适应（桌面 1–3 列、移动端单列），全部删空时各自显示带 `/admin` 指引的空状态。
- 公告的 `action` 与 `link` 必须同时填写或同时留空；链接只允许 http(s)、站内相对地址或 `#页面锚点`，会拒绝 `javascript:` 与越界路径。`pinned: true` 只改变置顶样式。
- 路线的 `facts` 是 `{ label, value }` 列表；`trace` 是多行字符串，每行生成一个阶段并以箭头连接。`source_archive` 填写某篇档案的 slug，首页自动生成来源链接；关联档案被删后来源会降级为不可点击的文字，不影响整站构建。
- 这些文件可通过 `/admin` 的「首页 · 公告板」「首页 · 超凡之路」「首页 · 栏目文案」直接维护，也可手工编辑后运行 `pnpm build`。`/admin` 对未知字段、缺必填项、非法整数与危险链接会给出中文校验信息。详细操作见 [`docs/admin-guide.md`](docs/admin-guide.md)。

### Markdown 书写约定

档案模板统一采用「引用块写收录规则 → 编号章节（`## 01 / 档案等级` 这类写法可读且稳定）→ 表格列字段 → 条目化正文 → 来源备注」的结构。原设定中存在歧义、缺项或未确认的内容，原样记录为「待确认 / 仅存名称 / 不补写」，不要替作者补设。警示红只用于 `alert`（真实危险或异常标记），普通信息用骨白与中性灰。

在 CMS 的富文本编辑器里普通输入即可；若要精确控制 Markdown 段落、列表等，可点编辑工具栏的 **「以 Markdown 编辑」** 切换到源码模式。验收时测试档案即由源码模式写入了标题、段落与列表。

## `/admin` 管理面板

### 登录方式（当前：GitHub 访问令牌）

1. 打开 <https://lohejaht.github.io/spn-archive/admin/>。首次加载会从 CDN 获取 Sveltia 界面脚本及固定版本的图标字体；如果 CDN 不可达会自动改用站内 `admin/vendor/` 的自托管副本。界面加载完成前会显示 SPN 载入提示，不会出现任何公开页面的登录框。
2. 点击 **「使用访问令牌登录」**。
3. 把 GitHub 的访问令牌粘贴到「个人访问令牌」输入框，点击「登录」。令牌只保存于当前浏览器的本地存储，不会进入仓库或站点文件。

令牌由 GitHub 颁发，Sveltia 通过 GitHub API 读取、提交仓库；它不是自建账号密码。访客访问 `/`、`/archives/`、档案页、`/about.html` 均不加载 CMS，不要求登录。

### 创建最小权限的令牌

1. 登录 GitHub，打开 <https://github.com/settings/personal-access-tokens/new>。
2. **Token name**：任意，例如 `SPN Archive CMS`；**Expiration**：按自己习惯（推荐 90 天，到期重新生成）。
3. **Repository access** → **Only select repositories** → 选择 `spn-archive`（如果仓库已转移，选你自己的那个）。
4. **Repository permissions** → **Contents: Read and write**（其余保持默认；Metadata 会自动为只读）。
5. 点击 **Generate token** 并复制。令牌只显示一次。

如果使用经典令牌（Classic PAT），勾选 `repo` 权限即可。不要把令牌写进文件、截图或 Issue。要退出某个浏览器，在 Sveltia 右上角头像菜单里退出登录；要撤销权限，在 GitHub 的令牌设置页删除/撤销该令牌即可。

> 需要所有操作在浏览器内完成时，可以把令牌保存在自己的浏览器里长期使用；会话过期或换设备时，重新生成并粘贴一次即可。这是本站唯一需要手动的配置。管理员忘记令牌不会影响访客页面。

### 可选的 GitHub OAuth 按钮（非必需）

如以后希望用 GitHub OAuth 弹窗登录而不是令牌，可部署 [Sveltia CMS Authenticator](https://github.com/sveltia/sveltia-cms-authenticator)（Cloudflare Worker 等），然后执行：

```sh
pnpm configure --repo Lohejaht/spn-archive --auth oauth,token --auth-base-url https://你的认证服务地址
pnpm build
```

这需要额外托管一个认证中转服务；**当前站点未启用它，也不需要它**。当前交付只需上面的最小令牌步骤。

### 在面板里新建 / 修改 / 删除

1. 登录后进入「档案」集合，能看到每个 Markdown 条目的 `编号 · 标题` 和当前数量。
2. **新建**：点右上角「新建」，填写必填的编号、标题、分类、状态与 Markdown 正文；需要时设置档案等级、摘要、异常警示、配图（点击上传，图片进 `public/uploads/`）、配图说明、来源备注、修订日期、排序值、是否首页展示。右上角「保存」即提交一次 Git commit 到 `main`，提交信息形如 `Create 档案 “spn-adm-001”`。表单校验会阻止空必填项或非法日期。
3. **编辑**：在列表点条目，改完保存，GitHub 上生成 `Update 档案 “spn-adm-001”` 提交。
4. **删除**：勾选列表左侧复选框，或进入条目后使用「删除」；按提示确认，生成删除提交。
5. GitHub Actions 检测到 `main` 有新提交后自动重新生成并部署，通常约 1 分钟。刷新公开页面即可看到新增/修改/删除；站点没有服务端缓存或数据库。可在 Actions 页面查看每次运行：<https://github.com/Lohejaht/spn-archive/actions>。

### 在面板里维护首页

- **首页 · 公告板**：左侧选择该集合后，可新建、编辑或删除公告卡片；标题、标签、正文必填，操作文字与跳转地址需成对填写，`排序值` 越小越靠前，`置顶样式` 仅控制视觉强调。
- **首页 · 超凡之路**：可维护路线标题、阶段、说明、要点表、谱系阶段、来源小标题与来源文字，并从当前档案下拉选择「关联档案」。删空路线会显示空状态。
- **首页 · 栏目文案**：可修改两个栏目的中英文栏目名、大标题、右侧说明及超凡之路底部注记；留空底部注记会隐藏该行。

以上保存后同样自动提交并触发部署，通常 1–3 分钟上线。公告中的统计数字是普通正文，不会随档案数自动改写；档案增删后如需更新请在公告中一起修改。完整说明见 [`docs/admin-guide.md`](docs/admin-guide.md)。

验收记录（2026-12-28）：在 `/admin` 表单新建了 `SPN-ADM-001 · 写入验证记录`，Sveltia 自动提交 `6cc31ff…`（Create 档案 “spn-adm-001”），生成 `content/spn-adm-001.md`；随后在面板的 Markdown 源码模式补充标题、段落与列表并保存，提交 `5c1aa2c…`（Update 档案 “spn-adm-001”）；对应 GitHub Actions 运行成功，线上档案页与列表出现该条目。完整证据保存在交付说明中，测试档案也作为站务档案的正常内容保留，可随时在 `/admin` 中删除。

## GitHub Pages 部署

当前仓库已经完成以下配置，日常内容维护不需要再操作这些步骤：

1. 仓库 `Lohejaht/spn-archive` 的 Settings → Pages → Build and deployment → Source 选 **GitHub Actions**。仓库里的 `.github/workflows/deploy.yml` 使用官方 `actions/checkout`、`pnpm/action-setup`、`actions/setup-node`、`actions/configure-pages`、`actions/upload-pages-artifact`、`actions/deploy-pages`，权限只有 `contents: read`、`pages: write`、`id-token: write`。无需手动上传 `dist/`，也无需 gh-pages 分支。
2. 推送到 `main`（或在 Actions 手动点 `Run workflow`）触发部署；产物路径 `dist`，job 内置生成步骤 `pnpm test` 与 `pnpm build`。
3. 如果日后把仓库改名、转移到其他账号，或想换域名：编辑 `site.config.json` 的 `siteUrl`（必须以 `/` 结尾）、`repo`、`branch`，或运行：

   ```sh
   pnpm configure --repo <owner>/<repo>
   # 自定义站点地址：
   pnpm configure --repo <owner>/<repo> --site-url https://example.com/spn-archive/
   pnpm build
   ```

   `pnpm configure` 只更新 `site.config.json` 中相应字段并在写盘前校验格式；不传 `--repo` 时不会改 `siteUrl`。改完提交并推送，确保 Pages 的 Source 仍是 GitHub Actions。自定义域名还需要在 Pages 设置中填写 Custom domain 并配置 DNS。

GitHub Pages 上 `/admin` 与 `/admin/` 都能到达面板：`public/admin.html` 负责无尾斜杠重定向，`public/admin/index.html` 是真正的面板页；构建配置自动把 `public_folder` 改为站点的 `/spn-archive/uploads`。所有访客页面的资源使用相对链接，因此在项目站点路径与双击 `file://` 预览下均可用；`robots.txt` 与 `sitemap.xml` 使用 `siteUrl` 生成绝对地址。

## 自定义外观与站点配置

`site.config.json` 可改：显示名 `name`、字标 `wordmark`、副标题 `tagline`、SEO 描述 `description`、线上地址 `siteUrl`、仓库 `repo`、分支 `branch`、认证方式 `authMethods`、认证中转 `authBaseUrl`、分类 `categories`、状态 `statuses`。改完运行 `pnpm build`。

主要 CSS 变量位于 `public/assets/css/site.css` 顶部：`--bg: #0c0c0c`（近黑）、`--paper: #f4f4f4`（骨白）、`--danger: #c80005`（只用于危险/异常标记）、中性灰阶、最大正文宽度与间距。不要加入渐变或花哨动效；等宽字体只用于编号、机读状态、导航注记，中文正文使用系统无衬线字体。`prefers-reduced-motion`、键盘焦点、印刷样式、移动端单列与表格横向滚动均在样式中处理。

页面结构：首页（SPN 大字标、终端状态读数、01 档案公告板、02 检索档案、03 超凡之路攻略、04 公告与说明、页脚）→ `/archives/` 档案索引（搜索框、分类筛选、状态标签）→ `/archives/<slug>.html` 单篇档案（编号、标题、分类、状态、可选档案等级、摘要、配图与图注、可选异常警示、桌面目录、正文、来源、上一份/下一份）；另有 `/about.html` 阅览说明与站点地图、404 页。页面默认没有任何登录提示；`/admin` 的入口只在导航与页脚低调链接。

## 配置与内容校验 FAQ

- **构建失败并提示 frontmatter 无效**：按终端里的文件名与字段名修正。必填 `code/title/category/status`；可选字段见上表；`order` 必须是整数，`featured` 必须是布尔值，`updated` 必须是 `YYYY-MM-DD`。`category` 或 `status` 不在 `site.config.json` 列表中也会明确报错。
- **`/admin` 一直载入**：先确认访问的是已部署 HTTPS 的 `https://<owner>.github.io/<repo>/admin/`，不是 `file://`；查看浏览器控制台网络错误。页面内置 CDN → 自托管、自托管 → CDN 的单次回退；可以试 `?local=1` 强制使用站内 Sveltia 资源。若 GitHub Pages 或 CDN 被网络阻断，访问者只需普通的可联网浏览器；页面本身是静态的。
- **编辑首页公告或超凡之路时报错**：先检查是否同时填写或同时清空了公告的「操作文字」与「跳转地址」，排序值是否为整数，必填文案是否留空。公告链接不能以 `/` 开头或包含 `..`；检查失败时修正字段即可。若其他档案的编辑正常而仅首页某条报错，通常是该条目的字段问题，与登录或档案数据无关。
- **令牌登录失败**：确认令牌未过期、是给正确仓库的 `Contents: Read and write`（细粒度）或含 `repo`（经典）；确认仓库默认分支为 `main`；在无痕窗口重试。不要把令牌发给他人或贴进 Issue。
- **本地可登录保存，但线上保存没反应**：检查是否用 `https://…` 且在 `admin/` 尾部有斜杠；确认 Pages 不是旧部署（Actions 最新 run 成功）。保存后 Actions 需要约一分钟，内容提交本身可在仓库 Commits 立刻看到。
- **配图不显示**：手工 frontmatter 用 `uploads/name.webp`，文件实际在 `public/uploads/name.webp`；CMS 上传的图片也写入同一目录。运行 `pnpm build` 后 `dist/uploads/` 才会更新。
- **想恢复纯在线编辑无需本机 Node**：可以。CMS 的保存/构建发生在 GitHub；本地 Node 只用于开发/测试与预览。面板本身是纯静态页面，无需本地服务端。

## 许可与内容

SPN 是个人虚构设定企划的档案终端。它借用 SCP 基金会及其衍生社区在档案排版与克制语气上的表达方式，但与 SCP 基金会没有隶属关系，也不自称官方版本；所有条目、人物与规则均为个人创作或整理，不指向任何现实机构、人物或事件。Sveltia CMS 及其随附资源遵循其自身的开源许可（见 `public/admin/vendor/LICENSE.sveltia-cms.txt` 等）；管理界面使用的 Fontsource 字体（Source Sans 3、Noto Mono、Material Symbols Outlined）遵循其各自的开放字体许可。示例档案与配图来自用户提供的个人设定文档与图片。
