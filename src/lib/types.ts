export const topics = ['Life', 'Health', 'Sport', 'History', 'Science', 'Culture'] as const;

export type Topic = (typeof topics)[number];

export interface License {
  name: string;
  url: string;
}

interface IssueBase {
  date: string;
  title: string;
  url: string;
  publisher: string;
  authors: string[];
  published: string;
  topic: Topic;
  summary: string;
}

export interface FullTextIssue extends IssueBase {
  format: 'full-text';
  wordCount: number;
  readingMinutes: number;
  html: string;
  license: License;
  counterPixelUrl?: string;
}

export interface SummaryIssue extends IssueBase {
  format: 'summary';
}

export type Issue = FullTextIssue | SummaryIssue;
