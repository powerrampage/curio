import type { ScienceTopic } from '../../src/lib/types.ts';
import { fetchText } from './http.ts';
import { parseFeed, type FeedEntry } from './parse.ts';

export const newScientist = 'New Scientist';

const maxAgeDays = 21;
const maxSparks = 10;
const dayMs = 24 * 60 * 60 * 1000;
const notNews = /favourite|\breview|quiz|podcast|puzzle|crossword|letters|newsletter|feedback|competition|gift|\bsale\b/i;

const subjects: Record<ScienceTopic, string> = {
  Space: 'space',
  Health: 'health',
  Nature: 'life',
  Technology: 'technology',
  Humans: 'humans',
  Mind: 'mind',
  Environment: 'environment',
  Earth: 'earth',
  Physics: 'physics',
  Chemistry: 'chemistry',
};

export interface Spark {
  title: string;
  summary: string;
  url: string;
  published: string;
}

export async function fetchSparks(topic: ScienceTopic, issueDate: string, alreadyPublished: Set<string>): Promise<Spark[]> {
  const feed = await fetchText(`https://www.newscientist.com/subject/${subjects[topic]}/feed/`);
  return sparksFrom(parseFeed(feed), issueDate, alreadyPublished);
}

export function sparksFrom(entries: FeedEntry[], issueDate: string, alreadyPublished: Set<string>): Spark[] {
  return entries
    .map((entry) => ({ title: entry.title, summary: entry.summary, url: withoutTracking(entry.url), published: entry.published }))
    .filter((spark) => spark.title && spark.summary && !notNews.test(spark.title))
    .filter((spark) => !alreadyPublished.has(spark.url) && isRecent(spark.published, issueDate))
    .slice(0, maxSparks);
}

function withoutTracking(url: string): string {
  return url.split('?')[0];
}

function isRecent(published: string, issueDate: string): boolean {
  const ageMs = Date.parse(issueDate) + dayMs - Date.parse(published);
  return ageMs >= 0 && ageMs <= maxAgeDays * dayMs;
}
