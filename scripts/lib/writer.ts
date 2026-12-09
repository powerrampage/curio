import Anthropic from '@anthropic-ai/sdk';
import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod';
import { z } from 'zod';
import type { EssayTopic } from '../../src/lib/types.ts';
import { countWords } from './clean.ts';

const model = 'claude-haiku-5-5';
const minWords = 350;
const maxWords = 1000;
const questionCount = 3;

const draftFormat = z.object({
  title: z.string(),
  dek: z.string(),
  sections: z.array(z.object({ heading: z.string(), paragraphs: z.array(z.string()) })),
  takeaway: z.string(),
  questions: z.array(z.string()),
  photoQuery: z.string(),
});

export type Draft = z.infer<typeof draftFormat>;

export interface Essay {
  title: string;
  dek: string;
  html: string;
  wordCount: number;
  takeaway: string;
  questions: string[];
  photoQuery: string;
}

export interface Writer {
  write(topic: EssayTopic, publishedTitles: string[]): Promise<Essay>;
}

const themes: Record<EssayTopic, string> = {
  Mind: 'how we think and feel: overthinking, comparing ourselves with others, self-worth, boredom, regret, gratitude, being kind to yourself',
  Habits:
    'growing as a person: focus, discipline, motivation, the comfort zone, procrastination, small daily routines, starting again after failure',
  Relationships:
    'the people in our lives: friendship, family, saying no, healthy boundaries, loneliness, forgiveness, letting people go',
  'Modern life':
    'life today: social media, phones and attention, the right to be offline, always being in a hurry, shopping, city life, too much information',
  'Work & study': 'learning and success: talent and effort, failure, studying smarter, ambition, money habits, finding meaning in work',
  'Curious questions':
    'one everyday "why do we…?" question about the body, the mind or the world, such as why we want cold water after something sweet or why yawning is contagious',
};

const instructions = `You write today's article for a daily reading app, in the style of short, popular magazine posts about everyday life and personal growth.
The readers are adults preparing for the IELTS exam. Most of them rarely read for fun, but they will read something that feels like it is about them.

Choosing the subject:
- Pick one specific, relatable idea within today's theme that makes a reader think "this is about me".
- Good titles are a clear claim or a question, like "The Right to Be Offline", "It's Okay to Be Selfish", "Fast Life: Why Are We Always in a Hurry?" or "The Comfort Zone Trap".
- Do not repeat or closely echo any of the published titles.

Style:
- Talk to the reader as "you" and "we". Be warm, honest and a little bold, never preachy.
- Open with a hook: a short everyday scene with a made-up first name, a surprising question, or a picture the reader can imagine.
- Write clear English at B1 to B2 level: short sentences and paragraphs of two to four sentences.
- Use natural vocabulary an IELTS candidate would want to borrow: strong collocations, phrasal verbs and linking phrases. Make every less common word clear from the sentence around it.
- Put 5 to 8 of those useful words or phrases in bold with **double asterisks** the first time they appear. Bold only the word or phrase, never a whole sentence.
- Use concrete examples from everyday life: phones, study, work, friends, family.
- Before the end, show the other side or the limit of the idea.
- Length: 450 to 700 words.

Honesty:
- Write about ideas and everyday experience, not news. Never invent statistics, percentages, dates, studies, experts or quotes. Say "many psychologists believe…" only about ideas that are widely accepted.
- For curious questions, explain only well-established science in simple words, and say so when scientists are not sure.
- Give no medical, financial or legal advice beyond common sense.

Fields:
- title: short and memorable, in Title Case.
- dek: one tagline sentence under the title, such as "What you water grows, what you ignore fades."
- sections: an opening section whose heading is an empty string, then 3 or 4 sections with short, plain headings.
- takeaway: one memorable closing sentence the reader could carry through the day, not repeated in the sections.
- questions: ${questionCount} short "food for thought" questions that invite the reader to reflect and would also work as IELTS speaking questions.
- photoQuery: 2 to 4 English words for a calm, real-life photo that suits the article, describing a visible scene with no text or famous people, such as "woman reading by window".`;

export function claudeWriter(client = new Anthropic()): Writer {
  return {
    async write(topic, publishedTitles) {
      const published = publishedTitles.length > 0 ? publishedTitles.map((title) => `- ${title}`).join('\n') : 'None yet.';
      const content = `Today's theme: ${topic}, meaning ${themes[topic]}.\n\nPublished titles:\n${published}`;
      return toEssay(await draft(client, content));
    },
  };
}

async function draft(client: Anthropic, content: string): Promise<Draft> {
  const response = await client.messages.parse({
    model,
    max_tokens: 16000,
    system: instructions,
    output_config: { effort: 'medium', format: zodOutputFormat(draftFormat) },
    messages: [{ role: 'user', content }],
  });
  if (response.stop_reason !== 'end_turn' || !response.parsed_output) {
    throw new Error(`Claude stopped early (${response.stop_reason})`);
  }
  return response.parsed_output;
}

export function toEssay(draft: Draft): Essay {
  const html = draft.sections.map(sectionHtml).join('');
  const wordCount = countWords(html);
  if (wordCount < minWords || wordCount > maxWords) {
    throw new Error(`Essay has ${wordCount} words, expected ${minWords}–${maxWords}`);
  }
  return {
    title: plain(draft.title),
    dek: plain(draft.dek),
    html,
    wordCount,
    takeaway: plain(draft.takeaway),
    questions: draft.questions.map(plain).filter(Boolean).slice(0, questionCount),
    photoQuery: plain(draft.photoQuery),
  };
}

function sectionHtml(section: Draft['sections'][number]): string {
  const heading = plain(section.heading) ? `<h2>${escapeHtml(plain(section.heading))}</h2>` : '';
  const paragraphs = section.paragraphs
    .map((paragraph) => paragraph.trim())
    .filter(Boolean)
    .map((paragraph) => `<p>${withBold(escapeHtml(paragraph))}</p>`);
  return heading + paragraphs.join('');
}

function withBold(html: string): string {
  return html.replaceAll(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replaceAll('**', '');
}

function plain(text: string): string {
  return text.replaceAll('**', '').trim();
}

function escapeHtml(text: string): string {
  return text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}
