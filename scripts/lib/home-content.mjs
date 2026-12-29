import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import * as yaml from 'js-yaml';

const FRONTMATTER = /^---[ \t]*\n([\s\S]*?)\n---[ \t]*(?:\n|$)([\s\S]*)$/;
const ARCHIVE_SLUG = /^[a-z0-9][a-z0-9-]*$/;
const BULLETIN_FIELDS = new Set(['title', 'tag', 'text', 'action', 'link', 'order', 'pinned']);
const GUIDE_FIELDS = new Set([
  'title',
  'level',
  'text',
  'facts',
  'trace_label',
  'trace',
  'source_label',
  'source_archive',
  'source_title',
  'order',
]);

export const DEFAULT_HOME_SETTINGS = Object.freeze({
  bulletinKicker: '公告板',
  bulletinKickerEn: 'BULLETIN BOARD',
  bulletinTitle: '档案公告板',
  bulletinAside: '站内动态、阅览须知与编录进度。',
  guidesKicker: '超凡之路',
  guidesKickerEn: 'ASCENSION GUIDE',
  guidesTitle: '超凡之路',
  guidesAside: '从第一职权到八阶神位。\n三条阅读路线，按图索骥。',
  guidesFootnote: '以上为阅读路线，不新增设定；规则原文以关联卷宗为准。',
});

const SETTINGS_FIELDS = new Set(Object.keys(DEFAULT_HOME_SETTINGS));

export class HomeContentError extends Error {
  constructor(file, message) {
    super(`${file}: ${message}`);
    this.name = 'HomeContentError';
    this.file = file;
  }
}

function requiredString(data, key, file) {
  const value = data[key];
  if (typeof value !== 'string' || !value.trim()) {
    throw new HomeContentError(file, `缺少必填字段 ${key}`);
  }
  return value.trim();
}

function optionalString(data, key, file) {
  const value = data[key];
  if (value === undefined || value === null || value === '') return '';
  if (typeof value !== 'string') {
    throw new HomeContentError(file, `字段 ${key} 必须是字符串`);
  }
  return value.trim();
}

function optionalOrder(data, file) {
  if (data.order === undefined || data.order === null || data.order === '') return 100;
  if (!Number.isInteger(data.order)) {
    throw new HomeContentError(file, '字段 order 必须是整数，例如 10');
  }
  return data.order;
}

function readFrontmatter(filePath, raw) {
  const file = path.basename(filePath);
  const normalized = raw.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  const match = normalized.match(FRONTMATTER);
  if (!match) {
    throw new HomeContentError(file, '缺少 YAML frontmatter（文件必须以 --- 开头，并有结束 ---）');
  }
  let data;
  try {
    data = yaml.load(match[1], { schema: yaml.JSON_SCHEMA });
  } catch (error) {
    throw new HomeContentError(file, `frontmatter YAML 解析失败：${error.message}`);
  }
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new HomeContentError(file, 'frontmatter 必须是键值映射');
  }
  return { file, data };
}

function assertKnownFields(data, allowed, file) {
  for (const key of Object.keys(data)) {
    if (!allowed.has(key)) {
      throw new HomeContentError(file, `frontmatter 含未支持字段 ${key}`);
    }
  }
}

function normalizeBulletinLink(value, file) {
  if (!value) return { href: '', external: false };
  if (/[\u0000-\u001f\u007f\\]/.test(value)) {
    throw new HomeContentError(file, 'link 含有不允许的字符');
  }
  if (value.startsWith('#')) {
    if (!/^#[A-Za-z][A-Za-z0-9_-]*$/.test(value)) {
      throw new HomeContentError(file, 'link 的页面锚点格式无效，例如 #hd-guides');
    }
    return { href: value, external: false };
  }
  if (/^[a-z][a-z0-9+.-]*:/i.test(value)) {
    let url;
    try {
      url = new URL(value);
    } catch {
      throw new HomeContentError(file, 'link 不是有效的网址');
    }
    if (!['http:', 'https:'].includes(url.protocol)) {
      throw new HomeContentError(file, 'link 只允许使用 http(s)、站内相对地址或页面锚点');
    }
    return { href: url.href, external: true };
  }
  if (value.startsWith('/')) {
    throw new HomeContentError(file, 'link 请使用站内相对地址（例如 about.html），不要以 / 开头');
  }
  if (value.split(/[?#]/, 1)[0].split('/').includes('..')) {
    throw new HomeContentError(file, 'link 不能越出站点目录');
  }
  return { href: value, external: false };
}

/**
 * Parse one editable bulletin card. The list order determines the BULLETIN / NN
 * label on the homepage, so editors can reorder cards by changing order.
 */
export function parseHomeBulletin(filePath, raw) {
  const { file, data } = readFrontmatter(filePath, raw);
  assertKnownFields(data, BULLETIN_FIELDS, file);
  const title = requiredString(data, 'title', file);
  const tag = requiredString(data, 'tag', file);
  const text = requiredString(data, 'text', file);
  const action = optionalString(data, 'action', file);
  const linkValue = optionalString(data, 'link', file);
  if (Boolean(action) !== Boolean(linkValue)) {
    throw new HomeContentError(file, 'action 与 link 必须同时填写，或同时留空');
  }
  const { href, external } = normalizeBulletinLink(linkValue, file);
  if (data.pinned !== undefined && data.pinned !== null && typeof data.pinned !== 'boolean') {
    throw new HomeContentError(file, '字段 pinned 必须是 true 或 false');
  }
  const slug = file.replace(/\.md$/i, '');
  return {
    slug,
    file,
    sourcePath: `content/home/bulletins/${file}`,
    title,
    tag,
    text,
    action,
    href,
    external,
    order: optionalOrder(data, file),
    pinned: data.pinned === true,
  };
}

function parseFacts(value, file) {
  if (value === undefined || value === null || value === '') return [];
  if (!Array.isArray(value)) {
    throw new HomeContentError(file, '字段 facts 必须是“标签 / 内容”列表');
  }
  return value.map((item, index) => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      throw new HomeContentError(file, `facts 第 ${index + 1} 项必须是包含 label 与 value 的对象`);
    }
    for (const key of Object.keys(item)) {
      if (!['label', 'value'].includes(key)) {
        throw new HomeContentError(file, `facts 第 ${index + 1} 项含未支持字段 ${key}`);
      }
    }
    if (typeof item.label !== 'string' || !item.label.trim()) {
      throw new HomeContentError(file, `facts 第 ${index + 1} 项缺少 label`);
    }
    if (typeof item.value !== 'string' || !item.value.trim()) {
      throw new HomeContentError(file, `facts 第 ${index + 1} 项缺少 value`);
    }
    return { label: item.label.trim(), value: item.value.trim() };
  });
}

