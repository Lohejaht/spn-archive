const HTML_ESCAPES = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

export function escapeHtml(value = '') {
  return String(value).replace(/[&<>"']/g, (character) => HTML_ESCAPES[character]);
}

function padCount(value) {
  return String(value).padStart(2, '0');
}

function normalizeForSearch(value) {
  return String(value).normalize('NFKC').toLocaleLowerCase('zh-CN').replace(/\s+/g, ' ').trim();
}

function statusLabel(status) {
  return `<span class="status" data-status="${escapeHtml(status)}">${escapeHtml(status)}</span>`;
}

function relative(prefix, target) {
  return `${prefix}${target}`;
}

function ledgerRow(archive, prefix, { searchable = false } = {}) {
  const searchText = [
    archive.code,
    archive.title,
    archive.summary,
    archive.category,
    archive.status,
    archive.classification,
  ].join(' ');
  const extras = searchable
    ? ` data-category="${escapeHtml(archive.category)}" data-search="${escapeHtml(normalizeForSearch(searchText))}"`
    : '';

  return `
    <li class="ledger-item"${extras}>
      <a class="ledger-link" href="${prefix}archives/${archive.slug}.html">
        <span class="ledger-code mono">${escapeHtml(archive.code)}</span>
        <span class="ledger-main">
          <span class="ledger-title">${escapeHtml(archive.title)}</span>
          ${archive.summary ? `<span class="ledger-summary">${escapeHtml(archive.summary)}</span>` : ''}
        </span>
        <span class="ledger-category">${escapeHtml(archive.category)}</span>
        ${statusLabel(archive.status)}
        <span class="ledger-arrow" aria-hidden="true">↗</span>
      </a>
    </li>`;
}

function siteHeader(config, prefix, current) {
  const link = (page, label, key) =>
    `<a href="${prefix}${page}"${current === key ? ' aria-current="page"' : ''}>${label}</a>`;

  return `
  <header class="site-header">
    <div class="wrap header-inner">
      <a class="brand" href="${prefix}index.html" aria-label="${escapeHtml(config.name)} 首页">
        <span class="brand-mark">${escapeHtml(config.wordmark)}</span>
        <span class="brand-divider" aria-hidden="true"></span>
        <span class="brand-name">档案终端</span>
      </a>
      <nav class="site-nav" aria-label="主导航">
        ${link('index.html', '首页', 'home')}
        ${link('archives/index.html', '档案索引', 'archives')}
        ${link('about.html', '阅览说明', 'about')}
      </nav>
    </div>
  </header>`;
}

function siteFooter(config, prefix) {
  const year = new Date().getFullYear();
  return `
  <footer class="site-footer">
    <div class="wrap footer-grid">
      <div class="footer-intro">
        <a class="footer-brand" href="${prefix}index.html">
          <span class="footer-wordmark">${escapeHtml(config.wordmark)}</span>
          <span>档案终端</span>
        </a>
        <p>${escapeHtml(config.tagline)}</p>
      </div>
      <div class="footer-col">
        <p class="footer-label">站点</p>
        <a href="${prefix}archives/index.html">档案索引</a>
        <a href="${prefix}about.html">阅览说明</a>
        <a href="${prefix}admin/index.html">维护入口</a>
      </div>
      <div class="footer-col">
        <p class="footer-label">阅览</p>
        <p>个人虚构档案库</p>
        <p>公开阅览 · 无需账户</p>
      </div>
    </div>
    <div class="wrap footer-base">
      <span>© ${year} ${escapeHtml(config.name)}</span>
      <span class="mono">STATIC / NO TRACKING / NO LOGIN</span>
    </div>
  </footer>`;
}

/**
 * Shared document shell for visitor-facing pages.
 */
export function layout({
  config,
  title = '',
  description = config.description,
  pathName,
  prefix = '',
  current = '',
  body = '',
  bodyClass = '',
  dataPage = '',
  ogType = 'website',
}) {
  const fullTitle = title ? `${title} — ${config.name}` : `${config.name} · ${config.tagline}`;
  const canonical = new URL(pathName, config.siteUrl).href;

  return `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(fullTitle)}</title>
  <meta name="description" content="${escapeHtml(description)}">
  <meta name="color-scheme" content="dark">
  <meta name="theme-color" content="#0c0c0c">
  <meta name="generator" content="SPN static builder">
  <link rel="canonical" href="${escapeHtml(canonical)}">
  <link rel="icon" href="${prefix}assets/favicon.svg" type="image/svg+xml">
  <link rel="stylesheet" href="${prefix}assets/css/site.css">
  <meta property="og:type" content="${ogType}">
  <meta property="og:locale" content="zh_CN">
  <meta property="og:site_name" content="${escapeHtml(config.name)}">
  <meta property="og:title" content="${escapeHtml(fullTitle)}">
  <meta property="og:description" content="${escapeHtml(description)}">
  <meta property="og:url" content="${escapeHtml(canonical)}">
</head>
<body class="page ${bodyClass}" data-page="${escapeHtml(dataPage)}">
  <a class="skip-link" href="#main">跳到主要内容</a>
  ${siteHeader(config, prefix, current)}
  <main id="main">
${body}
  </main>
  ${siteFooter(config, prefix)}
  <script src="${prefix}assets/js/site.js" defer></script>
</body>
</html>
`;
}

export function homePage({ config, archives }) {
  const featured = archives.filter((archive) => archive.featured).slice(0, 6);
  const homepageList = featured.length > 0 ? featured : archives.slice(0, 6);
  const usedCategories = config.categories.filter((category) =>
    archives.some((archive) => archive.category === category),
  );
  const total = padCount(archives.length);
  const categoryTotal = padCount(usedCategories.length);

  const ledger = homepageList
    .map((archive) => ledgerRow(archive, '', { searchable: false }))
    .join('');

  const body = `
  <section class="hero wrap" aria-labelledby="hero-title">
    <div class="hero-topline">
      <span class="mono">SPN://ARCHIVE_TERMINAL/公开卷</span>
      <span class="mono">INDEX VOL. 01</span>
    </div>
    <h1 class="hero-lockup" id="hero-title">
      <span class="visually-hidden">${escapeHtml(config.name)}</span>
      <span class="hero-word" aria-hidden="true">${escapeHtml(config.wordmark)}</span><span class="hero-caret" aria-hidden="true"></span>
    </h1>
    <div class="hero-bottom">
      <p class="hero-tagline">${escapeHtml(config.tagline)}</p>
      <a class="hero-link" href="archives/index.html">
        <span>进入档案索引</span>
        <span class="arrow" aria-hidden="true">→</span>
      </a>
    </div>
  </section>

  <section class="home-index wrap" aria-labelledby="home-index-title">
    <div class="section-head">
      <div>
        <p class="eyebrow mono">DIRECTORY / 01</p>
        <h2 id="home-index-title">档案条目</h2>
      </div>
      <p class="section-aside">公开卷宗 ${total} 条<br>按编录顺序陈列</p>
    </div>
    <ol class="ledger ledger--home">
      ${ledger}
    </ol>
    <div class="home-actions">
      <a class="button" href="archives/index.html">查看全部 ${total} 条档案 <span aria-hidden="true">→</span></a>
      <a class="button button--quiet" href="about.html">阅览说明</a>
    </div>
  </section>

  <section class="figures wrap" aria-label="站点概览">
    <dl class="figures-grid">
      <div class="figure-cell">
        <dt>公开卷宗</dt>
        <dd class="mono">${total}</dd>
      </div>
      <div class="figure-cell">
        <dt>收录分类</dt>
        <dd class="mono">${categoryTotal}</dd>
      </div>
      <div class="figure-cell">
        <dt>访客登录</dt>
        <dd class="mono">00</dd>
      </div>
    </dl>
    <p class="figures-note">没有访客账户，没有登录环节。直接打开，完整阅读。</p>
  </section>`;

  return layout({
    config,
    pathName: 'index.html',
    current: 'home',
    body,
    bodyClass: 'home',
    dataPage: 'home',
    description: `${config.tagline} ${config.description}`,
  });
}

export function archiveIndexPage({ config, archives }) {
  const usedCategories = config.categories.filter((category) =>
    archives.some((archive) => archive.category === category),
  );
  const counts = new Map(
    usedCategories.map((category) => [
      category,
      archives.filter((archive) => archive.category === category).length,
    ]),
  );
  const filterButtons = usedCategories
    .map(
      (category) => `
        <button class="filter" type="button" data-filter="${escapeHtml(category)}" aria-pressed="false">
          <span>${escapeHtml(category)}</span>
          <span class="mono filter-count">${padCount(counts.get(category))}</span>
        </button>`,
    )
    .join('');

  const rows = archives
    .map((archive) => ledgerRow(archive, '../', { searchable: true }))
    .join('');
  const total = padCount(archives.length);

  const body = `
  <section class="wrap page-head page-head--index">
    <div class="page-topline">
      <span class="mono">SPN // ARCHIVE INDEX</span>
      <span class="mono">${total} RECORDS</span>
    </div>
    <h1>档案索引</h1>
    <p class="page-lede">全部公开卷宗，按编录顺序陈列。</p>
  </section>

  <section class="wrap index-tools" aria-label="检索与筛选">
    <div class="search-field">
      <label for="archive-search">检索档案</label>
      <input id="archive-search" name="q" type="search" placeholder="编号、标题、分类或摘要" autocomplete="off" spellcheck="false">
    </div>
    <div class="filter-row" role="group" aria-label="按分类筛选">
      <button class="filter" type="button" data-filter="all" aria-pressed="true">
        <span>全部</span><span class="mono filter-count">${total}</span>
      </button>
      ${filterButtons}
    </div>
    <div class="result-line">
      <p aria-live="polite">显示 <span id="result-count">${archives.length}</span> / ${archives.length} 条</p>
      <button class="clear-button" id="clear-filters" type="button" hidden>清除筛选</button>
    </div>
    <noscript>
      <p class="notice">当前未启用脚本：检索和分类筛选不可用，全部档案仍直接列在下方。</p>
    </noscript>
  </section>

  <section class="wrap archive-list-section" aria-label="档案列表">
    <ol class="ledger ledger--index" id="archive-ledger">
      ${rows}
    </ol>
    <div class="empty-state" id="archive-empty" hidden>
      <p class="mono">NO MATCH</p>
      <p>没有符合条件的档案。请更换关键词或分类。</p>
    </div>
  </section>`;

  return layout({
    config,
    title: '档案索引',
    description: `${config.name}的全部公开档案索引，共 ${archives.length} 条。支持按编号、标题、分类和摘要检索。`,
    pathName: 'archives/index.html',
    prefix: '../',
    current: 'archives',
    body,
    bodyClass: 'archive-index',
    dataPage: 'archives',
  });
}

function tocMarkup(headings) {
  const entries = headings.filter((heading) => heading.level === 2 || heading.level === 3);
  if (entries.length === 0) return '';

  const list = entries
    .map(
      (heading) =>
        `<li class="toc-item toc-item--h${heading.level}"><a href="#${escapeHtml(heading.id)}">${escapeHtml(heading.text)}</a></li>`,
    )
    .join('');
  return `
    <nav class="toc" aria-label="本卷目录">
      <p class="aside-label mono">CONTENTS</p>
      <ol class="toc-list">${list}</ol>
    </nav>`;
}

function pagerMarkup(prefix, prev, next) {
  if (!prev && !next) return '';
  const prevLink = prev
    ? `<a class="pager-link pager-link--prev" href="${prefix}archives/${prev.slug}.html" rel="prev">
        <span class="pager-direction mono">← PREVIOUS</span>
        <span class="pager-code mono">${escapeHtml(prev.code)}</span>
        <span class="pager-title">${escapeHtml(prev.title)}</span>
      </a>`
    : '<span class="pager-spacer" aria-hidden="true"></span>';
  const nextLink = next
    ? `<a class="pager-link pager-link--next" href="${prefix}archives/${next.slug}.html" rel="next">
        <span class="pager-direction mono">NEXT →</span>
        <span class="pager-code mono">${escapeHtml(next.code)}</span>
        <span class="pager-title">${escapeHtml(next.title)}</span>
      </a>`
    : '<span class="pager-spacer" aria-hidden="true"></span>';
  return `
  <nav class="wrap record-pager" aria-label="相邻档案">
    ${prevLink}
    ${nextLink}
  </nav>`;
}

export function archivePage({ config, archive, html, headings, imageUrl, prev, next }) {
  const prefix = '../';
  const figure = imageUrl
    ? `
    <figure class="record-figure">
      <img src="${escapeHtml(imageUrl)}" alt="${escapeHtml(archive.imageAlt || `${archive.title}配图`)}" decoding="async">
      <figcaption>
        <span class="figure-index mono">FIG. 01</span>
        <span>${escapeHtml(archive.imageAlt || `${archive.title}配图`)}</span>
      </figcaption>
    </figure>`
    : '';
  const alert = archive.alert
    ? `
    <aside class="alert-mark" aria-label="异常警示">
      <span class="alert-key mono">ALERT</span>
      <span>${escapeHtml(archive.alert)}</span>
    </aside>`
    : '';
  const summary = archive.summary
    ? `<p class="record-summary">${escapeHtml(archive.summary)}</p>`
    : '';
  const classification = archive.classification
    ? `<div class="meta-cell"><dt>档案等级</dt><dd>${escapeHtml(archive.classification)}</dd></div>`
    : '';
  const updated = archive.updated
    ? `<div class="meta-cell"><dt>修订日期</dt><dd class="mono">${escapeHtml(archive.updated)}</dd></div>`
    : '';
  const source = archive.source
    ? `<p class="record-source"><span class="source-label">来源备注</span>${escapeHtml(archive.source)}</p>`
    : '';
  const toc = tocMarkup(headings);

  const body = `
  <article class="record">
    <header class="wrap record-head">
      <nav class="breadcrumb" aria-label="面包屑">
        <a href="${prefix}index.html">首页</a>
        <span aria-hidden="true">/</span>
        <a href="index.html">档案索引</a>
        <span aria-hidden="true">/</span>
        <span aria-current="page" class="mono">${escapeHtml(archive.code)}</span>
      </nav>
      <div class="record-topline">
        <span class="mono">ARCHIVE / ${escapeHtml(archive.category)}</span>
        ${statusLabel(archive.status)}
      </div>
      ${alert}
      <h1 class="record-title">${escapeHtml(archive.title)}</h1>
      ${summary}
      <dl class="record-meta">
        <div class="meta-cell meta-cell--code"><dt>编号</dt><dd class="mono">${escapeHtml(archive.code)}</dd></div>
        <div class="meta-cell"><dt>分类</dt><dd>${escapeHtml(archive.category)}</dd></div>
        ${classification}
        <div class="meta-cell"><dt>状态</dt><dd>${escapeHtml(archive.status)}</dd></div>
        ${updated}
      </dl>
      ${figure}
    </header>

    <div class="wrap record-layout">
      <div class="record-body">
        <div class="prose">
${html}
        </div>
        <footer class="record-end">
          ${source}
          <div class="record-end-links">
            <a class="text-link" href="index.html"><span aria-hidden="true">←</span> 返回档案索引</a>
            <span class="record-file mono">SRC / content/${escapeHtml(archive.slug)}.md</span>
          </div>
        </footer>
      </div>
      <aside class="record-aside" aria-label="卷宗辅助信息">
        ${toc}
        <div class="aside-block">
          <p class="aside-label mono">RECORD</p>
          <p><span class="mono">${escapeHtml(archive.code)}</span><br>${escapeHtml(archive.category)} / ${escapeHtml(archive.status)}</p>
        </div>
      </aside>
    </div>

    ${pagerMarkup(prefix, prev, next)}
  </article>`;

  return layout({
    config,
    title: `${archive.code} · ${archive.title}`,
    description: archive.summary || `${archive.code} ${archive.title}｜${config.name}`,
    pathName: `archives/${archive.slug}.html`,
    prefix,
    current: 'archives',
    body,
    bodyClass: 'record-page',
    dataPage: 'archive',
    ogType: 'article',
  });
}

export function aboutPage({ config }) {
  const repoUrl = `https://github.com/${config.repo}`;
  const body = `
  <section class="wrap page-head page-head--about">
    <div class="page-topline">
      <span class="mono">SPN // COLOPHON</span>
      <span class="mono">READ ME FIRST</span>
    </div>
    <h1>阅览说明</h1>
    <p class="page-lede">一份公开的个人档案，一套简单的编录规则。</p>
  </section>

  <div class="wrap about-grid">
    <section class="about-card">
      <p class="eyebrow mono">01 / OPEN ACCESS</p>
      <h2>直接打开，就是全部。</h2>
      <p>这里没有访客账户，也没有付费墙。首页、档案索引、单篇档案与本页对所有人开放；页面不加载统计脚本，不写入跟踪 Cookie，也不要求任何登录。</p>
    </section>
    <section class="about-card">
      <p class="eyebrow mono">02 / SINGLE SOURCE</p>
      <h2>每一条记录，都从一个 Markdown 文件出发。</h2>
      <p>每篇档案是 <code>content/</code> 下的一个 <code>.md</code> 文件。编号、标题、分类、状态、可选档案等级与配图保存在 YAML frontmatter 中；首页、索引、相邻卷宗与站点地图均由构建脚本从同一内容源生成。</p>
    </section>
    <section class="about-card">
      <p class="eyebrow mono">03 / EDITORIAL RULE</p>
      <h2>保留歧义，不替作者定稿。</h2>
      <p>示例档案据工作区内的整理稿转写。用户原设、助手补写与待定草案分层处理；存在冲突的编号或版本在正文中注明，不擅自合并。这里记录的是虚构设定，不代表任何现实机构、人物或事件。</p>
    </section>
    <section class="about-card">
      <p class="eyebrow mono">04 / PUBLISHING</p>
      <h2>表单保存，Git 提交，自动重建。</h2>
      <p>作者通过 Sveltia CMS 表单编辑档案；保存会向 GitHub 仓库提交一次 commit，随后 GitHub Actions 重新生成静态产物。访客访问的始终只是 HTML、CSS、JavaScript 与图片，没有数据库，也没有服务端运行时。</p>
    </section>
  </div>

  <section class="wrap about-note" aria-label="站点边界">
    <div>
      <p class="eyebrow mono">NOTE / 边界</p>
      <h2>SPN 是个人虚构设定企划的档案终端。</h2>
      <p>它与 SCP 基金会及其衍生社区没有隶属关系，也不自称其官方版本。风格上的克制与档案感，是对一种阅读形式的借用；所有条目、人物和规则均属于个人创作或整理。</p>
    </div>
    <div class="about-actions">
      <a class="button" href="archives/index.html">翻阅档案索引 <span aria-hidden="true">→</span></a>
      <a class="button button--quiet" href="admin/index.html">维护入口</a>
    </div>
  </section>

  <section class="wrap about-meta" aria-label="站点资料">
    <dl class="about-meta-list">
      <div><dt>内容目录</dt><dd class="mono">content/*.md</dd></div>
      <div><dt>配图目录</dt><dd class="mono">public/uploads/</dd></div>
      <div><dt>构建方式</dt><dd>Node.js 静态生成</dd></div>
      <div><dt>托管目标</dt><dd>GitHub Pages</dd></div>
    </dl>
    <a class="text-link" href="${escapeHtml(repoUrl)}" target="_blank" rel="noopener noreferrer">查看 GitHub 仓库 <span aria-hidden="true">↗</span></a>
  </section>`;

  return layout({
    config,
    title: '阅览说明',
    description: `关于 ${config.name} 的阅览方式、编录规则、内容来源与更新机制。`,
    pathName: 'about.html',
    current: 'about',
    body,
    bodyClass: 'about-page',
    dataPage: 'about',
  });
}

export function notFoundPage({ config }) {
  const home = new URL('index.html', config.siteUrl).href;
  const css = new URL('assets/css/site.css', config.siteUrl).href;
  const favicon = new URL('assets/favicon.svg', config.siteUrl).href;
  return `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="robots" content="noindex">
  <title>404 — ${escapeHtml(config.name)}</title>
  <link rel="icon" href="${escapeHtml(favicon)}" type="image/svg+xml">
  <link rel="stylesheet" href="${escapeHtml(css)}">
</head>
<body class="page not-found-page" data-page="404">
  <main id="main" class="wrap not-found">
    <p class="mono">SPN://ERROR/404</p>
    <h1>此卷不在档案库中。</h1>
    <p>链接可能已经失效，或这条记录从未被收录。</p>
    <p><a class="button" href="${escapeHtml(home)}">返回档案终端 <span aria-hidden="true">→</span></a></p>
  </main>
</body>
</html>
`;
}
