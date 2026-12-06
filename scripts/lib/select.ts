import { topics, type Topic } from '../../src/lib/types.ts';
import type { Candidate } from './candidates.ts';

const minWords = 900;
const maxWords = 2100;
const minReadingEase = 30;
const maxAgeDays = 10;
const dayMs = 24 * 60 * 60 * 1000;

const unsuitableTitle = /\blive\b|week in review|newsletter|podcast|quiz|election|trump|biden|congress|senate|parliament|tariff/i;

export function pickArticle(candidates: Candidate[], issueDate: string, alreadyPublished: Set<string>): Candidate | undefined {
  const eligible = candidates.filter((candidate) => isEligible(candidate, issueDate, alreadyPublished));
  for (const topic of topicRotationFor(issueDate)) {
    const easiest = easiestFirst(eligible.filter((candidate) => candidate.topic === topic))[0];
    if (easiest) return easiest;
  }
  return undefined;
}

export function topicRotationFor(issueDate: string): Topic[] {
  const dayNumber = Math.floor(Date.parse(issueDate) / dayMs);
  const start = dayNumber % topics.length;
  return [...topics.slice(start), ...topics.slice(0, start)];
}

function isEligible(candidate: Candidate, issueDate: string, alreadyPublished: Set<string>): boolean {
  return (
    !alreadyPublished.has(candidate.url) &&
    !unsuitableTitle.test(candidate.title) &&
    candidate.wordCount >= minWords &&
    candidate.wordCount <= maxWords &&
    candidate.readingEase >= minReadingEase &&
    isRecent(candidate.published, issueDate, maxAgeDays)
  );
}

function isRecent(published: string, issueDate: string, days: number): boolean {
  const ageMs = Date.parse(issueDate) + dayMs - Date.parse(published);
  return ageMs >= 0 && ageMs <= days * dayMs;
}

function easiestFirst(candidates: Candidate[]): Candidate[] {
  return newestFirst(candidates).sort((a, b) => b.readingEase - a.readingEase);
}

function newestFirst(items: Candidate[]): Candidate[] {
  return [...items].sort((a, b) => b.published.localeCompare(a.published));
}
