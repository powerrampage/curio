import type Anthropic from '@anthropic-ai/sdk';
import { describe, expect, it } from 'vitest';
import { adaptArticle, toAdaptedArticle, type Adaptation } from '../lib/adapt.ts';
import { toAdaptedIssue } from '../lib/issue.ts';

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

function fakeClient(response: object): Anthropic {
  return { messages: { parse: async () => response } } as unknown as Anthropic;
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

describe('adaptArticle', () => {
  it('returns the parsed story', async () => {
    const client = fakeClient({ stop_reason: 'end_turn', parsed_output: adaptation() });

    expect((await adaptArticle(article, client)).dek).toBe('How a plant became a habit.');
  });

  it('fails when the model stops early', async () => {
    const client = fakeClient({ stop_reason: 'refusal', parsed_output: null });

    await expect(adaptArticle(article, client)).rejects.toThrow('stopped early (refusal)');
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
