import assert from 'node:assert/strict';
import { mkdtemp, readFile, readdir, rm, stat } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import * as yaml from 'js-yaml';

import {
  ArchiveError,
  loadArchives,
  loadSiteConfig,
  parseArchive,
} from '../scripts/lib/content.mjs';
import { renderMarkdown } from '../scripts/lib/render.mjs';
import {
  HomeContentError,
  loadHomeContent,
  parseHomeBulletin,
  parseHomeGuide,
} from '../scripts/lib/home-content.mjs';
import { buildCmsConfig, buildSite, DEFAULT_ROOT } from '../scripts/build.mjs';
import { homePage } from '../scripts/templates.mjs';

const PROJECT = DEFAULT_ROOT;
const PUBLIC_DIR = path.join(PROJECT, 'public');

async function exists(filePath) {
  try {
    await stat(filePath);
    return true;
  } catch {
    return false;
  }
}

test('site config points at the SPN project with expected metadata', async () => {
  const config = await loadSiteConfig(PROJECT);
  assert.equal(config.repo, 'Lohejaht/spn-archive');
  assert.equal(config.siteUrl, 'https://lohejaht.github.io/spn-archive/');
  assert.equal(config.basePath, '/spn-archive/');
  assert.ok(config.categories.includes('人物档案'));
  assert.ok(config.statuses.includes('已归档'));
});

test('content directory is the single source of truth for all archive pages', async () => {
  const config = await loadSiteConfig(PROJECT);
  const archives = await loadArchives(PROJECT, config);
  const files = (await readdir(path.join(PROJECT, 'content'))).filter((name) => name.endsWith('.md'));

  // 档案会由管理员在 Sveltia CMS 中正常增删改，因此这里只验证派生不变量，
  // 不固定条目数量、首条档案或具体字段值。
  assert.equal(archives.length, files.length);
  assert.equal(new Set(archives.map((archive) => archive.code)).size, archives.length);
  assert.equal(new Set(archives.map((archive) => archive.slug)).size, archives.length);
  for (let index = 1; index < archives.length; index += 1) {
    const previous = archives[index - 1];
    const current = archives[index];
    const comparison =
      previous.order - current.order ||
      previous.code.localeCompare(current.code, 'en', { numeric: true });
    assert.ok(comparison < 0, `档案应按排序值与编号升序排列：${previous.slug} → ${current.slug}`);
  }
});

test('homepage keeps a guide card readable when its cited archive is removed in CMS', async () => {
  const config = await loadSiteConfig(PROJECT);
  const archives = await loadArchives(PROJECT, config);
  const cited = { ...archives[0] };
  const guides = [
    {
      slug: 'test-guide',
      file: 'test-guide.md',
      sourcePath: 'content/home/guides/test-guide.md',
      title: '测试路线仍可阅读',
      level: '测试 / TEST',
      text: '关联档案移除后，路线说明和标题应继续显示。',
      facts: [],
      traceLabel: '',
      trace: [],
      sourceLabel: '关联档案',
      sourceArchive: cited.slug,
      sourceTitle: '已移除的引用',
      order: 10,
    },
  ];
  const withoutCitedArchive = archives.filter((archive) => archive.slug !== cited.slug);
  const home = homePage({
    config,
    archives: withoutCitedArchive,
    bulletins: [],
    guides,
    settings: {},
  });

  assert.ok(home.includes('测试路线仍可阅读'));
  assert.equal((home.match(/hd-route__link--missing/g) ?? []).length, 1);
  assert.ok(home.includes('已移除的引用'));
  assert.ok(!home.includes(`href="archives/${cited.slug}.html"`), '已删除的关联档案不应保留死链');
});

