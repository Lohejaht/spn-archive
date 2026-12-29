import MarkdownIt from 'markdown-it';

function uniqueSlugger() {
  const used = new Map();
  return (text) => {
    const base =
      text
        .normalize('NFKC')
        .toLocaleLowerCase('zh-CN')
        .trim()
        .replace(/[^\p{Letter}\p{Number}\s-]/gu, '')
        .replace(/\s+/g, '-')
        .replace(/-+/g, '-')
        .replace(/^-|-$/g, '') || 'section';
    const seen = used.get(base) ?? 0;
    used.set(base, seen + 1);
    return seen === 0 ? base : `${base}-${seen + 1}`;
  };
}

function createRenderer() {
  const md = new MarkdownIt({
    html: false,
    linkify: true,
    breaks: false,
    typographer: false,
  });

  md.core.ruler.push('spn_collect_headings', (state) => {
    const slug = uniqueSlugger();
    state.tokens.forEach((token, index) => {
      if (token.type !== 'heading_open') return;
      const inline = state.tokens[index + 1];
      if (!inline || inline.type !== 'inline') return;
      const text = inline.children
        .filter((child) => ['text', 'code_inline'].includes(child.type))
        .map((child) => child.content)
        .join('')
        .trim();
      const id = slug(text);
      token.attrSet('id', id);
      state.env.headings.push({
        level: Number(token.tag.slice(1)),
        text,
        id,
      });
    });
  });

  md.renderer.rules.table_open = (tokens, index) => {
    let cols = 0;
    let depth = 0;
    let inFirstRow = false;
    for (let cursor = index + 1; cursor < tokens.length; cursor += 1) {
      const token = tokens[cursor];
      if (token.type === 'table_open') depth += 1;
      if (token.type === 'table_close') {
        if (depth === 0) break;
        depth -= 1;
      }
      if (depth !== 0) continue;
      if (token.type === 'tr_open' && !inFirstRow) {
        inFirstRow = true;
        continue;
      }
      if (token.type === 'tr_close' && inFirstRow) break;
      if (inFirstRow && (token.type === 'th_open' || token.type === 'td_open')) cols += 1;
    }
    const className = cols > 2 ? 'table-block table-block--wide' : 'table-block';
    return `<div class="${className}" data-cols="${cols}"><p class="table-hint" aria-hidden="true">表格较宽，左右滑动查看完整内容 <span aria-hidden="true">→</span></p><div class="table-scroll" tabindex="0" role="region" aria-label="数据表，可横向滚动"><table>\n`;
  };
  md.renderer.rules.table_close = () => '</table></div></div>\n';

  const defaultImage = md.renderer.rules.image;
  md.renderer.rules.image = (tokens, index, options, env, self) => {
    const token = tokens[index];
    const source = token.attrGet('src') || '';
    if (env.rewriteImage) token.attrSet('src', env.rewriteImage(source));
    token.attrSet('loading', 'lazy');
    token.attrSet('decoding', 'async');
    return defaultImage(tokens, index, options, env, self);
  };

  md.renderer.rules.link_open = (tokens, index, options, env, self) => {
    const token = tokens[index];
    const original = token.attrGet('href') || '';
    let href = original;
    if (env.rewriteLink) {
      const rewritten = env.rewriteLink(original);
      if (rewritten === null) {
        // A CMS deletion can leave references to an archive that no longer
        // exists. Keep the label readable without emitting a dead link.
        token.attrs = (token.attrs ?? []).filter(([name]) => name !== 'href');
        token.tag = 'span';
        token.attrSet('class', 'archive-link--missing');
        token.attrSet('title', '关联档案已移除或暂未收录');
        token.meta = { ...(token.meta ?? {}), missingArchive: true };
        return self.renderToken(tokens, index, options);
      }
      if (rewritten) {
        href = rewritten;
        token.attrSet('href', rewritten);
      }
    }
    if (/^https?:\/\//i.test(href)) {
      token.attrSet('target', '_blank');
      token.attrSet('rel', 'noopener noreferrer');
    }
    return self.renderToken(tokens, index, options);
  };

  const defaultLinkClose =
    md.renderer.rules.link_close ??
    ((tokens, index, options, _env, self) => self.renderToken(tokens, index, options));
  md.renderer.rules.link_close = (tokens, index, options, env, self) => {
    let opener = index - 1;
    while (opener >= 0 && tokens[opener].type !== 'link_open') opener -= 1;
    if (opener >= 0 && tokens[opener].meta?.missingArchive) tokens[index].tag = 'span';
    return defaultLinkClose(tokens, index, options, env, self);
  };

  return md;
}

const markdown = createRenderer();

/**
 * Render untrusted Markdown as escaped HTML. Raw HTML is disabled; links are
 * passed through Markdown-it's built-in protocol validation.
 */
export function renderMarkdown(source, { rewriteImage, rewriteLink } = {}) {
  const env = {
    headings: [],
    rewriteImage,
    rewriteLink,
  };
  const html = markdown.render(source, env);
  return { html, headings: env.headings };
}
