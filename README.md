# Curio

One worthwhile article about the real world, every day. Curio shows a single article in a quiet reading view. You can save articles for later and keep track of what you've read. The **Aa** menu lets you change text size, font (Literata serif or Atkinson Hyperlegible sans) and background (auto, paper, sepia or night), and your choice is remembered in the browser.

It's a static [Astro](https://astro.build) site. A GitHub Action adds a new issue each morning and Vercel redeploys it. There's no database, no server and nothing to pay for.

## Where the articles come from

Curio never writes, rewrites or summarises anything itself. Titles, authors, dates, summaries and links are copied unchanged from the publishers' own feeds.

Each day has a topic: Life, Health, Sport, History, Science or Culture. A story is shown in **full** when its licence allows it. Otherwise Curio shows the publisher's **own summary**, clearly labelled, with a button to read the rest on their site.

| Topic | Full text | Summary and link |
| --- | --- | --- |
| Life | none | NPR Life Kit, Guardian Life and style |
| Health | The Conversation | NPR Health, Guardian Health and wellbeing |
| Sport | Library of Congress (sports history), Global Voices (sport) | NPR Sports, Guardian Sport |
| History | Library of Congress "Headlines & Heroes" | none |
| Science | The Conversation | BBC Future |
| Culture | Library of Congress "Inside Adams" (food, fashion, business history), The Conversation (arts) | none |

Licences for full text:
- **Library of Congress** blog posts are U.S. government works, so they are public domain.
- **Global Voices** articles are published under [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/).
- **The Conversation** articles are published under [CC BY-ND 4.0](https://creativecommons.org/licenses/by-nd/4.0/). Curio includes their required page-view counter.

Every full article is republished unedited and credited, with a link to the original and to its licence. BBC, NPR and The Guardian only allow a headline, summary and link.

Not used:
- **NASA**: hard-to-read press releases.
- **VOA Learning English, NIH News in Health, CDC features**: they stopped publishing in 2025.
- **Smithsonian, News in Levels, Newslish**: their terms forbid republishing.

Images are always removed. News photos are usually licensed from agencies such as Getty and AP, so they aren't covered by the publishers' own licences.

## How a daily issue is picked

`npm run fetch` (in [scripts/fetch-daily.ts](scripts/fetch-daily.ts)) does the following:

1. Fetches the feeds listed in [scripts/lib/sources.ts](scripts/lib/sources.ts).
2. Strips page furniture, images, embedded posts and unsafe markup from each article, and podcast promos from summaries.
3. Keeps only stories that:
   - are fresh enough: a week or two for news-like feeds; Library of Congress history posts never go stale,
   - haven't been featured or skipped before,
   - aren't live blogs or political news,
   - for full text, are 400–2,100 words and have a [Flesch Reading Ease](https://en.wikipedia.org/wiki/Flesch%E2%80%93Kincaid_readability_tests) score of at least 30.
4. Within today's topic it takes, in order:
   1. an easy full-text article (score 50 or more),
   2. otherwise the newest summary,
   3. otherwise the easiest harder full-text article.

   If the topic has nothing, it moves on to the next topic.
5. Writes the result to `data/issues/YYYY-MM-DD.json`. If nothing qualifies, it writes nothing and the site keeps showing the latest issue.

Don't fancy today's pick? `npm run fetch:another` replaces it with the next-best story. The skipped one goes into `data/skipped.json` so it won't be picked again.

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
