export const topics = ['Science', 'Health', 'Space', 'Environment', 'Culture'] as const;

export type Topic = (typeof topics)[number];

export interface License {
  name: string;
  url: string;
}

export interface SummaryLink {
  title: string;
  url: string;
  publisher: string;
  published: string;
  summary: string;
}

export interface Issue {
  date: string;
  title: string;
  url: string;
  publisher: string;
  authors: string[];
  published: string;
  topic: Topic;
  summary: string;
  wordCount: number;
  readingMinutes: number;
  html: string;
  license: License;
  counterPixelUrl?: string;
  alsoWorthReading: SummaryLink[];
}
