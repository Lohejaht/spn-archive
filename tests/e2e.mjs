import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { loadArchives, loadSiteConfig } from '../scripts/lib/content.mjs';
import { loadHomeContent } from '../scripts/lib/home-content.mjs';

// 可选的真实浏览器冒烟测试：验证“双击预览”产物在桌面与手机宽度下的关键页面，
// 以及本地 /admin 的 Sveltia 壳是否能加载。不会写入 GitHub，不需要访问令牌。
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');
const PORT = Number(process.env.E2E_PORT || 4183);
const BASE = `http://127.0.0.1:${PORT}`;

function findBrowser() {
  if (process.env.E2E_BROWSER_PATH) return process.env.E2E_BROWSER_PATH;
  const candidates = [];
  if (process.platform === 'win32') {
    const roots = [process.env['ProgramFiles(x86)'], process.env.ProgramFiles, process.env.LOCALAPPDATA].filter(Boolean);
    for (const root of roots) {
      candidates.push(path.join(root, 'Microsoft/Edge/Application/msedge.exe'));
      candidates.push(path.join(root, 'Google/Chrome/Application/chrome.exe'));
      candidates.push(path.join(root, 'Chromium/Application/chrome.exe'));
    }
  } else if (process.platform === 'darwin') {
    candidates.push('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome');
    candidates.push('/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge');
    candidates.push('/Applications/Chromium.app/Contents/MacOS/Chromium');
  } else {
    candidates.push('/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/usr/bin/microsoft-edge');
  }
  return candidates.find((candidate) => existsSync(candidate));
}

const executablePath = findBrowser();
if (!executablePath || !existsSync(executablePath)) {
  console.warn('未找到 Edge / Chrome / Chromium，跳过 E2E。可设置 E2E_BROWSER_PATH 指定浏览器可执行文件。');
  process.exit(0);
}
if (!existsSync(path.join(DIST, 'index.html'))) {
  throw new Error('未找到 dist/index.html。请先运行 pnpm build。');
}

const server = spawn(process.execPath, ['scripts/serve.mjs', '--port', String(PORT)], {
  cwd: ROOT,
  stdio: 'ignore',
});
let browser;

async function waitForServer() {
  for (let attempt = 0; attempt < 40; attempt += 1) {
    try {
      const response = await fetch(`${BASE}/`);
      if (response.ok) return;
    } catch {
      // The transient local server may still be starting.
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error('E2E 本地预览服务器启动超时');
}

async function assertNoHorizontalOverflow(page, label) {
  const metrics = await page.evaluate(() => ({
    viewport: window.innerWidth,
    page: document.documentElement.scrollWidth,
  }));
  assert.ok(metrics.page <= metrics.viewport + 1, `${label} 出现横向溢出：${JSON.stringify(metrics)}`);
}

async function smokeDesktop(context) {
  const page = await context.newPage();
  const config = await loadSiteConfig(ROOT);
  const archives = await loadArchives(ROOT, config);
  const homeContent = await loadHomeContent(ROOT);
  const home = await page.goto(`${BASE}/`, { waitUntil: 'networkidle' });
  assert.equal(home.status(), 200);
  assert.match(await page.title(), /SPN/);
  const homepage = await page.locator('body').innerText();
  assert.ok(homepage.includes('收存不该被遗忘的记录。'));
  for (const heading of [
    homeContent.settings.bulletinTitle,
    '检索档案',
    homeContent.settings.guidesTitle,
    '个人记录，仅限自用。',
  ]) {
    assert.ok(homepage.includes(heading), `首页缺少栏目：${heading}`);
  }
  assert.ok(!/GitHub 登录|登录后查看|sign in with/i.test(homepage), '访客首页不应出现登录提示');
  assert.equal(await page.locator('#hd-ledger .hd-record').count(), archives.length);
  assert.equal(await page.locator('.hd-bulletin').count(), homeContent.bulletins.length);
  assert.equal(await page.locator('.hd-route').count(), homeContent.guides.length);
  for (const card of homeContent.bulletins) assert.ok(homepage.includes(card.title));
  for (const card of homeContent.guides) assert.ok(homepage.includes(card.title));

  const index = await page.goto(`${BASE}/archives/`, { waitUntil: 'networkidle' });
  assert.equal(index.status(), 200);
  assert.ok(await page.locator('#archive-search').isVisible());
  const listing = await page.locator('body').innerText();
  for (const archive of archives) {
    assert.ok(listing.includes(archive.code), `档案索引缺少 ${archive.slug} 的编号`);
  }

  // 档案会由管理员增删改，E2E 取当前数据中的一篇来检查阅读页模板。
  const sample = archives.find((archive) => archive.image) ?? archives[0];
  if (sample) {
    const article = await page.goto(`${BASE}/archives/${sample.slug}.html`, { waitUntil: 'networkidle' });
    assert.equal(article.status(), 200);
    const body = await page.locator('body').innerText();
    assert.ok(body.includes(sample.title));
    if (sample.classification) assert.ok(body.includes(sample.classification));
    const image = page.locator('main img, .article-hero img, .archive-hero img').first();
    if (await image.count()) {
      await image.scrollIntoViewIfNeeded();
      await page.waitForFunction(() => [...document.images].some((el) => el.complete && el.naturalWidth > 0));
    }
    const articleTitle = await page.title();
    assert.ok(articleTitle.includes(config.name), `档案页标题异常：${articleTitle}`);
  }
  const about = await page.goto(`${BASE}/about.html`, { waitUntil: 'networkidle' });
  assert.equal(about.status(), 200);
  assert.ok((await page.locator('body').innerText()).includes('阅览说明'));
  await page.close();
}

async function smokeMobile(browser, sampleSlug) {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 1,
  });
  const page = await context.newPage();
  for (const [route, label] of [
    ['/', '移动端首页'],
    ['/archives/', '移动端档案索引'],
    ['/about.html', '移动端说明页'],
    ...(sampleSlug ? [[`/archives/${sampleSlug}.html`, '移动端档案页']] : []),
  ]) {
    const response = await page.goto(`${BASE}${route}`, { waitUntil: 'networkidle' });
    assert.equal(response.status(), 200, route);
    await assertNoHorizontalOverflow(page, label);
  }
  await context.close();
}

async function smokeAdmin(browser) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, locale: 'zh-CN' });
  const page = await context.newPage();
  await page.goto(`${BASE}/admin/`, { waitUntil: 'domcontentloaded' });
  await page.locator('.app-shell').waitFor({ timeout: 30000 });
  const tokenLogin = page.getByRole('button', { name: '使用访问令牌登录' });
  await tokenLogin.waitFor({ state: 'visible', timeout: 30000 });
  assert.ok(await tokenLogin.isVisible());
  assert.match(await page.locator('body').innerText(), /Sveltia CMS/);
  await context.close();
}

try {
  await waitForServer();
  browser = await chromium.launch({ executablePath, headless: true });
  const desktop = await browser.newContext({ viewport: { width: 1440, height: 1000 }, locale: 'zh-CN' });
  await smokeDesktop(desktop);
  await desktop.close();
  const site = await loadSiteConfig(ROOT);
  const archives = await loadArchives(ROOT, site);
  const sample = archives.find((archive) => archive.image) ?? archives[0];
  await smokeMobile(browser, sample?.slug);
  await smokeAdmin(browser);
  console.log('E2E 通过：访客首页/索引/示例档案/说明页、移动端无横向溢出、/admin Sveltia 壳加载正常。');
} finally {
  if (browser) await browser.close();
  server.kill();
}
