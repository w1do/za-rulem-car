import createMarkdownIt from 'markdown-it';
import type { MarkdownIt, StateCore, StateInline, Token } from 'markdown-it';
import { getSiteEnv } from './env';
import { findBareInternalPaths } from './internal-paths';

/**
 * Размер по умолчанию для иллюстраций из текста: у markdown-картинки нет
 * собственных width/height, а браузеру нужны они, чтобы не дёргать вёрстку.
 * Пропорция 3:2 — самая частая у иллюстраций; CSS всё равно ставит `height:auto`.
 */
const FIGURE_WIDTH = 1200;
const FIGURE_HEIGHT = 800;

/**
 * Markdown из CMS: HTML отключён, поэтому сырые теги в текстах не исполняются,
 * а экранируются как обычный текст. Переносы строк сохраняются.
 */
function createMarkdown(): MarkdownIt {
  const md = createMarkdownIt({ html: false, breaks: true, linkify: false });
  md.inline.ruler.before('emphasis', 'prose_mark', proseMark);
  md.core.ruler.after('inline', 'prose_figures', proseFigures);
  md.core.ruler.push('prose_quotes', proseQuotes);
  md.renderer.rules['prose_figure_open'] = (): string => '<figure class="prose-figure prose-bleed">\n';
  md.renderer.rules['prose_figure_close'] = (): string => '</figure>\n';
  md.renderer.rules['prose_caption_open'] = (): string => '<figcaption>';
  md.renderer.rules['prose_caption_close'] = (): string => '</figcaption>\n';
  md.renderer.rules['prose_mark_open'] = (): string => '<mark class="prose-mark">';
  md.renderer.rules['prose_mark_close'] = (): string => '</mark>';
  // Таблица получает карточку-обёртку: радиус, прокрутка и скруглённые углы ячеек.
  md.renderer.rules['table_open'] = (): string => '<div class="prose-table">\n<table>\n';
  md.renderer.rules['table_close'] = (): string => '</table>\n</div>\n';
  return md;
}

/**
 * `==текст==` — подсветка маркером. Правило ставится перед `emphasis`: `=`
 * для остальных inline-правил не значим, зато редакции нужен короткий маркер
 * акцента, который не путается с курсивом и жирным.
 */
function proseMark(state: StateInline, silent: boolean): boolean {
  const { src } = state;
  const start = state.pos;
  if (src.charCodeAt(start) !== 0x3d || src.charCodeAt(start + 1) !== 0x3d) return false;

  const end = src.indexOf('==', start + 2);
  if (end === -1) return false;

  const content = src.slice(start + 2, end);
  if (content.trim() === '') return false;

  if (!silent) {
    state.push('prose_mark_open', 'mark', 1);
    const text = state.push('text', '', 0);
    text.content = content;
    state.push('prose_mark_close', 'mark', -1);
  }
  state.pos = end + 2;
  return true;
}

/** Абзац-источник в цитате начинается с тире: «— ПДД, п. 10.1». */
const QUOTE_SOURCE = /^[—–]/;

/**
 * Цитата — карточка: класс ставится токену, текст цитаты не переписывается.
 * Последний абзац, начинающийся с тире, помечается источником — в вёрстке он
 * уходит в моно-подпись, а не в крупный текст цитаты.
 */
function proseQuotes(state: StateCore): void {
  const tokens = state.tokens;
  const quotes: { readonly level: number; source: Token | null }[] = [];

  for (const [index, token] of tokens.entries()) {
    if (token.type === 'blockquote_open') {
      token.attrSet('class', 'prose-quote');
      quotes.push({ level: token.level, source: null });
      continue;
    }
    if (token.type === 'blockquote_close') {
      const quote = quotes.pop();
      if (quote !== undefined && quote.source !== null) quote.source.attrSet('class', 'prose-quote__source');
      continue;
    }

    const quote = quotes.at(-1);
    if (quote === undefined || token.type !== 'paragraph_open' || token.level !== quote.level + 1) continue;

    const inline = tokens[index + 1];
    const text = (inline?.children ?? []).map((child) => child.content).join('');
    if (QUOTE_SOURCE.test(text)) quote.source = token;
  }
}

/**
 * Абзац из одной картинки — иллюстрация: `<figure>` на всю ширину вылета и
 * `<figcaption>` из title (`![alt](src "Подпись")`). Картинка с текстом в том
 * же абзаце остаётся обычной строкой.
 */
function proseFigures(state: StateCore): void {
  const tokens = state.tokens;

  for (let index = 0; index < tokens.length; index += 1) {
    const opener = tokens[index];
    const inline = tokens[index + 1];
    const closer = tokens[index + 2];
    if (opener === undefined || opener.type !== 'paragraph_open' || opener.level !== 0) continue;
    if (inline === undefined || inline.type !== 'inline') continue;
    if (closer === undefined || closer.type !== 'paragraph_close') continue;

    const figure = figureTokens(state, inline);
    if (figure === null) continue;

    tokens.splice(index, 3, ...figure);
    index += figure.length - 1;
  }
}

function figureTokens(state: StateCore, inline: Token): readonly Token[] | null {
  const children = inline.children ?? [];
  const images = children.filter((child) => child.type === 'image');
  if (images.length !== 1) return null;

  const others = children.filter(
    (child) => child.type !== 'image' && !(child.type === 'text' && child.content.trim() === ''),
  );
  if (others.length !== 0) return null;

  const image = images[0];
  if (image === undefined) return null;

  const caption = image.attrGet('title');
  image.attrs = (image.attrs ?? []).filter(([name]) => name !== 'title');
  image.attrSet('loading', 'lazy');
  image.attrSet('decoding', 'async');
  image.attrSet('width', FIGURE_WIDTH);
  image.attrSet('height', FIGURE_HEIGHT);

  const imageInline = new state.Token('inline', '', 0);
  imageInline.children = [image];
  const tokens: Token[] = [new state.Token('prose_figure_open', 'figure', 1), imageInline];

  if (typeof caption === 'string' && caption !== '') {
    const captionText = new state.Token('text', '', 0);
    captionText.content = caption;
    const captionInline = new state.Token('inline', '', 0);
    captionInline.children = [captionText];
    tokens.push(
      new state.Token('prose_caption_open', 'figcaption', 1),
      captionInline,
      new state.Token('prose_caption_close', 'figcaption', -1),
    );
  }

  tokens.push(new state.Token('prose_figure_close', 'figure', -1));
  return tokens;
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