test('homepage renders editable bulletin and ascension-guide entries', async () => {
  const config = await loadSiteConfig(PROJECT);
  const archives = await loadArchives(PROJECT, config);
  const homeContent = await loadHomeContent(PROJECT);
  const home = homePage({ config, archives, ...homeContent });

  assert.deepEqual(Object.keys(homeContent.settings).sort(), [
    'bulletinAside',
    'bulletinKicker',
    'bulletinKickerEn',
    'bulletinTitle',
    'guidesAside',
    'guidesFootnote',
    'guidesKicker',
    'guidesKickerEn',
    'guidesTitle',
  ]);
  assert.equal((home.match(/<li class="hd-bulletin\b/g) ?? []).length, homeContent.bulletins.length);
  assert.equal((home.match(/<li class="hd-route\b/g) ?? []).length, homeContent.guides.length);
  for (const bulletin of homeContent.bulletins) {
    for (const value of [bulletin.title, bulletin.tag, bulletin.text, bulletin.action]) {
      if (value) assert.ok(home.includes(value), `公告板缺少内容：${value}`);
    }
    if (bulletin.href) assert.ok(home.includes(`href="${bulletin.href}"`));
  }
  for (const guide of homeContent.guides) {
    for (const value of [guide.title, guide.level, guide.text, guide.sourceLabel, ...guide.trace]) {
      if (value) assert.ok(home.includes(value), `超凡之路缺少内容：${value}`);
    }
    for (const fact of guide.facts) {
      assert.ok(home.includes(fact.label));
      assert.ok(home.includes(fact.value));
    }
  }

  const empty = homePage({
    config,
    archives: [],
    bulletins: [],
    guides: [],
    settings: {},
  });
  assert.ok(empty.includes('BULLETIN BOARD // EMPTY'));
  assert.ok(empty.includes('暂无公告，请通过'));
  assert.ok(empty.includes('ASCENSION GUIDE // EMPTY'));
  assert.ok(empty.includes('暂无攻略条目，请通过'));
});

test('home bulletin and guide editors reject invalid input and normalize optional blocks', () => {
  const markdown = (data) => `---\n${yaml.dump(data, { lineWidth: -1 }).trimEnd()}\n---\n\n正文\n`;
  const bulletinBase = { title: '测试公告', tag: '测试', text: '公告正文' };

  const linked = parseHomeBulletin(
    'linked-notice.md',
    markdown({ ...bulletinBase, action: '查看外部资料', link: 'https://example.com/guide', order: 5, pinned: true }),
  );
  assert.equal(linked.slug, 'linked-notice');
  assert.equal(linked.href, 'https://example.com/guide');
  assert.equal(linked.external, true);
  assert.equal(linked.order, 5);
  assert.equal(linked.pinned, true);

  const plain = parseHomeBulletin('plain-notice.md', markdown(bulletinBase));
  assert.equal(plain.href, '');
  assert.equal(plain.action, '');
  assert.equal(plain.order, 100);

  assert.throws(
    () => parseHomeBulletin('bad-notice.md', markdown({ ...bulletinBase, action: '没有链接' })),
    (error) => error instanceof HomeContentError && /action 与 link 必须同时填写/.test(error.message),
  );
  assert.throws(
    () => parseHomeBulletin('bad-notice.md', markdown({ ...bulletinBase, action: '危险', link: 'javascript:alert(1)' })),
    (error) => error instanceof HomeContentError && /只允许使用 http/.test(error.message),
  );
  assert.throws(
    () => parseHomeBulletin('bad-notice.md', markdown({ ...bulletinBase, action: '越界', link: '../private.html' })),
    (error) => error instanceof HomeContentError && /不能越出站点目录/.test(error.message),
  );
  assert.throws(
    () => parseHomeBulletin('bad-notice.md', markdown({ ...bulletinBase, unknown: true })),
    (error) => error instanceof HomeContentError && /未支持字段 unknown/.test(error.message),
  );

  const guide = parseHomeGuide(
    'test-route.md',
    markdown({
      title: '测试路线',
      level: '入门 / START',
      text: '路线正文',
      facts: [{ label: '要点', value: '内容' }],
      trace_label: '测试谱系',
      trace: '第一形态\n第二形态',
      source_label: '延伸阅读',
      source_archive: 'spn-rule-01-world',
      order: 7,
    }),
  );
  assert.deepEqual(guide.facts, [{ label: '要点', value: '内容' }]);
  assert.equal(guide.traceLabel, '测试谱系');
  assert.deepEqual(guide.trace, ['第一形态', '第二形态']);
  assert.equal(guide.sourceArchive, 'spn-rule-01-world');
  assert.equal(guide.order, 7);

  assert.throws(
    () =>
      parseHomeGuide(
        'bad-route.md',
        markdown({ title: '测试', level: '入门', text: '正文', facts: [{ label: '缺少内容' }] }),
      ),
    (error) => error instanceof HomeContentError && /缺少 value/.test(error.message),
  );
});

test('frontmatter validation rejects missing, unknown and unsafe metadata', async () => {
  const config = await loadSiteConfig(PROJECT);
  const base = {
    code: 'TEST-001',
    title: '写入测试',
    category: '站务档案',
    status: '已归档',
  };
  const text = (data, body = '正文') =>
    `---\n${yaml.dump(data, { lineWidth: -1 }).trimEnd()}\n---\n\n${body}\n`;

  const parsed = parseArchive('test-001.md', text(base), config);
  assert.equal(parsed.slug, 'test-001');
  assert.equal(parsed.order, 999);
  assert.equal(parsed.featured, false);

  assert.throws(
    () => parseArchive('test-001.md', text({ ...base, unknown_field: 'x' }), config),
    (error) => error instanceof ArchiveError && /未支持字段 unknown_field/.test(error.message),
  );
  assert.throws(
    () => parseArchive('test-001.md', text({ ...base, category: '不存在的分类' }), config),
    (error) => error instanceof ArchiveError && /不在 site.config.json/.test(error.message),
  );
  assert.throws(
    () => parseArchive('test-001.md', text({ ...base, title: '' }), config),
    (error) => error instanceof ArchiveError && /缺少必填字段 title/.test(error.message),
  );
  assert.throws(
    () => parseArchive('test-001.md', text({ ...base, updated: '2026/12/28' }), config),
    (error) => error instanceof ArchiveError && /YYYY-MM-DD/.test(error.message),
  );
  assert.throws(
    () => parseArchive('Test 001.md', text(base), config),
    (error) => error instanceof ArchiveError && /文件名只能使用/.test(error.message),
  );
  assert.throws(
    () => parseArchive('test-001.md', '# 没有 frontmatter', config),
    (error) => error instanceof ArchiveError && /缺少 YAML frontmatter/.test(error.message),
  );
});

test('Markdown renderer escapes raw HTML, blocks javascript links and wraps tables', () => {
  const html = renderMarkdown(
    [
      '# 标题',
      '',
      '<script>alert("xss")</script>',
      '',
      '[危险链接](javascript:alert(1))',
      '',
      '| 项目 | 内容 |',
      '| --- | --- |',
      '| 编号 | GOC-001 |',
      '',
      '| A | B | C |',
      '| --- | --- | --- |',
      '| 1 | 2 | 3 |',
    ].join('\n'),
  );

  assert.ok(!html.html.includes('<script>alert'));
  assert.ok(html.html.includes('&lt;script&gt;'));
  assert.ok(!html.html.includes('href="javascript:'));
  assert.ok(html.html.includes('table-block table-block--wide'));
  assert.ok(html.html.includes('data-cols="2"'));
  assert.ok(html.html.includes('data-cols="3"'));
  assert.ok(html.html.includes('class="table-hint"'));
  assert.equal(html.headings.length, 1);
  assert.equal(html.headings[0].id, '标题');

  const removedArchiveLink = renderMarkdown('[已移除的卷宗](archives/removed.md)', {
    rewriteLink: () => null,
  }).html;
  assert.ok(removedArchiveLink.includes('<span class="archive-link--missing"'));
  assert.ok(removedArchiveLink.includes('已移除的卷宗'));
  assert.ok(!removedArchiveLink.includes('href='));
});

test('Markdown heading IDs stay unique', () => {
  const { headings } = renderMarkdown('## 同名\n\n## 同名\n\n### 同名\n');
  assert.deepEqual(
    headings.map((heading) => heading.id),
    ['同名', '同名-2', '同名-3'],
  );
});

test('full static build produces linked, image-complete pages and a valid CMS config', async () => {
  const tmp = await mkdtemp(path.join(os.tmpdir(), 'spn-archive-test-'));
  const outDir = path.join(tmp, 'dist');
  try {
    const config = await loadSiteConfig(PROJECT);
    const archives = await loadArchives(PROJECT, config);
    const report = await buildSite({ rootDir: PROJECT, outDir, quiet: true });

    assert.equal(report.archives, archives.length);
    assert.ok(await exists(path.join(outDir, 'index.html')));
    assert.ok(await exists(path.join(outDir, 'archives', 'index.html')));
    assert.ok(await exists(path.join(outDir, 'about.html')));
    assert.ok(await exists(path.join(outDir, 'admin', 'index.html')));
    assert.ok(await exists(path.join(outDir, 'admin', 'vendor', 'sveltia-cms.js')));
    assert.ok(await exists(path.join(outDir, 'admin', 'config.yml')));
    assert.ok(await exists(path.join(outDir, '.nojekyll')));
    for (const entry of await readdir(path.join(PUBLIC_DIR, 'uploads'), { withFileTypes: true })) {
      if (entry.isFile()) {
        assert.ok(await exists(path.join(outDir, 'uploads', entry.name)), `静态附件未复制：${entry.name}`);
      }
    }

    const home = await readFile(path.join(outDir, 'index.html'), 'utf8');
    assert.ok(home.includes('SPN'));
    assert.ok(home.includes('收存不该被遗忘的记录。'));
    for (const heading of ['档案公告板', '检索档案', '超凡之路', '个人记录，仅限自用。']) {
      assert.ok(home.includes(heading), `首页缺少栏目：${heading}`);
    }
    assert.ok(!/sign in with|使用 GitHub 登录|登录后查看|管理员登录/i.test(home));
    assert.equal(
      (home.match(/<li class="hd-record"/g) ?? []).length,
      archives.length,
      '首页检索区应逐条列出当前全部公开档案',
    );
    for (const archive of archives) {
      assert.ok(
        home.includes(`href="archives/${archive.slug}.html"`),
        `首页应链接到档案 ${archive.slug}`,
      );
    }
    if (archives.length === 0) {
      assert.ok(home.includes('暂无档案，请通过'));
    }

    const index = await readFile(path.join(outDir, 'archives', 'index.html'), 'utf8');
    assert.ok(index.includes('id="archive-search"'));
    assert.ok(index.includes('data-filter="全部"') === false);
    assert.ok(index.includes('data-filter="all"'));
    for (const archive of archives) {
      assert.ok(index.includes(archive.code), `索引应包含 ${archive.code}`);
      assert.ok(index.includes(archive.title));
      assert.ok(index.includes(archive.status));
      assert.ok(await exists(path.join(outDir, 'archives', `${archive.slug}.html`)));
    }

    // 档案正文可由 CMS 编辑。这里检查模板结构与条件渲染，不绑定某一篇的文案。
    for (const archive of archives) {
      const article = await readFile(
        path.join(outDir, 'archives', `${archive.slug}.html`),
        'utf8',
      );
      assert.ok(article.includes('class="page record-page"'));
      assert.ok(article.includes('class="record-title"'));
      assert.ok(!article.includes(`href="${archive.slug}.md"`), '页面不应暴露 Markdown 源链接');
      if (archive.alert) {
        assert.ok(article.includes('class="alert-mark"'), `异常警示未渲染：${archive.slug}`);
      }
    }

    const css = await readFile(path.join(outDir, 'assets', 'css', 'site.css'), 'utf8');
    assert.ok(!/gradient\s*\(/i.test(css), '视觉规范要求不使用渐变');
    assert.ok(css.includes('#0c0c0c'));
    assert.ok(css.includes('#f4f4f4'));
    assert.ok(css.includes('#c80005'));
    assert.ok(css.includes('@media (max-width: 680px)'));

    // Every relative href/src in visitor-facing HTML must resolve inside dist/.
    const htmlFiles = (await readdir(outDir, { recursive: true }))
      .filter((name) => name.endsWith('.html') && !name.startsWith('admin'))
      .map((name) => path.join(outDir, name));
    for (const file of htmlFiles) {
      const markup = await readFile(file, 'utf8');
      for (const match of markup.matchAll(/(?:href|src)="([^"]+)"/g)) {
        const link = match[1];
        if (
          link.startsWith('#') ||
          /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(link) ||
          link.startsWith('{{')
        ) {
          continue;
        }
        const clean = decodeURIComponent(link.split(/[?#]/, 1)[0]);
        let target = path.resolve(path.dirname(file), clean);
        try {
          if ((await stat(target)).isDirectory()) target = path.join(target, 'index.html');
        } catch {
          // The assertion below reports the missing path.
        }
        assert.ok(
          await exists(target),
          `${path.relative(outDir, file)} → 本地链接不存在：${link}`,
        );
      }
    }

    const adminConfig = yaml.load(
      await readFile(path.join(outDir, 'admin', 'config.yml'), 'utf8'),
    );
    assert.equal(adminConfig.backend.name, 'github');
    assert.equal(adminConfig.backend.repo, config.repo);
    assert.equal(adminConfig.backend.branch, config.branch);
    assert.deepEqual(adminConfig.backend.auth_methods, ['token']);
    assert.equal(adminConfig.backend.base_url, undefined);
    assert.equal(adminConfig.site_url, config.siteUrl);
    assert.equal(adminConfig.media_folder, 'public/uploads');
    assert.equal(adminConfig.public_folder, '/spn-archive/uploads');
    const collection = adminConfig.collections[0];
    assert.equal(collection.folder, 'content');
    assert.equal(collection.extension, 'md');
    assert.equal(collection.identifier_field, 'code');
    assert.equal(collection.preview_path, 'spn-archive/archives/{{slug}}.html');
    const fieldNames = collection.fields.map((field) => field.name);
    for (const required of [
      'code',
      'title',
      'category',
      'status',
      'classification',
      'image',
      'body',
    ]) {
      assert.ok(fieldNames.includes(required), `CMS 字段缺少 ${required}`);
    }
    assert.equal(collection.fields.find((field) => field.name === 'body').widget, 'markdown');
    assert.equal(collection.create, true);
    assert.equal(collection.delete, true);

    assert.deepEqual(
      adminConfig.collections.map((item) => item.name),
      ['archives', 'home-settings', 'home-bulletins', 'home-guides'],
    );
    const homeSettings = adminConfig.collections.find((item) => item.name === 'home-settings');
    assert.equal(homeSettings.files[0].file, 'content/home/settings.json');
    assert.ok(homeSettings.files[0].fields.some((field) => field.name === 'bulletinTitle'));
    assert.ok(homeSettings.files[0].fields.some((field) => field.name === 'guidesFootnote'));

    const bulletins = adminConfig.collections.find((item) => item.name === 'home-bulletins');
    assert.equal(bulletins.folder, 'content/home/bulletins');
    assert.equal(bulletins.format, 'frontmatter');
    assert.equal(bulletins.identifier_field, 'title');
    assert.ok(bulletins.fields.some((field) => field.name === 'title' && field.required !== false));
    assert.equal(bulletins.fields.find((field) => field.name === 'link').required, false);
    assert.equal(bulletins.fields.find((field) => field.name === 'order').default, 100);

    const guides = adminConfig.collections.find((item) => item.name === 'home-guides');
    assert.equal(guides.folder, 'content/home/guides');
    assert.equal(guides.create, true);
    assert.equal(guides.delete, true);
    assert.equal(guides.fields.find((field) => field.name === 'facts').widget, 'list');
    const sourceField = guides.fields.find((field) => field.name === 'source_archive');
    assert.equal(sourceField.widget, 'select');
    assert.equal(sourceField.required, false);
    assert.deepEqual(
      sourceField.options.map((option) => option.value).sort(),
      archives.map((archive) => archive.slug).sort(),
    );

    const sitemap = await readFile(path.join(outDir, 'sitemap.xml'), 'utf8');
    const sitemapUrls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
    assert.equal(sitemapUrls.length, archives.length + 3);
    assert.ok(sitemapUrls.every((url) => url.startsWith(config.siteUrl)));
    for (const archive of archives) {
      assert.ok(
        sitemapUrls.some((url) => url.endsWith(`archives/${archive.slug}.html`)),
        `站点地图缺少 ${archive.slug}`,
      );
    }
  } finally {
    await rm(tmp, { recursive: true, force: true });
  }
});

test('CMS config switches to OAuth only when a base URL is configured', async () => {
  const config = await loadSiteConfig(PROJECT);
  const oauthConfig = {
    ...config,
    authMethods: ['oauth', 'token'],
    authBaseUrl: 'https://spn-auth.example.workers.dev',
  };
  const parsed = yaml.load(buildCmsConfig(oauthConfig));
  assert.deepEqual(parsed.backend.auth_methods, ['oauth', 'token']);
  assert.equal(parsed.backend.base_url, 'https://spn-auth.example.workers.dev');
});
