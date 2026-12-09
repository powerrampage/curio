export const feedTopics = ['Life', 'Health', 'Sport', 'History', 'Science', 'Culture'] as const;

export const essayTopics = ['Mind', 'Habits', 'Relationships', 'Modern life', 'Work & study', 'Curious questions'] as const;

export type FeedTopic = (typeof feedTopics)[number];

export type EssayTopic = (typeof essayTopics)[number];

export type Topic = FeedTopic | EssayTopic;

export interface License {
  name: string;
  url: string;
}

export interface Photo {
  url: string;
  alt: string;
  color: string;
  photographer: string;
  photographerUrl: string;
  sourceUrl: string;
}

interface IssueBase {
  date: string;
  title: string;
  topic: Topic;
  summary: string;
}

interface SourcedIssue extends IssueBase {
  url: string;
  publisher: string;
  authors: string[];
  published: string;
}

interface Readable {
  wordCount: number;
  readingMinutes: number;
  html: string;
}

export interface FullTextIssue extends SourcedIssue, Readable {
  format: 'full-text';
  license: License;
  counterPixelUrl?: string;
}

export interface AdaptedIssue extends SourcedIssue, Readable {
  format: 'adapted';
  license: License;
  sourceTitle: string;
}

export interface SummaryIssue extends SourcedIssue {
  format: 'summary';
}

export interface EssayIssue extends IssueBase, Readable {
  format: 'essay';
  takeaway: string;
  questions: string[];
  photo?: Photo;
}

export type Issue = FullTextIssue | AdaptedIssue | SummaryIssue | EssayIssue;
