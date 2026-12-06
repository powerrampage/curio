import Anthropic from '@anthropic-ai/sdk';
import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod';
import { z } from 'zod';
import { countWords } from './clean.ts';
import type { WikipediaArticle } from './wikipedia.ts';

const model = 'claude-haiku-5-5';
const minWords = 800;
const maxWords = 2000;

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

const instructions = `You turn encyclopedia articles into an easy, enjoyable magazine story for curious adults.

Rules:
- Use only facts stated in the article. Never add facts, numbers, dates, names, quotes or examples that are not in it. If a detail is unclear, leave it out.
- Write 1,000 to 1,500 words in plain, warm English: short sentences, everyday words, and a quick explanation of any technical term.
- Choose the most surprising and useful parts. You do not need to cover everything.
- Start with an opening section whose heading is an empty string, then 3 to 5 sections with short headings.
- headline: a short, inviting title that stays accurate.
- dek: one or two sentences that make someone want to read on.
- Do not mention Wikipedia, the article, or that this is a rewrite.`;

export async function adaptArticle(article: WikipediaArticle, client = new Anthropic()): Promise<AdaptedArticle> {
  const response = await client.messages.parse({
    model,
    max_tokens: 16000,
    system: instructions,
    output_config: { effort: 'medium', format: zodOutputFormat(adaptationFormat) },
    messages: [{ role: 'user', content: `<article>\n# ${article.title}\n\n${article.text}\n</article>` }],
  });

  if (response.stop_reason !== 'end_turn' || !response.parsed_output) {
    throw new Error(`Adaptation of "${article.title}" stopped early (${response.stop_reason})`);
  }
  return toAdaptedArticle(response.parsed_output);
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
