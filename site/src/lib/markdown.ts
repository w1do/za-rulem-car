import MarkdownIt from 'markdown-it';

/**
 * Markdown из CMS: HTML отключён, поэтому сырые теги в текстах не исполняются,
 * а экранируются как обычный текст. Переносы строк сохраняются.
 */
const markdown = new MarkdownIt({ html: false, breaks: true, linkify: false });

export function renderMarkdown(source: string | null | undefined): string | null {
  if (source === null || source === undefined) return null;
  const text = source.trim();
  if (text === '') return null;
  return markdown.render(text);
}