function parseTrace(value, file) {
  if (value === undefined || value === null || value === '') return [];
  if (typeof value !== 'string') {
    throw new HomeContentError(file, '字段 trace 必须是多行文本，每一行写一个阶段');
  }
  return value
    .split(/\r?\n/)
    .map((item) => item.trim())
    .filter(Boolean);
}

/**
 * Parse one editable Ascension Guide card. facts renders a label/value list;
 * trace renders a progression chain. Neither, either, or both may be present.
 */
export function parseHomeGuide(filePath, raw) {
  const { file, data } = readFrontmatter(filePath, raw);
  assertKnownFields(data, GUIDE_FIELDS, file);
  const title = requiredString(data, 'title', file);
  const level = requiredString(data, 'level', file);
  const text = requiredString(data, 'text', file);
  const facts = parseFacts(data.facts, file);
  const trace = parseTrace(data.trace, file);
  const traceLabel = optionalString(data, 'trace_label', file);
  const sourceLabel = optionalString(data, 'source_label', file);
  const sourceArchive = optionalString(data, 'source_archive', file);
  const sourceTitle = optionalString(data, 'source_title', file);
  if (sourceArchive && !ARCHIVE_SLUG.test(sourceArchive)) {
    throw new HomeContentError(file, 'source_archive 必须是关联档案的文件名（不含 .md）');
  }
  const slug = file.replace(/\.md$/i, '');
  return {
    slug,
    file,
    sourcePath: `content/home/guides/${file}`,
    title,
    level,
    text,
    facts,
    traceLabel,
    trace,
    sourceLabel,
    sourceArchive,
    sourceTitle,
    order: optionalOrder(data, file),
  };
}

async function loadMarkdownDirectory(directory, parser) {
  let entries;
  try {
    entries = await readdir(directory, { withFileTypes: true });
  } catch (error) {
    if (error.code === 'ENOENT') return [];
    throw error;
  }
  const names = entries
    .filter((entry) => entry.isFile() && entry.name.toLowerCase().endsWith('.md'))
    .map((entry) => entry.name)
    .sort((a, b) => a.localeCompare(b, 'en'));
  const items = [];
  for (const name of names) {
    items.push(parser(path.join(directory, name), await readFile(path.join(directory, name), 'utf8')));
  }
  return items;
}

function normalizeSettings(raw) {
  const file = 'content/home/settings.json';
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new HomeContentError(file, '内容必须是键值对象');
  }
  for (const key of Object.keys(raw)) {
    if (!SETTINGS_FIELDS.has(key)) {
      throw new HomeContentError(file, `含未支持字段 ${key}`);
    }
  }
  const settings = {};
  for (const [key, fallback] of Object.entries(DEFAULT_HOME_SETTINGS)) {
    const value = raw[key] === undefined ? fallback : raw[key];
    if (typeof value !== 'string') {
      throw new HomeContentError(file, `字段 ${key} 必须是字符串`);
    }
    if (key !== 'guidesFootnote' && !value.trim()) {
      throw new HomeContentError(file, `字段 ${key} 不能为空`);
    }
    settings[key] = value.trim();
  }
  return settings;
}

async function loadHomeSettings(rootDir) {
  const file = path.join(rootDir, 'content', 'home', 'settings.json');
  let raw;
  try {
    raw = JSON.parse((await readFile(file, 'utf8')).replace(/^\uFEFF/, ''));
  } catch (error) {
    if (error.code === 'ENOENT') return { ...DEFAULT_HOME_SETTINGS };
    if (error instanceof SyntaxError) {
      throw new HomeContentError('content/home/settings.json', `JSON 解析失败：${error.message}`);
    }
    throw error;
  }
  return normalizeSettings(raw);
}

/**
 * Load the editable homepage content that lives alongside, but separate from,
 * the archive entries: bulletin cards, Ascension Guide cards and column copy.
 */
export async function loadHomeContent(rootDir) {
  const homeDir = path.join(rootDir, 'content', 'home');
  const bulletins = await loadMarkdownDirectory(path.join(homeDir, 'bulletins'), parseHomeBulletin);
  const guides = await loadMarkdownDirectory(path.join(homeDir, 'guides'), parseHomeGuide);
  bulletins.sort((a, b) => a.order - b.order || a.title.localeCompare(b.title, 'zh-CN'));
  guides.sort((a, b) => a.order - b.order || a.title.localeCompare(b.title, 'zh-CN'));
  return {
    settings: await loadHomeSettings(rootDir),
    bulletins,
    guides,
  };
}
