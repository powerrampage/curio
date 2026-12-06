import type { Issue } from '../../src/lib/types.ts';
import { toCandidate, withoutDuplicateUrls, type Candidate } from './candidates.ts';
import { fetchText } from './http.ts';
import { parseFeed } from './parse.ts';
import { pickArticle } from './select.ts';
import type { FullTextSource } from './sources.ts';

const wordsPerMinute = 200;

export interface IssueRequest {
  date: string;
  alreadyPublished: Set<string>;
  sources: FullTextSource[];
}

export class NoSourcesReachable extends Error {}

export async function buildIssue(request: IssueRequest): Promise<Issue | undefined> {
  const candidates = await fetchCandidates(request.sources);
  const article = pickArticle(candidates, request.date, request.alreadyPublished);
  return article && toIssue(article, request.date);
}

async function fetchCandidates(sources: FullTextSource[]): Promise<Candidate[]> {
  const results = await Promise.allSettled(sources.map(fetchSourceCandidates));
  const candidates: Candidate[] = [];
  results.forEach((result, index) => {
    if (result.status === 'fulfilled') candidates.push(...result.value);
    else console.warn(`Skipping ${sources[index].url}: ${errorMessage(result.reason)}`);
  });
  if (results.every((result) => result.status === 'rejected')) {
    throw new NoSourcesReachable('No feed could be fetched');
  }
  return withoutDuplicateUrls(candidates);
}

async function fetchSourceCandidates(source: FullTextSource): Promise<Candidate[]> {
  const entries = parseFeed(await fetchText(source.url));
  return entries.map((entry) => toCandidate(entry, source));
}

function toIssue(article: Candidate, date: string): Issue {
  return {
    date,
    title: article.title,
    url: article.url,
    publisher: article.publisher.name,
    authors: article.authors,
    published: article.published,
    topic: article.topic,
    summary: article.summary,
    wordCount: article.wordCount,
    readingMinutes: Math.max(1, Math.round(article.wordCount / wordsPerMinute)),
    html: article.html,
    license: article.publisher.license,
    counterPixelUrl: article.publisher.counterPixelUrl?.(article.url),
  };
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
