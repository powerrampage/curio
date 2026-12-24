import Anthropic from '@anthropic-ai/sdk';
import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod';
import { z } from 'zod';
import type { ScienceTopic } from '../../src/lib/types.ts';
import { countWords } from './clean.ts';
import type { Spark } from './newscientist.ts';

const model = 'claude-haiku-5-5';
const minWords = 350;
const maxWords = 1000;
const questionCount = 3;

const draftFormat = z.object({
  pick: z.number().int(),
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

export interface Explainer {
  spark: Spark;
  essay: Essay;
}

export interface Writer {
  write(topic: ScienceTopic, sparks: Spark[], publishedTitles: string[]): Promise<Explainer>;
}

const instructions = `You write today's article for a daily reading app, in the style of short, popular magazine posts.
The readers are adults preparing for the IELTS exam. Most of them rarely read for fun, but they will read something that makes them curious or feels connected to their own life.

You get a numbered list of recent New Scientist headlines, each with its one-sentence summary, all on today's subject.

Choosing the story:
- pick: the number of the story an ordinary reader would most want to read about: surprising, useful or connected to everyday life.
- Skip book and film picks, opinion columns, reviews, and stories that need a lot of specialist background to enjoy.
- Do not choose a story that repeats a subject among the published titles.

Facts:
- The summary is all you know about the new study. State its finding only as the summary does, and attribute it, for example "scientists have found" or "a new study suggests". Never add names, numbers, places, dates, methods or quotes about it.
- Spend most of the article on the background a curious reader needs and on why the finding matters to people, using only well-established science. Say so when scientists are not sure.
- Write everything in your own words. Do not copy the headline or the summary.
- Give no medical, financial or legal advice beyond common sense.

Style:
- Talk to the reader as "you" and "we". Be warm, clear and curious, never dry.
- Open with a hook: a surprising question, an everyday moment, or a picture the reader can imagine.
- Write clear English at B1 to B2 level: short sentences and paragraphs of two to four sentences.
- Explain every technical term in plain words the first time it appears.
- Use natural vocabulary an IELTS candidate would want to borrow: strong collocations, phrasal verbs and linking phrases. Make every less common word clear from the sentence around it.
- Put 5 to 8 of those useful words or phrases in bold with **double asterisks** the first time they appear. Bold only the word or phrase, never a whole sentence.
- Length: 450 to 700 words.

Fields:
- title: short and memorable, in Title Case, different from the New Scientist headline.
- dek: one tagline sentence under the title.
- sections: an opening section whose heading is an empty string, then 3 or 4 sections with short, plain headings.
- takeaway: one memorable closing sentence the reader could carry through the day, not repeated in the sections.
- questions: ${questionCount} short "food for thought" questions that invite the reader to reflect and would also work as IELTS speaking questions.
- photoQuery: 2 to 4 English words for a real-life photo that suits the article, describing a visible scene with no text or famous people, such as "night sky over mountains".
- Do not mention New Scientist; the app credits it.`;

export function claudeWriter(client = new Anthropic()): Writer {
  return {
    async write(topic, sparks, publishedTitles) {
      const stories = sparks.map((spark, index) => `${index + 1}. ${spark.title}\n   ${spark.summary}`).join('\n');
      const published = publishedTitles.length > 0 ? publishedTitles.map((title) => `- ${title}`).join('\n') : 'None yet.';
      const content = `Today's subject: ${topic}\n\nStories:\n${stories}\n\nPublished titles:\n${published}`;
      const result = await draft(client, content);
      return { spark: sparks[result.pick - 1] ?? sparks[0], essay: toEssay(result) };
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
