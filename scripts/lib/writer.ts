import Anthropic from '@anthropic-ai/sdk';
import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod';
import { z } from 'zod';
import type { Topic } from '../../src/lib/types.ts';
import { countWords } from './clean.ts';
import type { SearchHit, WikipediaArticle } from './wikipedia.ts';

const model = 'claude-haiku-5-5';
const minWords = 700;
const maxWords = 1800;

const choiceFormat = z.object({ number: z.number().int() });

const adaptationFormat = z.object({
  headline: z.string(),
  dek: z.string(),
  sections: z.array(z.object({ heading: z.string(), paragraphs: z.array(z.string()) })),
});

export type Adaptation = z.infer<typeof adaptationFormat>;

export interface AdaptedArticle {
  headline: string;
  dek: string;
  html: string;
  wordCount: number;
}

export interface Writer {
  choose(hits: SearchHit[], topic: Topic): Promise<SearchHit>;
  adapt(article: WikipediaArticle): Promise<AdaptedArticle>;
}

const readers =
  'The readers are adults preparing for the IELTS exam. Most of them rarely read for fun, but they will happily read something that makes them curious.';

const choosingInstructions = `You choose the subject of today's story for a daily reading app. ${readers}

Pick the subject that such a reader is most likely to want to read about for six minutes: surprising, human, useful or connected to everyday life.
Avoid subjects that would mostly be lists, statistics, business or club histories, or grim events, unless the story behind them is remarkable.
Answer with the number of your choice.`;

const writingInstructions = `You turn an encyclopedia article into today's story for a daily reading app. ${readers}

Facts:
- Use only facts stated in the article. Never add facts, numbers, dates, names, quotes or examples that are not in it. If a detail is unclear, leave it out.
- Choose the most surprising, human and useful parts. You do not need to cover everything.

Style:
- Open with a hook: a surprising fact, a question or a small scene built from the article.
- Write clear English at about B2 level: mostly short sentences and paragraphs of two to four sentences.
- Use natural, useful vocabulary that an IELTS candidate would want to borrow, such as strong collocations ("play a key role", "a turning point", "widely regarded as") and linking phrases ("as a result", "on the other hand"). Make the meaning of any less common word clear from the sentence around it.
- Explain any technical term in plain words the first time it appears.
- Avoid jargon, long lists of names or numbers, and dense statistics.
- Length: 900 to 1,300 words.

Structure:
- An opening section whose heading is an empty string, then 3 to 5 sections with short, intriguing headings.
- End with a short paragraph that leaves the reader something to think about, without adding new facts.
- headline: short, inviting and accurate.
- dek: one or two sentences that make someone want to read on.
- Do not mention Wikipedia, the article, or that this is a rewrite.`;

export function claudeWriter(client = new Anthropic()): Writer {
  return {
    async choose(hits, topic) {
      const options = hits.map((hit, index) => `${index + 1}. ${hit.title}${hit.description ? ` (${hit.description})` : ''}`);
      const choice = await ask(client, choosingInstructions, `Topic: ${topic}\n\n${options.join('\n')}`, choiceFormat, 'low');
      return hits[choice.number - 1] ?? hits[0];
    },

    async adapt(article) {
      const content = `<article>\n# ${article.title}\n\n${article.text}\n</article>`;
      return toAdaptedArticle(await ask(client, writingInstructions, content, adaptationFormat, 'medium'));
    },
  };
}

async function ask<T>(
  client: Anthropic,
  system: string,
  content: string,
  format: z.ZodType<T>,
  effort: 'low' | 'medium',
): Promise<T> {
  const response = await client.messages.parse({
    model,
    max_tokens: 16000,
    system,
    output_config: { effort, format: zodOutputFormat(format) },
    messages: [{ role: 'user', content }],
  });
  if (response.stop_reason !== 'end_turn' || !response.parsed_output) {
    throw new Error(`Claude stopped early (${response.stop_reason})`);
  }
  return response.parsed_output;
}

export function toAdaptedArticle(adaptation: Adaptation): AdaptedArticle {
  const html = adaptation.sections.map(sectionHtml).join('');
  const wordCount = countWords(html);
  if (wordCount < minWords || wordCount > maxWords) {
    throw new Error(`Adaptation has ${wordCount} words, expected ${minWords}–${maxWords}`);
  }
  return { headline: adaptation.headline.trim(), dek: adaptation.dek.trim(), html, wordCount };
}

function sectionHtml(section: Adaptation['sections'][number]): string {
  const heading = section.heading.trim() ? `<h2>${escapeHtml(section.heading.trim())}</h2>` : '';
  const paragraphs = section.paragraphs
    .map((paragraph) => paragraph.trim())
    .filter(Boolean)
    .map((paragraph) => `<p>${escapeHtml(paragraph)}</p>`);
  return heading + paragraphs.join('');
}

function escapeHtml(text: string): string {
  return text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}
