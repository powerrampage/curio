import { cleanArticleHtml, countWords, plainText } from './clean.ts';
import type { FeedEntry } from './parse.ts';
import { readingEase } from './readability.ts';
import type { Source } from './sources.ts';

export interface Candidate {
  title: string;
  url: string;
  authors: string[];
  published: string;
  summary: string;
  html: string;
  wordCount: number;
  readingEase: number;
  source: Source;
}

export function toCandidate(entry: FeedEntry, source: Source): Candidate {
  const html = source.format === 'full-text' ? cleanArticleHtml(entry.html, entry.url) : '';
  const summary = articleSummary(entry.summary, html);
  return {
    title: entry.title,
    url: entry.url,
    authors: entry.authors,
    published: entry.published,
    summary,
    html,
    wordCount: countWords(html),
    readingEase: readingEase(plainText(html) || summary),
    source,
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

const promotionalTail =
  /\s*(Continue reading|The post .+ appeared first on|This episode originally (published|aired)|Follow us on|Sign up for|Support public media|Have an episode idea|Learn more about sponsor)[\s\S]*$/i;

function articleSummary(feedSummary: string, articleHtml: string): string {
  const summary = plainText(feedSummary).replace(promotionalTail, '');
  return summary || firstParagraph(articleHtml);
}

function firstParagraph(html: string): string {
  const paragraph = html.match(/<p>(.*?)<\/p>/s)?.[1] ?? '';
  return plainText(paragraph);
}
