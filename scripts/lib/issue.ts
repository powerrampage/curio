import { scienceTopics, type EssayIssue, type Issue, type ScienceTopic } from '../../src/lib/types.ts';
import { toCandidate, withoutDuplicateUrls, type Candidate } from './candidates.ts';
import { fetchText } from './http.ts';
import { fetchSparks, newScientist, type Spark } from './newscientist.ts';
import { parseFeed } from './parse.ts';
import { pickArticle, rotationFor } from './select.ts';
import type { Source } from './sources.ts';
import type { Essay, Writer } from './writer.ts';

const wordsPerMinute = 200;

export interface IssueRequest {
  date: string;
  alreadyPublished: Set<string>;
  sources: Source[];
}

export interface EssayIssueRequest {
  date: string;
  alreadyPublished: Set<string>;
  publishedTitles: string[];
  writer: Writer;
  findSparks?: SparkFinder;
}

export type SparkFinder = (topic: ScienceTopic, issueDate: string, alreadyPublished: Set<string>) => Promise<Spark[]>;

export class NoSourcesReachable extends Error {}

export async function buildEssayIssue(request: EssayIssueRequest): Promise<EssayIssue | undefined> {
  const { writer, findSparks = fetchSparks } = request;
  for (const topic of rotationFor(scienceTopics, request.date)) {
    const sparks = await findSparks(topic, request.date, request.alreadyPublished);
    if (sparks.length === 0) continue;
    const { spark, essay } = await writer.write(topic, sparks, request.publishedTitles);
    return toEssayIssue(essay, topic, request.date, spark);
  }
  return undefined;
}

export function toEssayIssue(essay: Essay, topic: ScienceTopic, date: string, spark: Spark): EssayIssue {
  return {
    date,
    format: 'essay',
    title: essay.title,
    topic,
    summary: essay.dek,
    wordCount: essay.wordCount,
    readingMinutes: readingMinutes(essay.wordCount),
    html: essay.html,
    takeaway: essay.takeaway,
    questions: essay.questions,
    inspiration: { title: spark.title, url: spark.url, publisher: newScientist },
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
