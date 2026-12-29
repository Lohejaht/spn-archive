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

function homeDocument({ config, title = '', description, body }) {
  const fullTitle = title ? `${title} — ${config.name}` : `${config.name} · ${config.tagline}`;
  const canonical = new URL('index.html', config.siteUrl).href;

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
  <link rel="icon" href="assets/favicon.svg" type="image/svg+xml">
  <link rel="stylesheet" href="assets/css/site.css">
  <link rel="stylesheet" href="assets/css/home.css">
  <meta property="og:type" content="website">
  <meta property="og:locale" content="zh_CN">
  <meta property="og:site_name" content="${escapeHtml(config.name)}">
  <meta property="og:title" content="${escapeHtml(fullTitle)}">
  <meta property="og:description" content="${escapeHtml(description)}">
  <meta property="og:url" content="${escapeHtml(canonical)}">
</head>
<body class="page home-dossier" data-page="home">
  <a class="skip-link" href="#main">跳到主要内容</a>
${body}
  <script src="assets/js/home.js" defer></script>
</body>
</html>
`;
}

function homeBulletin({ number, tag, title, text, href, action, arrow = '↗', pinned = false }) {
  return `
      <li class="hd-bulletin${pinned ? ' hd-bulletin--pinned' : ''}">
        <article class="hd-bulletin__sheet">
          <p class="hd-bulletin__meta mono">
            <span class="hd-bulletin__no">BULLETIN / ${padCount(number)}</span>
            <span class="hd-bulletin__tag">${escapeHtml(tag)}</span>
          </p>
          <h3 class="hd-bulletin__title">${escapeHtml(title)}</h3>
          <p class="hd-bulletin__text">${escapeHtml(text)}</p>
          <a class="hd-bulletin__link" href="${escapeHtml(href)}">${escapeHtml(action)}<span class="hd-bulletin__arrow" aria-hidden="true">${arrow}</span></a>
        </article>
      </li>`;
}

function homeRecord(archive) {
  const searchText = [
    archive.code,
    archive.title,
    archive.summary,
    archive.category,
    archive.status,
    archive.classification,
    archive.alert,
  ].join(' ');
  const alert = archive.alert
    ? `<span class="hd-record__alert" title="${escapeHtml(archive.alert)}"><span aria-hidden="true">!</span><span class="visually-hidden">异常警示</span></span>`
    : '';

  return `
        <li class="hd-record" data-category="${escapeHtml(archive.category)}" data-status="${escapeHtml(archive.status)}" data-search="${escapeHtml(normalizeForSearch(searchText))}">
          <a class="hd-record__link" href="archives/${archive.slug}.html">
            <span class="hd-record__code mono">${escapeHtml(archive.code)}${alert}</span>
            <span class="hd-record__main">
              <span class="hd-record__title">${escapeHtml(archive.title)}</span>
              ${archive.summary ? `<span class="hd-record__summary">${escapeHtml(archive.summary)}</span>` : ''}
            </span>
            <span class="hd-record__category">${escapeHtml(archive.category)}</span>
            ${statusLabel(archive.status)}
            <span class="hd-record__arrow" aria-hidden="true">↗</span>
          </a>
        </li>`;
}

export function homePage({ config, archives }) {
  const usedCategories = config.categories.filter((category) =>
    archives.some((archive) => archive.category === category),
  );
  const usedStatuses = config.statuses.filter((status) =>
    archives.some((archive) => archive.status === status),
  );
  const total = archives.length;
  const totalLabel = padCount(total);
  const categoryTotal = padCount(usedCategories.length);
  const latestUpdated = archives.reduce(
    (latest, archive) => (archive.updated > latest ? archive.updated : latest),
    '',
  );
  const updatedLabel = latestUpdated ? latestUpdated.replaceAll('-', '.') : '—';
  const year = new Date().getFullYear();
  const categoryButton = (value, label, count) => `
            <button class="hd-filter" type="button" data-filter-group="category" data-filter-value="${escapeHtml(value)}" data-filter-label="${escapeHtml(label)}" aria-pressed="${value === 'all'}" aria-label="${escapeHtml(label)}，${count} 条">
              ${escapeHtml(label)}<span class="hd-filter__count mono" aria-hidden="true">${padCount(count)}</span>
            </button>`;
  const statusButton = (value, label, count) => `
            <button class="hd-filter" type="button" data-filter-group="status" data-filter-value="${escapeHtml(value)}" data-filter-label="${escapeHtml(label)}" aria-pressed="${value === 'all'}" aria-label="${escapeHtml(label)}，${count} 条">
              ${escapeHtml(label)}<span class="hd-filter__count mono" aria-hidden="true">${padCount(count)}</span>
            </button>`;
  const categoryButtons = usedCategories
    .map((category) =>
      categoryButton(
        category,
        category,
        archives.filter((archive) => archive.category === category).length,
      ),
    )
    .join('');
  const statusButtons = usedStatuses
    .map((status) =>
      statusButton(
        status,
        status,
        archives.filter((archive) => archive.status === status).length,
      ),
    )
    .join('');
  const rows = archives.map(homeRecord).join('');
  const emptyLinks = `<a href="admin/">/admin</a>`;
  const guideSourceLink = (slug, label) => {
    if (archives.some((archive) => archive.slug === slug)) {
      return `<a class="hd-route__link" href="archives/${slug}.html">${escapeHtml(label)}<span aria-hidden="true">↗</span></a>`;
    }
    return `<span class="hd-route__link hd-route__link--missing" title="关联档案已移除或暂未收录">${escapeHtml(label)}<span aria-hidden="true">—</span></span>`;
  };
  const archiveBulletinText =
    total > 0
      ? `本轮共收录 ${total} 份公开卷宗、${usedCategories.length} 个分类；最近校订日期为 ${updatedLabel}。`
      : '目前暂无公开卷宗；新收录的档案会在这里更新。';
  const bulletins = [
    {
      number: 1,
      tag: '置顶',
      title: '公开阅览须知',
      text: '访客无需账户即可阅览全部公开卷宗。本站没有登录入口，管理入口仅 /admin。',
      href: 'about.html',
      action: '查看阅览说明',
    },
    {
      number: 2,
      tag: '校订',
      title: total > 0 ? '本轮校订已归档' : '等待首份卷宗',
      text: archiveBulletinText,
      href: 'archives/index.html',
      action: total > 0 ? '查阅全部档案' : '前往档案列表',
    },
    {
      number: 3,
      tag: '指引',
      title: '超凡之路：阅读指引',
      text: '三条路线，从真我觉醒、尊名演进，到神位与神权。',
      href: '#hd-guides',
      action: '前往超凡之路',
      arrow: '↓',
    },
  ]
    .map((bulletin) => homeBulletin({ ...bulletin, pinned: bulletin.number === 1 }))
    .join('');

  const body = `
  <div class="hd-statusbar">
    <div class="wrap hd-statusbar__inner">
      <p class="hd-statusbar__identity mono">
        <span class="hd-statusbar__mark">${escapeHtml(config.wordmark)}</span>
        <span class="hd-statusbar__slash" aria-hidden="true">/</span>
        <span class="hd-statusbar__type">档案终端</span>
        <span class="hd-statusbar__slash hd-statusbar__slash--wide" aria-hidden="true">/</span>
        <span class="hd-statusbar__descriptor">PERSONAL ARCHIVE</span>
      </p>
      <p class="hd-statusbar__state mono">
        <span class="hd-statusbar__wide">SECURE <span aria-hidden="true">•</span> RECORD <span aria-hidden="true">•</span> PERSONAL</span>
        <span class="hd-statusbar__short">SECURE <span aria-hidden="true">•</span> PERSONAL</span>
      </p>
    </div>
  </div>

  <header class="hd-header">
    <div class="wrap hd-header__inner">
      <a class="brand" href="index.html" aria-label="${escapeHtml(config.name)} 首页">
        <span class="brand-mark">${escapeHtml(config.wordmark)}</span>
        <span class="brand-divider" aria-hidden="true"></span>
        <span class="brand-name">档案终端</span>
      </a>
      <nav class="hd-nav" aria-label="主导航">
        <a href="index.html" aria-current="page">首页</a>
        <a href="archives/index.html">档案列表</a>
        <a href="about.html">关于 / 说明</a>
      </nav>
    </div>
  </header>

  <main id="main">
    <section class="hd-hero" aria-labelledby="hd-hero-title">
      <div class="wrap hd-hero__inner">
        <div class="hd-hero__meta mono">
          <span>PERSONAL ANOMALY ARCHIVE</span>
          <span>VOL. 01 / PUBLIC FILE</span>
        </div>
        <div class="hd-hero__grid">
          <div class="hd-hero__lead">
            <h1 class="hd-hero__title" id="hd-hero-title">
              <span class="hd-hero__word">${escapeHtml(config.wordmark)}</span>
              <span class="hd-hero__name">档案终端</span>
            </h1>
            <p class="hd-hero__subtitle">个人异常档案记录<span class="hd-hero__slash" aria-hidden="true">/</span>仅限自用，访客只读。</p>
            <p class="hd-hero__tagline">${escapeHtml(config.tagline)}</p>
          </div>
          <aside class="hd-readout" aria-label="终端只读摘要">
            <p class="hd-readout__head mono"><span class="hd-readout__signal" aria-hidden="true"></span>ARCHIVE STATUS: ONLINE</p>
            <dl class="hd-readout__stats">
              <div class="hd-readout__row">
                <dt>公开卷宗</dt>
                <dd class="mono">${totalLabel}</dd>
              </div>
              <div class="hd-readout__row">
                <dt>收录分类</dt>
                <dd class="mono">${categoryTotal}</dd>
              </div>
              <div class="hd-readout__row">
                <dt>最近校订</dt>
                <dd class="hd-readout__date mono">${updatedLabel}</dd>
              </div>
            </dl>
            <p class="hd-readout__foot mono"><span>PUBLIC READ</span><span>SPN / 01</span></p>
          </aside>
        </div>
        <div class="hd-hero__foot">
          <p class="mono"><span class="hd-hero__status-mark" aria-hidden="true"></span>PUBLIC TERMINAL / 访客只读</p>
          <a class="hd-hero__jump" href="#hd-index">进入分类检索 <span aria-hidden="true">↓</span></a>
        </div>
      </div>
    </section>

    <section class="hd-board" aria-labelledby="hd-board-title">
      <div class="wrap">
        <header class="hd-section__head">
          <div>
            <p class="hd-kicker mono"><span class="hd-kicker__no">01</span><span aria-hidden="true">/</span> 公告板 <span class="hd-kicker__en">BULLETIN BOARD</span></p>
            <h2 class="hd-section__title" id="hd-board-title">档案公告板</h2>
          </div>
          <p class="hd-section__aside">站内动态、阅览须知与编录进度。</p>
        </header>
        <ol class="hd-bulletins" aria-label="站内公告">
          ${bulletins}
        </ol>
      </div>
    </section>

    <section class="hd-index" id="hd-index" aria-labelledby="hd-index-title">
      <div class="wrap">
        <header class="hd-section__head">
          <div>
            <p class="hd-kicker mono"><span class="hd-kicker__no">02</span><span aria-hidden="true">/</span> 分类检索 <span class="hd-kicker__en">ARCHIVE INDEX</span></p>
            <h2 class="hd-section__title" id="hd-index-title">检索档案</h2>
          </div>
          <p class="hd-section__aside">全部公开卷宗，按编录顺序陈列。<br>可按分类、状态或关键词筛选。</p>
        </header>

        <div class="hd-tools">
          <div class="hd-query">
            <label class="hd-query__label mono" for="hd-search">关键词 / KEYWORD</label>
            <div class="hd-query__control">
              <span class="hd-query__prompt mono" aria-hidden="true">›</span>
              <input class="hd-query__input" id="hd-search" name="q" type="search" placeholder="编号、标题或摘要" autocomplete="off" spellcheck="false"${total === 0 ? ' disabled' : ''}>
            </div>
          </div>
          <div class="hd-result">
            <p class="hd-result__count" aria-live="polite">显示 <strong class="mono" id="hd-result-count">${total}</strong> <span aria-hidden="true">/</span><span class="visually-hidden"> 共 </span>${total} 条</p>
            <button class="hd-reset" id="hd-reset" type="button" hidden>重置条件</button>
          </div>
        </div>

        <div class="hd-filters">
          <div class="hd-filter-row" role="group" aria-labelledby="hd-filter-category-label">
            <p class="hd-filter-row__label mono" id="hd-filter-category-label">分类 / CATEGORY</p>
            <div class="hd-filter-options">
              ${categoryButton('all', '全部分类', total)}${categoryButtons}
            </div>
          </div>
          <div class="hd-filter-row" role="group" aria-labelledby="hd-filter-status-label">
            <p class="hd-filter-row__label mono" id="hd-filter-status-label">状态 / STATUS</p>
            <div class="hd-filter-options">
              ${statusButton('all', '全部状态', total)}${statusButtons}
            </div>
          </div>
        </div>

        <noscript>
          <p class="hd-noscript">当前未启用脚本：分类、状态与关键词筛选不可用，全部档案仍列在下方。</p>
        </noscript>

        <ol class="hd-ledger" id="hd-ledger" aria-label="全部公开档案">
          ${rows}
        </ol>
        <div class="hd-empty" id="hd-empty" role="status"${total > 0 ? ' hidden' : ''}>
          <p class="hd-empty__code mono" id="hd-empty-code">ARCHIVE EMPTY // 00</p>
          <p class="hd-empty__text" id="hd-empty-default">暂无档案，请通过 ${emptyLinks} 新建。</p>
          <p class="hd-empty__text" id="hd-empty-filter" hidden>没有符合当前筛选条件的档案。请调整关键词，或重置条件。</p>
        </div>
      </div>
    </section>

    <section class="hd-guides" id="hd-guides" aria-labelledby="hd-guides-title">
      <div class="wrap">
        <header class="hd-section__head">
          <div>
            <p class="hd-kicker mono"><span class="hd-kicker__no">03</span><span aria-hidden="true">/</span> 超凡之路 <span class="hd-kicker__en">ASCENSION GUIDE</span></p>
            <h2 class="hd-section__title" id="hd-guides-title">超凡之路</h2>
          </div>
          <p class="hd-section__aside">从第一职权到八阶神位。<br>三条阅读路线，按图索骥。</p>
        </header>

        <ol class="hd-routes">
          <li class="hd-route">
            <article class="hd-route__card">
              <header class="hd-route__head">
                <span class="hd-route__no mono">路线 01</span>
                <span class="hd-route__level mono">入门 / START HERE</span>
              </header>
              <h3 class="hd-route__title">从「真我」开始</h3>
              <p class="hd-route__text">所有超自然力量都来自真我。心灵中的另一个「自我」最初没有用处；觉醒第一职权后，它才蜕变为真我，并获得尊名。</p>
              <dl class="hd-route__facts">
                <div>
                  <dt class="mono">起点</dt>
                  <dd>觉醒第一职权，自我蜕变为真我</dd>
                </div>
                <div>
                  <dt class="mono">读档</dt>
                  <dd>人物编号末位对应生命阶层</dd>
                </div>
              </dl>
              <footer class="hd-route__source">
                <span class="hd-route__source-label mono">入门必读</span>
                ${guideSourceLink('spn-rule-01-world', 'SPN-R-01 · 世界观总纲')}
              </footer>
            </article>
          </li>

          <li class="hd-route">
            <article class="hd-route__card">
              <header class="hd-route__head">
                <span class="hd-route__no mono">路线 02</span>
                <span class="hd-route__level mono">进阶 / TRACE THE NAME</span>
              </header>
              <h3 class="hd-route__title">尊名会随形态而变</h3>
              <p class="hd-route__text">真我尊名不是固定称号。以「湛蓝告死者」江夜为例，档案记录了这样一条尊名演进链：</p>
              <div class="hd-lineage">
                <p class="hd-lineage__label mono">CASE FILE / GOC-1079-5 · 真我谱系</p>
                <ol class="hd-lineage__track" aria-label="江夜的真我谱系">
                  <li>幻影刺客</li>
                  <li>死神幻影</li>
                  <li>虚幻死神</li>
                  <li>湛蓝告死者</li>
                </ol>
              </div>
              <footer class="hd-route__source">
                <span class="hd-route__source-label mono">案例卷宗</span>
                ${guideSourceLink('goc-1079-5-jiangye', 'GOC-1079-5 · 湛蓝告死者')}
              </footer>
            </article>
          </li>

          <li class="hd-route">
            <article class="hd-route__card">
              <header class="hd-route__head">
                <span class="hd-route__no mono">路线 03</span>
                <span class="hd-route__level mono">终局 / ENDGAME</span>
              </header>
              <h3 class="hd-route__title">成神，先看神位</h3>
              <p class="hd-route__text">八阶为真正的神明，当前只有十位。想成神的超凡生物，必须先将一位神明从神座上拉下来；登入八阶时，所持职权会蜕变为神权。</p>
              <dl class="hd-route__facts">
                <div>
                  <dt class="mono">神位</dt>
                  <dd>八阶为神明，当前仅十位</dd>
                </div>
                <div>
                  <dt class="mono">门槛</dt>
                  <dd>先将一位现任神明拉下神座</dd>
                </div>
                <div>
                  <dt class="mono">神权</dt>
                  <dd>登入八阶时，所持职权蜕变为神权</dd>
                </div>
              </dl>
              <footer class="hd-route__source">
                <span class="hd-route__source-label mono">规则原文</span>
                ${guideSourceLink('spn-rule-02-pantheon', 'SPN-R-02 · 神谱、神位与上古律法')}
              </footer>
            </article>
          </li>
        </ol>

        <p class="hd-guides__foot"><span class="mono" aria-hidden="true">//</span> 以上为阅读路线，不新增设定；规则原文以关联卷宗为准。</p>
      </div>
    </section>

    <section class="hd-notice" aria-labelledby="hd-notice-title">
      <div class="wrap hd-notice__inner">
        <div class="hd-notice__mark mono" aria-hidden="true">!</div>
        <div class="hd-notice__copy">
          <p class="hd-kicker mono"><span class="hd-kicker__no">04</span><span aria-hidden="true">/</span> 公告与说明 <span class="hd-kicker__en">NOTICE</span></p>
          <h2 class="hd-notice__title" id="hd-notice-title">个人记录，仅限自用。</h2>
          <p>本站为个人记录自用，访客只读；管理入口仅 <a class="hd-notice__admin" href="admin/">/admin</a>。站内条目均为个人虚构设定，与任何现实机构、事件或人物无关。</p>
        </div>
      </div>
    </section>
  </main>

  <footer class="hd-footer">
    <div class="wrap hd-footer__main">
      <div class="hd-footer__brand">
        <a class="hd-footer__logo" href="index.html" aria-label="${escapeHtml(config.name)} 首页">
          <span class="hd-footer__wordmark">${escapeHtml(config.wordmark)}</span>
          <span class="hd-footer__name">档案终端</span>
        </a>
        <p>${escapeHtml(config.tagline)}</p>
      </div>
      <div class="hd-footer__col">
        <p class="hd-footer__label mono">SITEMAP / 导航</p>
        <a href="archives/index.html">档案列表</a>
        <a href="about.html">关于 / 说明</a>
      </div>
      <div class="hd-footer__col">
        <p class="hd-footer__label mono">ARCHIVE / 说明</p>
        <p>个人虚构档案库</p>
        <p>公开阅览 · 访客只读</p>
      </div>
    </div>
    <div class="wrap hd-footer__base">
      <p>© ${year} ${escapeHtml(config.name)}。本站为个人虚构设定记录，非现实机构官方档案。</p>
      <p class="hd-footer__admin"><a href="admin/">管理入口 <span class="mono">/admin</span></a></p>
    </div>
  </footer>`;

  return homeDocument({
    config,
    description: `${config.tagline} ${config.description}`,
    body,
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
