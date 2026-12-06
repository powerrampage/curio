import { parse } from 'node-html-parser';
import sanitizeHtml from 'sanitize-html';

const nonReadingSelectors = [
  'figure',
  'figcaption',
  'picture',
  'img',
  'svg',
  'video',
  'audio',
  'iframe',
  'script',
  'style',
  'noscript',
  'button',
  'nav',
  'aside',
  'form',
  'table',
  'h1',
  '[class*="wp-block-nasa-blocks-"]',
  '[class*="wp-block-smd-"]',
  '[class*="wp-block-image"]',
  '[class*="wp-block-embed"]',
  '[class*="hds-"]',
];

const readingTags = ['p', 'h2', 'h3', 'h4', 'blockquote', 'ul', 'ol', 'li', 'a', 'em', 'strong', 'b', 'i', 'sup', 'sub', 'br'];

const textTags = ['p', 'h2', 'h3', 'h4', 'li', 'blockquote', 'a', 'em', 'strong', 'b', 'i'];

const escapedCharacters: Record<string, string> = {
  '&lt;': '<',
  '&gt;': '>',
  '&quot;': '"',
  '&#39;': "'",
  '&nbsp;': ' ',
  '&amp;': '&',
};

const nonBreakingSpace = / /g;

export function cleanArticleHtml(html: string, articleUrl: string): string {
  return sanitizeHtml(withoutNonReadingElements(html), {
    allowedTags: readingTags,
    allowedAttributes: { a: ['href', 'target', 'rel'] },
    transformTags: {
      a: (_tagName, attribs) => externalLink(attribs.href, articleUrl),
    },
    exclusiveFilter: (frame) => isEmptyTextElement(frame.tag, frame.text),
  })
    .replace(/\s*\n\s*/g, '\n')
    .trim();
}

export function plainText(html: string): string {
  return sanitizeHtml(withSpaceAfterBlocks(html), { allowedTags: [], allowedAttributes: {} })
    .replace(/&(lt|gt|quot|#39|nbsp|amp);/g, (entity) => escapedCharacters[entity])
    .replace(nonBreakingSpace, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function countWords(html: string): number {
  const text = plainText(html);
  return text ? text.split(' ').length : 0;
}

function withSpaceAfterBlocks(html: string): string {
  return html.replace(/<\/(p|h\d|li|blockquote)>|<br\s*\/?>/gi, '$& ');
}

function withoutNonReadingElements(html: string): string {
  const root = parse(html);
  for (const element of root.querySelectorAll(nonReadingSelectors.join(','))) {
    element.remove();
  }
  return root.toString();
}

function externalLink(href: string | undefined, articleUrl: string): sanitizeHtml.Tag {
  return {
    tagName: 'a',
    attribs: { href: absoluteUrl(href, articleUrl), target: '_blank', rel: 'noopener' },
  };
}

function absoluteUrl(href: string | undefined, base: string): string {
  if (!href) return '';
  try {
    return new URL(href, base).toString();
  } catch {
    return '';
  }
}

function isEmptyTextElement(tag: string, text: string): boolean {
  return textTags.includes(tag) && text.replace(nonBreakingSpace, ' ').trim() === '';
}
