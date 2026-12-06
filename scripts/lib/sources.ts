import type { License, Topic } from '../../src/lib/types.ts';

export interface Publisher {
  name: string;
  license: License;
  counterPixelUrl?: (articleUrl: string) => string | undefined;
}

export interface FullTextSource {
  url: string;
  publisher: Publisher;
  topic: Topic;
}

export interface SummarySource {
  url: string;
  publisher: string;
}

const theConversation: Publisher = {
  name: 'The Conversation',
  license: {
    name: 'CC BY-ND 4.0',
    url: 'https://creativecommons.org/licenses/by-nd/4.0/',
  },
  counterPixelUrl: conversationCounterPixel,
};

export const fullTextSources: FullTextSource[] = [
  { url: 'https://theconversation.com/us/topics/science-6/articles.atom', publisher: theConversation, topic: 'Science' },
  { url: 'https://theconversation.com/us/health/articles.atom', publisher: theConversation, topic: 'Health' },
  { url: 'https://theconversation.com/us/environment/articles.atom', publisher: theConversation, topic: 'Environment' },
  { url: 'https://theconversation.com/us/arts/articles.atom', publisher: theConversation, topic: 'Culture' },
];

export const summarySources: SummarySource[] = [
  { url: 'https://www.sciencedaily.com/rss/top/science.xml', publisher: 'ScienceDaily' },
  { url: 'https://www.bbc.com/future/feed.rss', publisher: 'BBC Future' },
];

function conversationCounterPixel(articleUrl: string): string | undefined {
  const articleId = articleUrl.match(/-(\d+)\/?$/)?.[1];
  if (!articleId) return undefined;
  return `https://counter.theconversation.com/content/${articleId}/count.gif?distributor=republish-lightbox-basic`;
}
