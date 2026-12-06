import { XMLParser } from 'fast-xml-parser';

export interface FeedEntry {
  title: string;
  url: string;
  authors: string[];
  published: string;
  summary: string;
  html: string;
}

type XmlRecord = Record<string, unknown>;

const repeatedElements = new Set(['entry', 'author', 'link']);

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '',
  textNodeName: 'text',
  htmlEntities: true,
  parseTagValue: false,
  isArray: (name) => repeatedElements.has(name),
});

export function parseFeed(xml: string): FeedEntry[] {
  const document = parser.parse(xml);
  if (!document.feed) throw new Error('Not an Atom feed');
  return asRecords(document.feed.entry).map(fromAtomEntry);
}

function fromAtomEntry(entry: XmlRecord): FeedEntry {
  return {
    title: text(entry.title),
    url: atomLink(entry.link),
    authors: asRecords(entry.author).map((author) => text(author.name)).filter(Boolean),
    published: toIsoDate(text(entry.published) || text(entry.updated)),
    summary: text(entry.summary),
    html: text(entry.content),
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
