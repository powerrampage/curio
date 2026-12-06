import { describe, expect, it } from 'vitest';
import { readingEase, syllableCount } from '../lib/readability.ts';

describe('syllableCount', () => {
  it('estimates syllables in common words', () => {
    expect(syllableCount('the')).toBe(1);
    expect(syllableCount('made')).toBe(1);
    expect(syllableCount('walking')).toBe(2);
    expect(syllableCount('memory')).toBe(3);
    expect(syllableCount('procrastinate')).toBe(4);
  });
});

describe('readingEase', () => {
  it('scores plain English higher than dense technical prose', () => {
    const plain = 'We walk to think. A short walk can clear your head. Many people find new ideas on foot.';
    const dense =
      'Interoperability considerations necessitate comprehensive evaluation of heterogeneous telecommunications infrastructure capabilities across multinational organizational stakeholders.';

    expect(readingEase(plain)).toBeGreaterThan(70);
    expect(readingEase(dense)).toBeLessThan(10);
  });

  it('returns zero for text without words', () => {
    expect(readingEase('')).toBe(0);
  });
});
