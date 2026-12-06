import type { Topic } from '../../src/lib/types.ts';
import { cleanArticleHtml, countWords, plainText } from './clean.ts';
import type { FeedEntry } from './parse.ts';
import type { FullTextSource, Publisher } from './sources.ts';

export interface Candidate {
  title: string;
  url: string;
  authors: string[];
  published: string;
  summary: string;
  html: string;
  wordCount: number;
  topic: Topic;
  publisher: Publisher;
}

export function toCandidate(entry: FeedEntry, source: FullTextSource): Candidate {
  const html = cleanArticleHtml(entry.html, entry.url);
  return {
    title: entry.title,
    url: entry.url,
    authors: entry.authors,
    published: entry.published,
    summary: articleSummary(entry.summary, html),
    html,
    wordCount: countWords(html),
    topic: source.topic ?? source.publisher.topicFor?.(entry.categories) ?? 'Science',
    publisher: source.publisher,
  };
}

export function withoutDuplicateUrls<T extends { url: string }>(items: T[]): T[] {
  const seen = new Set<string>();
  return items.filter((item) => {
    if (seen.has(item.url)) return false;
    seen.add(item.url);
    return true;
  });
}

function articleSummary(feedSummary: string, articleHtml: string): string {
  const summary = plainText(feedSummary).replace(/\s*\[…\]$/, '…');
  return withoutTrailingFragment(summary || firstParagraph(articleHtml));
}

function withoutTrailingFragment(text: string): string {
  if (!text.endsWith('…')) return text;
  const lastSentenceEnd = Math.max(text.lastIndexOf('. '), text.lastIndexOf('? '), text.lastIndexOf('! '));
  return lastSentenceEnd > 0 ? text.slice(0, lastSentenceEnd + 1) : text;
}

function firstParagraph(html: string): string {
  const paragraph = html.match(/<p>(.*?)<\/p>/s)?.[1] ?? '';
  return plainText(paragraph);
}
