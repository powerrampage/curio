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

  it('drops embeds and asides with their text, and resolves relative links', () => {
    const html = cleanArticleHtml(
      '<aside><p>Related reading</p></aside><p>Read <a href="/more">more</a>.</p><iframe src="https://video"></iframe>',
      'https://theconversation.com/article-1',
    );

    expect(html).toBe('<p>Read <a href="https://theconversation.com/more" target="_blank" rel="noopener">more</a>.</p>');
  });

  it('strips Global Voices page furniture and embedded posts', () => {
    const [entry] = parseFeed(fixture('globalvoices.rss'));

    expect(cleanArticleHtml(entry.html, entry.url)).toBe('<p>The story begins.</p>\n<p>The story ends.</p>');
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
