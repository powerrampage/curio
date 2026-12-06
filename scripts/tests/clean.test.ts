import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { cleanArticleHtml, countWords, plainText } from '../lib/clean.ts';
import { parseFeed } from '../lib/parse.ts';

const fixture = (name: string) => readFileSync(new URL(`./fixtures/${name}`, import.meta.url), 'utf8');

describe('cleanArticleHtml', () => {
  it('keeps the text of a Conversation article and drops its images', () => {
    const [entry] = parseFeed(fixture('conversation.atom'));

    expect(cleanArticleHtml(entry.html, entry.url)).toBe(
      '<p>First paragraph with a <a href="https://example.org/study" target="_blank" rel="noopener">study link</a>.</p>' +
        '<h2>A heading</h2><p>Second <em>paragraph</em>.</p>',
    );
  });

  it('strips NASA page furniture and resolves relative links', () => {
    const [entry] = parseFeed(fixture('nasa.xml'));
    const html = cleanArticleHtml(entry.html, entry.url);

    expect(html).not.toMatch(/min read|Another article title|Credit: NASA|pull quote|<img|class=/);
    expect(html).toContain('<a href="https://science.nasa.gov/landsat/" target="_blank" rel="noopener">Landsat</a>');
    expect(html).not.toContain('<p></p>');
  });

  it('removes unsafe markup', () => {
    const html = cleanArticleHtml('<p onclick="x()">Hi<script>alert(1)</script> <a href="javascript:alert(1)">there</a></p>', 'https://example.org/');

    expect(html).toBe('<p>Hi <a target="_blank" rel="noopener">there</a></p>');
  });
});

describe('text helpers', () => {
  it('turns markup into readable text', () => {
    expect(plainText('<p>Fish &amp; chips&nbsp;<b>today</b></p>')).toBe('Fish & chips today');
  });

  it('counts words in markup', () => {
    expect(countWords('<p>One two</p><p>three <a href="#">four</a></p>')).toBe(4);
    expect(countWords('')).toBe(0);
  });
});
