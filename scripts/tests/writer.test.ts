import type Anthropic from '@anthropic-ai/sdk';
import { describe, expect, it, vi } from 'vitest';
import { buildEssayIssue, toEssayIssue, type SparkFinder } from '../lib/issue.ts';
import type { Spark } from '../lib/newscientist.ts';
import { toPhoto, type UnsplashPhoto } from '../lib/unsplash.ts';
import { claudeWriter, toEssay, type Draft, type Writer } from '../lib/writer.ts';

const tenWordSentence = 'We check our phones before we get out of bed. ';

function draft(wordsPerParagraph = 50): Draft {
  const paragraph = tenWordSentence.repeat(wordsPerParagraph / 10).trim();
  return {
    pick: 2,
    title: ' The Right to Be **Offline** ',
    dek: 'Why a quiet hour is worth more than a busy one.',
    sections: [
      { heading: '', paragraphs: [`Emma felt **restless** & <tired>. ${paragraph}`, paragraph] },
      { heading: 'A small **experiment**', paragraphs: [paragraph, paragraph, paragraph, paragraph, paragraph, paragraph, '  '] },
    ],
    takeaway: 'Your attention is **yours** to give.',
    questions: ['Could you spend a day offline?', ' ', 'What would you miss most?', 'Why?', 'Who decides?'],
    photoQuery: 'person lying on grass',
  };
}

function fakeClient(parsed_output: object | null, stop_reason = 'end_turn'): Anthropic {
  return { messages: { parse: async () => ({ stop_reason, parsed_output }) } } as unknown as Anthropic;
}

const unsplashPhoto: UnsplashPhoto = {
  alt_description: 'woman lying on green grass',
  color: '#264026',
  urls: { raw: 'https://images.unsplash.com/photo-1?ixid=abc' },
  links: { download_location: 'https://api.unsplash.com/photos/1/download' },
  user: { name: 'Ana Lee', links: { html: 'https://unsplash.com/@ana' } },
};

describe('toEssay', () => {
  it('renders escaped paragraphs with bold phrases', () => {
    const essay = toEssay(draft());

    expect(essay.title).toBe('The Right to Be Offline');
    expect(essay.html.startsWith('<p>Emma felt <strong>restless</strong> &amp; &lt;tired&gt;.')).toBe(true);
    expect(essay.html).toContain('<h2>A small experiment</h2><p>');
    expect(essay.html).not.toContain('<p></p>');
    expect(essay.wordCount).toBe(8 * 50 + 8);
  });

  it('keeps three non-empty questions and a plain takeaway', () => {
    const essay = toEssay(draft());

    expect(essay.questions).toEqual(['Could you spend a day offline?', 'What would you miss most?', 'Why?']);
    expect(essay.takeaway).toBe('Your attention is yours to give.');
  });

  it('rejects an essay that is too short or too long', () => {
    expect(() => toEssay(draft(30))).toThrow('has 248 words');
    expect(() => toEssay(draft(130))).toThrow('has 1048 words');
  });
});

const sparks: Spark[] = ['Phones and sleep', 'Why cats purr'].map((title, index) => ({
  title,
  summary: `${title}, summarised.`,
  url: `https://www.newscientist.com/article/${index}/`,
  published: '2026-12-20T10:00:00.000Z',
}));

describe('claudeWriter', () => {
  it('returns the story Claude picked and the essay it wrote', async () => {
    const { spark, essay } = await claudeWriter(fakeClient(draft())).write('Nature', sparks, []);

    expect(spark.title).toBe('Why cats purr');
    expect(essay.photoQuery).toBe('person lying on grass');
  });

  it('falls back to the first story when the pick is out of range', async () => {
    const { spark } = await claudeWriter(fakeClient({ ...draft(), pick: 9 })).write('Nature', sparks, []);
    expect(spark.title).toBe('Phones and sleep');
  });

  it('fails when Claude stops early', async () => {
    await expect(claudeWriter(fakeClient(null, 'refusal')).write('Mind', sparks, [])).rejects.toThrow('stopped early (refusal)');
  });
});

describe('toPhoto', () => {
  it('sizes the image and credits the photographer with a referral link', () => {
    expect(toPhoto(unsplashPhoto, 'grass')).toEqual({
      url: 'https://images.unsplash.com/photo-1?ixid=abc&auto=format&fit=crop&w=1600&h=900&q=75',
      alt: 'woman lying on green grass',
      color: '#264026',
      photographer: 'Ana Lee',
      photographerUrl: 'https://unsplash.com/@ana?utm_source=curio&utm_medium=referral',
      sourceUrl: 'https://unsplash.com/?utm_source=curio&utm_medium=referral',
    });
  });
});

describe('buildEssayIssue', () => {
  const writer: Writer = { write: async (_topic, [spark]) => ({ spark, essay: toEssay(draft()) }) };
  const request = { date: '2026-12-09', alreadyPublished: new Set<string>(), publishedTitles: [], writer };

  it('moves on to the next subject when one has no fresh stories', async () => {
    const asked: string[] = [];
    const findSparks: SparkFinder = async (topic) => {
      asked.push(topic);
      return asked.length === 1 ? [] : sparks;
    };

    const issue = await buildEssayIssue({ ...request, findSparks });

    expect(asked).toHaveLength(2);
    expect(issue).toMatchObject({
      format: 'essay',
      topic: asked[1],
      title: 'The Right to Be Offline',
      summary: 'Why a quiet hour is worth more than a busy one.',
      inspiration: { title: 'Phones and sleep', url: 'https://www.newscientist.com/article/0/', publisher: 'New Scientist' },
    });
    expect(issue).not.toHaveProperty('photo');
  });

  it('gives up when no subject has a fresh story', async () => {
    expect(await buildEssayIssue({ ...request, findSparks: async () => [] })).toBeUndefined();
  });

  it('publishes without a photo when the photo search fails', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const findPhoto = async () => {
      throw new Error('401 Unauthorized');
    };

    const issue = await buildEssayIssue({ ...request, findSparks: async () => sparks, findPhoto });

    expect(issue).not.toHaveProperty('photo');
  });

  it('keeps the photo it found', () => {
    const photo = toPhoto(unsplashPhoto, 'grass');
    expect(toEssayIssue(toEssay(draft()), 'Mind', '2026-12-09', sparks[0], photo).photo).toBe(photo);
  });
});
