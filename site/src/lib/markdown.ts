import createMarkdownIt from 'markdown-it';
import type { MarkdownIt, StateCore, Token } from 'markdown-it';
import { getSiteEnv } from './env';
import { findBareInternalPaths } from './internal-paths';

/**
 * Markdown из CMS: HTML отключён, поэтому сырые теги в текстах не исполняются,
 * а экранируются как обычный текст. Переносы строк сохраняются.
 */
function createMarkdown(): MarkdownIt {
  return createMarkdownIt({ html: false, breaks: true, linkify: false });
}

/**
 * Страховка рендера: голый внутренний путь из реестра маршрутов оборачивается
 * в ссылку. Правило не трогает код (`fence`, `code_inline`) и уже оформленные
 * ссылки; адреса с протоколом в кандидаты не попадают. По умолчанию правило
 * выключено: основное лечение — markdown-ссылки в данных CMS, иначе страховка
 * маскирует ошибки редакции (флаг `SITE_MARKDOWN_AUTOLINK`).
 */
function bareInternalLinks(state: StateCore): void {
  for (const token of state.tokens) {
    if (token.type !== 'inline' || token.children === null) continue;

    const children: Token[] = [];
    let linkDepth = 0;
    for (const child of token.children) {
      if (child.type === 'link_open') linkDepth += 1;
      if (child.type === 'link_close') linkDepth = Math.max(0, linkDepth - 1);

      if (child.type !== 'text' || linkDepth > 0) {
        children.push(child);
        continue;
      }

      const paths = findBareInternalPaths(child.content);
      children.push(...(paths.length === 0 ? [child] : splitTextToken(state, child, paths)));
    }
    token.children = children;
  }
}

function splitTextToken(state: StateCore, token: Token, paths: readonly string[]): readonly Token[] {
  const parts: Token[] = [];
  let rest = token.content;

  for (const path of paths) {
    const index = rest.indexOf(path);
    if (index === -1) continue;

    const before = rest.slice(0, index);
    if (before !== '') parts.push(textToken(state, before));

    const open = new state.Token('link_open', 'a', 1);
    open.attrs = [['href', path]];
    parts.push(open, textToken(state, path), new state.Token('link_close', 'a', -1));

    rest = rest.slice(index + path.length);
  }

  if (rest !== '') parts.push(textToken(state, rest));
  return parts.length === 0 ? [token] : parts;
}

function textToken(state: StateCore, content: string): Token {
  const token = new state.Token('text', '', 0);
  token.content = content;
  return token;
}

const plain = createMarkdown();
const autolinking = createMarkdown();
autolinking.core.ruler.after('inline', 'bare_internal_links', bareInternalLinks);

export interface RenderOptions {
  /** Правило голых путей: не передан — берётся флаг `SITE_MARKDOWN_AUTOLINK`. */
  readonly autoLinkPaths?: boolean;
}

export function renderMarkdown(source: string | null | undefined, options: RenderOptions = {}): string | null {
  if (source === null || source === undefined) return null;
  const text = source.trim();
  if (text === '') return null;
  const autoLink = options.autoLinkPaths ?? getSiteEnv().markdownAutolink;
  return (autoLink ? autolinking : plain).render(text);
}
