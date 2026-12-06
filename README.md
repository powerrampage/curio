# Curio

One worthwhile article about the real world, every day. Curio shows a single article in a quiet reading view, plus a few summary links to other good reads. You can save articles for later and keep track of what you've read. The **Aa** menu lets you change text size, font (Literata serif or Atkinson Hyperlegible sans) and background (auto, paper, sepia or night), and your choice is remembered in the browser.

It's a static [Astro](https://astro.build) site. A GitHub Action adds a new issue each morning and Vercel redeploys it. There's no database, no server and nothing to pay for.

## Where the articles come from

Curio never writes, rewrites or summarises anything itself. Titles, authors, dates, summaries and links are copied unchanged from the publishers' own feeds.

| Source | Used for | Why |
| --- | --- | --- |
| [The Conversation](https://theconversation.com) (science, health, environment, arts) | Full article | Published under [CC BY-ND 4.0](https://creativecommons.org/licenses/by-nd/4.0/). Curio republishes the text unedited, credits the authors, links to the original and includes The Conversation's required page-view counter. |
| [ScienceDaily](https://www.sciencedaily.com), [BBC Future](https://www.bbc.com/future) | "Also worth a look" | Their terms only allow a headline and summary with a link. Each one is labelled "Summary from …". |
| NASA | Not used | Public domain, but most posts are press releases full of mission jargon and hard to read. |
| Smithsonian, News in Levels, Newslish | Not used | Their terms forbid republishing, and their feeds only carry short teasers. |

Images are always removed. News photos in these feeds are usually licensed from agencies such as Getty and AP, so they aren't covered by the publishers' own licences.

## How a daily issue is picked

`npm run fetch` (in [scripts/fetch-daily.ts](scripts/fetch-daily.ts)) does the following:

1. Fetches the feeds listed in [scripts/lib/sources.ts](scripts/lib/sources.ts).
2. Strips page furniture, images and unsafe markup from each article.
3. Keeps only articles that:
   - take roughly 5–10 minutes to read,
   - are written in reasonably plain English (a [Flesch Reading Ease](https://en.wikipedia.org/wiki/Flesch%E2%80%93Kincaid_readability_tests) score of at least 30),
   - were published in the last 10 days,
   - haven't been featured before,
   - aren't live blogs, podcasts or political news.
4. Rotates the topic each day: Science → Health → Environment → Culture. Within today's topic it picks the easiest article to read, and if nothing fits it falls back to the next topic. The pick is deterministic, so running it twice on the same day gives the same article.
5. Writes the result to `data/issues/YYYY-MM-DD.json`. If nothing qualifies, it writes nothing and the site keeps showing the latest issue.

Don't fancy today's pick? `npm run fetch:another` replaces it with the next-best article. The skipped article goes into `data/skipped.json` so it won't be picked again.

The site reads every file in `data/issues/`. The newest issue goes on the home page and every issue gets a permanent page at `/a/YYYY-MM-DD/`. Saved and read articles live in your browser's localStorage.

## Run locally

```bash
npm install
npm run dev
```

Other commands:

```bash
npm test           # unit tests for parsing, cleaning and selection
npm run check      # type check
npm run fetch      # fetch today's issue into data/issues/
npm run fetch:another  # swap today's issue for a different article
npm run build      # static site in dist/
```

## Deploy (free)

1. Push this folder to a GitHub repository.
2. In [Vercel](https://vercel.com/new), import the repository. Vercel detects Astro automatically, and the Hobby plan is enough.
3. The **Daily issue** workflow in [.github/workflows/daily.yml](.github/workflows/daily.yml) runs at 01:00 UTC. It commits the new issue and Vercel redeploys. To get an issue straight away, start it from the repository's **Actions** tab with **Run workflow**.

The workflow commits under the GitHub account that owns the workflow. This matters because Vercel's Hobby plan only deploys commits from the account owner on private repositories. Because the workflow commits every day, GitHub won't disable the schedule for inactivity.

## Project layout

```
scripts/            daily fetcher (feeds → cleaned article → JSON issue)
scripts/tests/      Vitest tests with small fixture feeds
data/issues/        the archive, one JSON file per day
src/pages/          home, /a/[date], /library
src/components/     ArticleView, ReaderMenu
src/lib/            issue loading, formatting, reading list and reader settings (localStorage)
```
