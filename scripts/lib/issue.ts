import type { AdaptedIssue, Issue, Topic } from '../../src/lib/types.ts';
import { toCandidate, withoutDuplicateUrls, type Candidate } from './candidates.ts';
import { fetchText } from './http.ts';
import { parseFeed } from './parse.ts';
import { pickArticle, topicRotationFor } from './select.ts';
import type { Source } from './sources.ts';
import { fetchWikipediaArticle, shortlistFor, wikipediaLicense, type WikipediaArticle } from './wikipedia.ts';
import type { AdaptedArticle, Writer } from './writer.ts';

const wordsPerMinute = 200;

export interface IssueRequest {
  date: string;
  alreadyPublished: Set<string>;
  sources: Source[];
}

export interface AdaptedIssueRequest {
  date: string;
  alreadyPublished: Set<string>;
  writer: Writer;
}

export class NoSourcesReachable extends Error {}

export async function buildAdaptedIssue(request: AdaptedIssueRequest): Promise<AdaptedIssue | undefined> {
  const { writer } = request;
  for (const topic of topicRotationFor(request.date)) {
    const hits = await shortlistFor(topic, request.alreadyPublished);
    if (hits.length === 0) continue;
    const article = await fetchWikipediaArticle((await writer.choose(hits, topic)).title);
    return toAdaptedIssue(article, await writer.adapt(article), topic, request.date);
  }
  return undefined;
}

export function toAdaptedIssue(article: WikipediaArticle, adapted: AdaptedArticle, topic: Topic, date: string): AdaptedIssue {
  return {
    date,
    format: 'adapted',
    title: adapted.headline,
    sourceTitle: article.title,
    url: article.url,
    publisher: 'Wikipedia',
    authors: [],
    published: article.revised,
    topic,
    summary: adapted.dek,
    wordCount: adapted.wordCount,
    readingMinutes: readingMinutes(adapted.wordCount),
    html: adapted.html,
    license: wikipediaLicense,
  };
}

export async function buildIssue(request: IssueRequest): Promise<Issue | undefined> {
  const candidates = await fetchCandidates(request.sources);
  const article = pickArticle(candidates, request.date, request.alreadyPublished);
  return article && toIssue(article, request.date);
}

async function fetchCandidates(sources: Source[]): Promise<Candidate[]> {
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

async function fetchSourceCandidates(source: Source): Promise<Candidate[]> {
  const entries = parseFeed(await fetchText(source.url));
  return entries.map((entry) => toCandidate(entry, source));
}

function toIssue(article: Candidate, date: string): Issue {
  const { source } = article;
  const common = {
    date,
    title: article.title,
    url: article.url,
    publisher: source.publisher,
    authors: article.authors,
    published: article.published,
    topic: source.topic,
    summary: article.summary,
  };

  if (source.format === 'summary') return { ...common, format: 'summary' };

  return {
    ...common,
    format: 'full-text',
    wordCount: article.wordCount,
    readingMinutes: readingMinutes(article.wordCount),
    html: article.html,
    license: source.license,
    counterPixelUrl: source.counterPixelUrl?.(article.url),
  };
}

function readingMinutes(wordCount: number): number {
  return Math.max(1, Math.round(wordCount / wordsPerMinute));
}

export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
