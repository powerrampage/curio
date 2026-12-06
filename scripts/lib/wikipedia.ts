import type { License, Topic } from '../../src/lib/types.ts';
import { fetchJson } from './http.ts';
import { unsuitableTitle } from './select.ts';

export interface WikipediaArticle {
  title: string;
  url: string;
  revised: string;
  text: string;
}

export interface SearchHit {
  title: string;
  url: string;
  length: number;
}

interface SearchResponse {
  query?: { pages: { title: string; canonicalurl: string; length: number; index: number }[] };
}

interface ArticleResponse {
  query: { pages: { title: string; canonicalurl: string; extract: string; revisions: { timestamp: string }[] }[] };
}

export const wikipediaLicense: License = {
  name: 'CC BY-SA 4.0',
  url: 'https://creativecommons.org/licenses/by-sa/4.0/',
};

const api = 'https://en.wikipedia.org/w/api.php';
const searchSize = 100;
const minSourceBytes = 40_000;

const articleTopics: Record<Topic, string> = {
  Life: 'food-and-drink|fashion',
  Health: 'medicine-and-health',
  Sport: 'sports',
  History: 'history',
  Science: 'biology|chemistry|physics|space|earth-and-environment',
  Culture: 'music|visual-arts|books|films|architecture',
};

const backMatter = /\n==+\s*(See also|Notes|References|Further reading|External links|Bibliography|Sources|Citations|Footnotes)\s*==+[\s\S]*$/;

export async function findWikipediaArticle(topic: Topic, alreadyPublished: Set<string>): Promise<WikipediaArticle | undefined> {
  const hit = pickSearchHit(await searchTopic(topic), alreadyPublished);
  return hit && fetchArticle(hit.title);
}

export function pickSearchHit(hits: SearchHit[], alreadyPublished: Set<string>): SearchHit | undefined {
  return hits.find((hit) => hit.length >= minSourceBytes && !alreadyPublished.has(hit.url) && !unsuitableTitle.test(hit.title));
}

export function articleText(extract: string): string {
  return extract.replace(backMatter, '').trim();
}

async function searchTopic(topic: Topic): Promise<SearchHit[]> {
  const response = await fetchJson<SearchResponse>(
    apiUrl({
      generator: 'search',
      gsrsearch: `articletopic:${articleTopics[topic]} -articletopic:biography incategory:Featured_articles|Good_articles`,
      gsrsort: 'incoming_links_desc',
      gsrlimit: String(searchSize),
      prop: 'info',
      inprop: 'url',
    }),
  );
  const pages = response.query?.pages ?? [];
  return pages
    .toSorted((a, b) => a.index - b.index)
    .map((page) => ({ title: page.title, url: page.canonicalurl, length: page.length }));
}

async function fetchArticle(title: string): Promise<WikipediaArticle> {
  const response = await fetchJson<ArticleResponse>(
    apiUrl({ prop: 'extracts|info|revisions', explaintext: '1', inprop: 'url', rvprop: 'timestamp', titles: title }),
  );
  const [page] = response.query.pages;
  return { title: page.title, url: page.canonicalurl, revised: page.revisions[0].timestamp, text: articleText(page.extract) };
}

function apiUrl(params: Record<string, string>): string {
  const query = new URLSearchParams({ action: 'query', format: 'json', formatversion: '2', ...params });
  return `${api}?${query}`;
}
