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

interface ReadableIssue extends IssueBase {
  wordCount: number;
  readingMinutes: number;
  html: string;
  license: License;
}

export interface FullTextIssue extends ReadableIssue {
  format: 'full-text';
  counterPixelUrl?: string;
}

export interface AdaptedIssue extends ReadableIssue {
  format: 'adapted';
  sourceTitle: string;
}

export interface SummaryIssue extends IssueBase {
  format: 'summary';
}

export type Issue = FullTextIssue | AdaptedIssue | SummaryIssue;
