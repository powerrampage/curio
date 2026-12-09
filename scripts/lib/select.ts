import { feedTopics, type FeedTopic } from '../../src/lib/types.ts';
import type { Candidate } from './candidates.ts';

const minWords = 400;
const maxWords = 2100;
const minReadingEase = 30;
const comfortableReadingEase = 50;
const dayMs = 24 * 60 * 60 * 1000;

const unsuitableTitle = /\blive\b|week in review|newsletter|podcast|quiz|election|trump|biden|congress|senate|parliament|tariff/i;
const unsuitableUrl = /\/live\//;

export function pickArticle(candidates: Candidate[], issueDate: string, alreadyPublished: Set<string>): Candidate | undefined {
  const eligible = candidates.filter((candidate) => isEligible(candidate, issueDate, alreadyPublished));
  for (const topic of topicRotationFor(issueDate)) {
    const pick = bestForTopic(eligible.filter((candidate) => candidate.source.topic === topic));
    if (pick) return pick;
  }
  return undefined;
}

export function topicRotationFor(issueDate: string): FeedTopic[] {
  return rotationFor(feedTopics, issueDate);
}

export function rotationFor<T>(items: readonly T[], issueDate: string): T[] {
  const dayNumber = Math.floor(Date.parse(issueDate) / dayMs);
  const start = dayNumber % items.length;
  return [...items.slice(start), ...items.slice(0, start)];
}

function bestForTopic(candidates: Candidate[]): Candidate | undefined {
  const fullText = easiestFirst(candidates.filter(isFullText));
  const summaries = newestFirst(candidates.filter((candidate) => !isFullText(candidate)));
  const comfortable = fullText.find((candidate) => candidate.readingEase >= comfortableReadingEase);
  return comfortable ?? summaries[0] ?? fullText[0];
}

function isEligible(candidate: Candidate, issueDate: string, alreadyPublished: Set<string>): boolean {
  return (
    !alreadyPublished.has(candidate.url) &&
    !unsuitableTitle.test(candidate.title) &&
    !unsuitableUrl.test(candidate.url) &&
    isRecent(candidate.published, issueDate, candidate.source.maxAgeDays) &&
    (isFullText(candidate) ? isReadableLength(candidate) : candidate.summary !== '')
  );
}

function isReadableLength(candidate: Candidate): boolean {
  return candidate.wordCount >= minWords && candidate.wordCount <= maxWords && candidate.readingEase >= minReadingEase;
}

function isFullText(candidate: Candidate): boolean {
  return candidate.source.format === 'full-text';
}

function isRecent(published: string, issueDate: string, days: number): boolean {
  const ageMs = Date.parse(issueDate) + dayMs - Date.parse(published);
  return ageMs >= 0 && ageMs <= days * dayMs;
}

function easiestFirst(candidates: Candidate[]): Candidate[] {
  return newestFirst(candidates).sort((a, b) => b.readingEase - a.readingEase);
}

function newestFirst(candidates: Candidate[]): Candidate[] {
  return [...candidates].sort((a, b) => b.published.localeCompare(a.published));
}
