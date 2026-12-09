import type { FeedTopic, License } from '../../src/lib/types.ts';

interface SourceBase {
  url: string;
  publisher: string;
  topic: FeedTopic;
  maxAgeDays: number;
}

export interface FullTextSource extends SourceBase {
  format: 'full-text';
  license: License;
  counterPixelUrl?: (articleUrl: string) => string | undefined;
}

export interface SummarySource extends SourceBase {
  format: 'summary';
}

export type Source = FullTextSource | SummarySource;

const evergreen = 3650;

const usGovernmentWork: License = {
  name: 'Public domain (U.S. government work)',
  url: 'https://www.loc.gov/legal/',
};

const conversation = {
  format: 'full-text',
  publisher: 'The Conversation',
  license: { name: 'CC BY-ND 4.0', url: 'https://creativecommons.org/licenses/by-nd/4.0/' },
  counterPixelUrl: conversationCounterPixel,
  maxAgeDays: 14,
} as const;

const globalVoices = {
  format: 'full-text',
  publisher: 'Global Voices',
  license: { name: 'CC BY 3.0', url: 'https://creativecommons.org/licenses/by/3.0/' },
} as const;

export const sources: Source[] = [
  { format: 'summary', publisher: 'NPR Life Kit', topic: 'Life', maxAgeDays: 14, url: 'https://feeds.npr.org/510338/podcast.xml' },
  { format: 'summary', publisher: 'The Guardian', topic: 'Life', maxAgeDays: 3, url: 'https://www.theguardian.com/lifeandstyle/rss' },

  { ...conversation, topic: 'Health', url: 'https://theconversation.com/us/health/articles.atom' },
  { format: 'summary', publisher: 'NPR', topic: 'Health', maxAgeDays: 7, url: 'https://feeds.npr.org/1128/rss.xml' },
  { format: 'summary', publisher: 'The Guardian', topic: 'Health', maxAgeDays: 7, url: 'https://www.theguardian.com/lifeandstyle/health-and-wellbeing/rss' },

  {
    format: 'full-text',
    publisher: 'Library of Congress',
    license: usGovernmentWork,
    topic: 'Sport',
    maxAgeDays: evergreen,
    url: 'https://blogs.loc.gov/headlinesandheroes/category/sports/feed/',
  },
  { ...globalVoices, topic: 'Sport', maxAgeDays: 180, url: 'https://globalvoices.org/-/topics/sport/feed/' },
  { format: 'summary', publisher: 'NPR', topic: 'Sport', maxAgeDays: 7, url: 'https://feeds.npr.org/1055/rss.xml' },
  { format: 'summary', publisher: 'The Guardian', topic: 'Sport', maxAgeDays: 3, url: 'https://www.theguardian.com/sport/rss' },

  {
    format: 'full-text',
    publisher: 'Library of Congress',
    license: usGovernmentWork,
    topic: 'History',
    maxAgeDays: evergreen,
    url: 'https://blogs.loc.gov/headlinesandheroes/feed/',
  },

  { ...conversation, topic: 'Science', url: 'https://theconversation.com/us/topics/science-6/articles.atom' },
  { format: 'summary', publisher: 'BBC Future', topic: 'Science', maxAgeDays: 7, url: 'https://www.bbc.com/future/feed.rss' },

  {
    format: 'full-text',
    publisher: 'Library of Congress',
    license: usGovernmentWork,
    topic: 'Culture',
    maxAgeDays: evergreen,
    url: 'https://blogs.loc.gov/inside_adams/feed/',
  },
  { ...conversation, topic: 'Culture', url: 'https://theconversation.com/us/arts/articles.atom' },
];

function conversationCounterPixel(articleUrl: string): string | undefined {
  const articleId = articleUrl.match(/-(\d+)\/?$/)?.[1];
  if (!articleId) return undefined;
  return `https://counter.theconversation.com/content/${articleId}/count.gif?distributor=republish-lightbox-basic`;
}
