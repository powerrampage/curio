import type { License, Topic } from '../../src/lib/types.ts';

export interface Publisher {
  name: string;
  license: License;
  minWords: number;
  counterPixelUrl?: (articleUrl: string) => string | undefined;
  topicFor?: (categories: string[]) => Topic;
}

export interface FullTextSource {
  url: string;
  publisher: Publisher;
  topic?: Topic;
}

export interface SummarySource {
  url: string;
  publisher: string;
}

const theConversation: Publisher = {
  name: 'The Conversation',
  minWords: 900,
  license: {
    name: 'CC BY-ND 4.0',
    url: 'https://creativecommons.org/licenses/by-nd/4.0/',
  },
  counterPixelUrl: conversationCounterPixel,
};

const nasa: Publisher = {
  name: 'NASA',
  minWords: 650,
  license: {
    name: 'Public domain (NASA media guidelines)',
    url: 'https://www.nasa.gov/nasa-brand-center/images-and-media/',
  },
  topicFor: nasaTopic,
};

export const fullTextSources: FullTextSource[] = [
  { url: 'https://theconversation.com/us/topics/science-6/articles.atom', publisher: theConversation, topic: 'Science' },
  { url: 'https://theconversation.com/us/health/articles.atom', publisher: theConversation, topic: 'Health' },
  { url: 'https://theconversation.com/us/environment/articles.atom', publisher: theConversation, topic: 'Environment' },
  { url: 'https://theconversation.com/us/arts/articles.atom', publisher: theConversation, topic: 'Culture' },
  { url: 'https://www.nasa.gov/feed/', publisher: nasa },
  { url: 'https://science.nasa.gov/feed/', publisher: nasa },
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

function nasaTopic(categories: string[]): Topic {
  const isAboutEarth = categories.some((category) => /earth|climate|weather|ocean|landsat/i.test(category));
  return isAboutEarth ? 'Environment' : 'Space';
}
