# Curio

One short, engaging read a day, in clear English. Curio shows a single article in a quiet reading view. You can save articles for later and keep track of what you've read. The **Aa** menu lets you change text size, font (Literata serif or Atkinson Hyperlegible sans) and background (auto, paper, sepia or night), and your choice is remembered in the browser.

It's a static [Astro](https://astro.build) site. A scheduled GitLab CI pipeline adds a new issue each morning and pushes it to GitHub, and Vercel redeploys it. There's no database, no server and nothing to pay for.

## Where the articles come from

### Science explainer (the usual daily story)

Each day Claude Haiku picks one fresh story from [New Scientist](https://www.newscientist.com) and writes its own short, easy explainer about it, in the style of popular magazine posts. It's written for IELTS learners who rarely read for fun.

- **Which story:** the subject rotates daily through ten New Scientist sections (Space, Health, Nature, Technology, Humans, Mind, Environment, Earth, Physics and Chemistry), so no subject repeats within ten days. Curio reads that section's public RSS feed, which has only a headline and one sentence per story. It keeps stories from the last 21 days that haven't been used, leaving out reviews, quizzes and similar. Claude picks the one an ordinary reader would most want to read. If a section has nothing fresh, Curio tries the next one.
- **Facts:** the one-sentence summary is all Claude knows about the new study. It must state the finding only as the summary does, never add names, numbers, places or quotes about it, and explain the rest with well-established science. Everything is in its own words; New Scientist's text is never copied.
- **Credit:** the page ends with "Inspired by "<headline>" in New Scientist", linking to the original story.
- **Style:** B1–B2 English, short paragraphs, a hook at the start and the reader addressed as "you". Five to eight useful words and phrases are **highlighted**. The explainer ends with a takeaway line and three "Food for thought" questions that also work as IELTS speaking practice.
- **Photo (optional):** with an `UNSPLASH_ACCESS_KEY`, Curio searches [Unsplash](https://unsplash.com/developers) for a matching photo and credits the photographer on it, as Unsplash's free API requires. Without the key, or if the search fails, the story is published without a photo.
- **Checks:** a story shorter than 350 words or longer than 1,000 words is rejected, as is one where the model stops early.
- **Cost:** under a cent a day with `claude-haiku-5-5`. Unsplash and the New Scientist feeds are free.

Earlier issues (Wikipedia rewrites and everyday-life essays) stay in the archive as they were.

### Feeds (the fallback)

If the explainer can't be made (no API key, New Scientist or the API is down, or the story fails its checks), Curio falls back to publishers' feeds, each with a topic (Life, Health, Sport, History, Science or Culture), and never writes anything there. A story is shown in **full** when its licence allows it. Otherwise Curio shows the publisher's **own summary**, clearly labelled, with a button to read the rest on their site.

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

`npm run fetch` (in [scripts/fetch-daily.ts](scripts/fetch-daily.ts)) shortlists today's New Scientist stories ([scripts/lib/newscientist.ts](scripts/lib/newscientist.ts)), asks Claude to pick one and write the explainer ([scripts/lib/writer.ts](scripts/lib/writer.ts)) and looks for a photo ([scripts/lib/unsplash.ts](scripts/lib/unsplash.ts)). If that fails, it uses the feeds:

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
npm test           # unit tests for parsing, cleaning, selection and adaptation
npm run check      # type check
npm run fetch      # fetch today's issue into data/issues/ (put ANTHROPIC_API_KEY=... and optionally UNSPLASH_ACCESS_KEY=... in .env)
npm run fetch:another  # swap today's issue for a different article
npm run remind morning # send today's reminder (morning, afternoon or evening; needs SITE_URL)
npm run build      # static site in dist/
```

## Deploy (free)

1. Push this folder to a public GitHub repository.
2. In [Vercel](https://vercel.com/new), import the repository. Vercel detects Astro automatically, and the Hobby plan is enough.
3. Set up the schedule on GitLab (below).

### Schedule on GitLab CI

The jobs live in [.gitlab-ci.yml](.gitlab-ci.yml). Each job first pulls the latest code from GitHub, so the GitLab copy never needs updating. The daily job pushes the new issue back to GitHub. GitLab's free plan includes 400 CI minutes a month; Curio uses about 100.

1. **Create a GitHub token.** On GitHub go to **Settings → Developer settings → Fine-grained tokens** and create a token for the `curio` repository only, with **Contents: Read and write**.
2. **Import the repository.** On GitLab choose **New project → Import project → Repository by URL** and enter `https://github.com/powerrampage/curio.git`.
3. **Add the CI variables.** In the GitLab project go to **Settings → CI/CD → Variables**. Mark them all as **Masked**, and leave **Protect variable** unticked:
   - `ANTHROPIC_API_KEY`: your Anthropic key,
   - `GITHUB_TOKEN`: the token from step 1,
   - `SITE_URL`: your Vercel address,
   - `UNSPLASH_ACCESS_KEY` (optional): the Access Key of a free Unsplash app, for photos.
4. **Create four pipeline schedules.** Go to **Build → Pipeline schedules**, set the time zone to **Tashkent** for each, and add the variables shown:

   | Description | Cron | Variables |
   | --- | --- | --- |
   | Daily issue | `0 6 * * *` | `TASK=daily` |
   | Morning reminder | `0 8 * * *` | `TASK=remind`, `KIND=morning` |
   | Afternoon reminder | `30 14 * * *` | `TASK=remind`, `KIND=afternoon` |
   | Evening reminder | `0 20 * * *` | `TASK=remind`, `KIND=evening` |

5. **Test it.** Click the ▶ button next to **Daily issue**, then check that a new commit appears on GitHub.

To swap today's issue from GitLab, go to **Build → Pipelines → Run pipeline** and add the variables `TASK=daily` and `REPLACE=true`.

The old GitHub Actions workflows are still in `.github/workflows` but disabled.

## Install on your phone

Curio is a PWA, so you can install it like an app. Pages you've opened, including the day's story, stay readable offline.

- **iPhone (Safari):** open the site, tap **Share → Add to Home Screen**.
- **Android (Chrome):** open the site, tap **⋮ → Add to Home screen** (or **Install app**).

The manifest is [public/manifest.webmanifest](public/manifest.webmanifest) and the offline cache is [public/sw.js](public/sw.js): pages are fetched from the network first and fall back to the cache, while fonts, scripts and photos are served from the cache.

## Reading reminders (ntfy)

Curio sends phone notifications through [ntfy.sh](https://ntfy.sh) to the topic in [src/lib/ntfy.ts](src/lib/ntfy.ts). They arrive at **08:00**, **14:30** and **20:00** Tashkent time (the GitLab pipeline schedules above). Each one shows the headline, topic and reading time. Tapping it opens the story.

A reminder is skipped once today's story counts as read. It counts when either:
- you reach the end of the article on the site, or
- you tap **✅ Read it** on a notification.

Both post today's date to a second ntfy topic, `<topic>-curio-read`, and each reminder checks it first. There's no server or database.

Set it up once:

1. Install the ntfy app (iOS or Android) and subscribe to your topic.
2. Make sure `SITE_URL` is set in the GitLab CI variables.
3. Try it with the ▶ button next to a reminder schedule in GitLab.

To change the times, edit the pipeline schedules in GitLab. ntfy topics are public: anyone who knows the name can post to it, so pick a hard-to-guess name.

## Project layout

```
scripts/            daily fetcher (New Scientist story → Claude explainer with an Unsplash photo, or feeds → cleaned article; then a JSON issue)
scripts/tests/      Vitest tests with small fixture feeds
data/issues/        the archive, one JSON file per day
src/pages/          home, /a/[date], /library
src/components/     ArticleView, ReaderMenu
src/lib/            issue loading, formatting, reading list and reader settings (localStorage)
```
