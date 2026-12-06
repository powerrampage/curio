import type Anthropic from '@anthropic-ai/sdk';
import { describe, expect, it } from 'vitest';
import { toAdaptedIssue } from '../lib/issue.ts';
import type { SearchHit } from '../lib/wikipedia.ts';
import { claudeWriter, toAdaptedArticle, type Adaptation } from '../lib/writer.ts';

const article = { title: 'Tea', url: 'https://en.wikipedia.org/wiki/Tea', revised: '2026-12-01T08:00:00Z', text: 'Tea is a drink.' };
const tenWordSentence = 'Tea is one of the most loved drinks on earth. ';

function adaptation(wordsPerParagraph = 100): Adaptation {
  const paragraph = tenWordSentence.repeat(wordsPerParagraph / 10).trim();
  return {
    headline: ' The leaf that warmed the world ',
    dek: 'How a plant became a habit.',
    sections: [
      { heading: '', paragraphs: [paragraph, paragraph, paragraph] },
      { heading: 'Milk & <sugar>', paragraphs: [paragraph, paragraph, paragraph, paragraph, paragraph, '  '] },
    ],
  };
}

const hits: SearchHit[] = ['Tea', 'Salt'].map((title) => ({ title, description: '', url: `https://en.wikipedia.org/wiki/${title}`, length: 60_000 }));

function fakeClient(parsed_output: object | null, stop_reason = 'end_turn'): Anthropic {
  return { messages: { parse: async () => ({ stop_reason, parsed_output }) } } as unknown as Anthropic;
}

describe('toAdaptedArticle', () => {
  it('renders sections as escaped paragraphs and headings', () => {
    const adapted = toAdaptedArticle(adaptation());

    expect(adapted.headline).toBe('The leaf that warmed the world');
    expect(adapted.wordCount).toBe(8 * 100 + 3);
    expect(adapted.html.startsWith('<p>Tea is one')).toBe(true);
    expect(adapted.html).toContain('<h2>Milk &amp; &lt;sugar&gt;</h2><p>');
    expect(adapted.html).not.toContain('<p></p>');
  });

  it('rejects a story that is too short or too long', () => {
    expect(() => toAdaptedArticle(adaptation(50))).toThrow('has 403 words');
    expect(() => toAdaptedArticle(adaptation(300))).toThrow('has 2403 words');
  });
});

describe('claudeWriter', () => {
  it('returns the subject Claude picked by number', async () => {
    expect((await claudeWriter(fakeClient({ number: 2 })).choose(hits, 'Life')).title).toBe('Salt');
  });

  it('falls back to the first subject when the number is out of range', async () => {
    expect((await claudeWriter(fakeClient({ number: 9 })).choose(hits, 'Life')).title).toBe('Tea');
  });

  it('returns the adapted story', async () => {
    expect((await claudeWriter(fakeClient(adaptation())).adapt(article)).dek).toBe('How a plant became a habit.');
  });

  it('fails when Claude stops early', async () => {
    await expect(claudeWriter(fakeClient(null, 'refusal')).adapt(article)).rejects.toThrow('stopped early (refusal)');
  });
});

describe('toAdaptedIssue', () => {
  it('credits the Wikipedia article under its licence', () => {
    const issue = toAdaptedIssue(article, toAdaptedArticle(adaptation()), 'Life', '2026-12-06');

    expect(issue).toMatchObject({
      format: 'adapted',
      title: 'The leaf that warmed the world',
      sourceTitle: 'Tea',
      url: 'https://en.wikipedia.org/wiki/Tea',
      publisher: 'Wikipedia',
      readingMinutes: 4,
      license: { name: 'CC BY-SA 4.0' },
    });
  });
});
