export function readingEase(text: string): number {
  const words = text.match(/[A-Za-z][A-Za-z'’-]*/g) ?? [];
  if (words.length === 0) return 0;

  const sentences = Math.max(1, text.split(/[.!?]+(?=\s|$)/).filter((sentence) => sentence.trim()).length);
  const syllables = words.reduce((total, word) => total + syllableCount(word), 0);

  return 206.835 - 1.015 * (words.length / sentences) - 84.6 * (syllables / words.length);
}

export function syllableCount(word: string): number {
  const letters = word.toLowerCase().replace(/[^a-z]/g, '');
  if (letters.length <= 3) return 1;

  const withoutSilentEnding = letters.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '').replace(/^y/, '');
  const vowelGroups = withoutSilentEnding.match(/[aeiouy]{1,2}/g);
  return Math.max(1, vowelGroups?.length ?? 0);
}
