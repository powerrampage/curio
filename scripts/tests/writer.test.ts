import type Anthropic from '@anthropic-ai/sdk';
import { describe, expect, it, vi } from 'vitest';
import { buildEssayIssue, toEssayIssue } from '../lib/issue.ts';
import { toPhoto, type UnsplashPhoto } from '../lib/unsplash.ts';
import { claudeWriter, toEssay, type Draft, type Writer } from '../lib/writer.ts';

const tenWordSentence = 'We check our phones before we get out of bed. ';

function draft(wordsPerParagraph = 50): Draft {
  const paragraph = tenWordSentence.repeat(wordsPerParagraph / 10).trim();
  return {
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

describe('claudeWriter', () => {
  it('returns the essay Claude wrote', async () => {
    expect((await claudeWriter(fakeClient(draft())).write('Modern life', [])).photoQuery).toBe('person lying on grass');
  });

  it('fails when Claude stops early', async () => {
    await expect(claudeWriter(fakeClient(null, 'refusal')).write('Mind', [])).rejects.toThrow('stopped early (refusal)');
  });
});

describe('toPhoto', () => {
  it('sizes the image and credits the photographer with a referral link', () => {
    expect(toPhoto(unsplashPhoto, 'grass')).toEqual({
      url: 'https://images.unsplash.com/photo-1?ixid=abc&auto=format&fit=crop&w=1600&h=1000&q=75',
      alt: 'woman lying on green grass',
      color: '#264026',
      photographer: 'Ana Lee',
      photographerUrl: 'https://unsplash.com/@ana?utm_source=curio&utm_medium=referral',
      sourceUrl: 'https://unsplash.com/?utm_source=curio&utm_medium=referral',
    });
  });
});

describe('buildEssayIssue', () => {
  const writer: Writer = { write: async () => toEssay(draft()) };

  it('builds an essay issue on the theme of the day', async () => {
    const issue = await buildEssayIssue({ date: '2026-12-09', publishedTitles: [], writer });

    expect(issue).toMatchObject({
      format: 'essay',
      date: '2026-12-09',
      title: 'The Right to Be Offline',
      summary: 'Why a quiet hour is worth more than a busy one.',
      readingMinutes: 2,
    });
    expect(issue).not.toHaveProperty('photo');
  });

  it('publishes without a photo when the photo search fails', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const findPhoto = async () => {
      throw new Error('401 Unauthorized');
    };

    const issue = await buildEssayIssue({ date: '2026-12-09', publishedTitles: [], writer, findPhoto });

    expect(issue).not.toHaveProperty('photo');
  });

  it('keeps the photo it found', () => {
    const photo = toPhoto(unsplashPhoto, 'grass');
    expect(toEssayIssue(toEssay(draft()), 'Mind', '2026-12-09', photo).photo).toBe(photo);
  });
});
