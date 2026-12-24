export const feedTopics = ['Life', 'Health', 'Sport', 'History', 'Science', 'Culture'] as const;

export const scienceTopics = ['Space', 'Health', 'Nature', 'Technology', 'Humans', 'Mind', 'Environment', 'Earth', 'Physics', 'Chemistry'] as const;

export type FeedTopic = (typeof feedTopics)[number];

export type ScienceTopic = (typeof scienceTopics)[number];

type EarlierEssayTopic = 'Habits' | 'Relationships' | 'Modern life' | 'Work & study' | 'Curious questions';

export type Topic = FeedTopic | ScienceTopic | EarlierEssayTopic;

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

export interface Inspiration {
  title: string;
  url: string;
  publisher: string;
}

export interface EssayIssue extends IssueBase, Readable {
  format: 'essay';
  takeaway: string;
  questions: string[];
  inspiration?: Inspiration;
  photo?: Photo;
}

export type Issue = FullTextIssue | AdaptedIssue | SummaryIssue | EssayIssue;
