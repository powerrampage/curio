import { XMLParser } from 'fast-xml-parser';

export interface FeedEntry {
  title: string;
  url: string;
  authors: string[];
  published: string;
  categories: string[];
  summary: string;
  html: string;
}

type XmlRecord = Record<string, unknown>;

const repeatedElements = new Set(['item', 'entry', 'category', 'author', 'link', 'dc:creator']);

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '',
  textNodeName: 'text',
  htmlEntities: true,
  parseTagValue: false,
  isArray: (name) => repeatedElements.has(name),
});

export function parseFeed(xml: string): FeedEntry[] {
  const document = parser.parse(repairNamespaceDeclarations(xml));
  if (document.feed) return asRecords(document.feed.entry).map(fromAtomEntry);
  if (document.rss) return asRecords(document.rss.channel?.item).map(fromRssItem);
  throw new Error('Unrecognised feed format');
}

function repairNamespaceDeclarations(xml: string): string {
  return xml.replace(/(xmlns:[\w-]+="[^"]*")(?=[^\s/>])/g, '$1 ');
}

function fromAtomEntry(entry: XmlRecord): FeedEntry {
  return {
    title: text(entry.title),
    url: atomLink(entry.link),
    authors: asRecords(entry.author).map((author) => text(author.name)).filter(Boolean),
    published: toIsoDate(text(entry.published) || text(entry.updated)),
    categories: asRecords(entry.category).map((category) => String(category.term ?? '')).filter(Boolean),
    summary: text(entry.summary),
    html: text(entry.content),
  };
}

function fromRssItem(item: XmlRecord): FeedEntry {
  return {
    title: text(item.title),
    url: asList(item.link).map(text).find(Boolean) ?? '',
    authors: asList(item['dc:creator']).map(text).filter(Boolean),
    published: toIsoDate(text(item.pubDate)),
    categories: asList(item.category).map(text).filter(Boolean),
    summary: text(item.description),
    html: text(item['content:encoded']),
  };
}

function atomLink(links: unknown): string {
  const records = asRecords(links);
  const alternate = records.find((link) => !link.rel || link.rel === 'alternate');
  return String(alternate?.href ?? '');
}

function text(node: unknown): string {
  const value = typeof node === 'object' && node !== null ? (node as XmlRecord).text : node;
  return value === undefined || value === null ? '' : String(value).trim();
}

function asList(value: unknown): unknown[] {
  if (value === undefined || value === null) return [];
  return Array.isArray(value) ? value : [value];
}

function asRecords(value: unknown): XmlRecord[] {
  return asList(value).filter((item): item is XmlRecord => typeof item === 'object' && item !== null);
}

function toIsoDate(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '' : date.toISOString();
}
