# Instagram Wrapped

Live at **https://instwrap.com**. `public/` holds the link-preview image (`og-image.png`), `robots.txt` and `sitemap.xml`, which Vite copies to the site root on build.

A year-in-review story built from your own Instagram data export. Everything runs in the browser: the ZIP is opened locally, nothing is uploaded, nothing is written to storage.

## Run it

```bash
npm install
npm run dev          # http://localhost:5173
npm test             # parser + analytics tests (synthetic fixtures)
npm run build        # production build → dist/
npm run build:single # one self-contained index.html → dist-single/ (works offline)
```

## How it works

```
src/
  lib/parser/        Instagram JSON → normalized types
    text.ts          mojibake repair, timestamp normalization
    records.ts       the three record encodings Instagram uses (string_list_data,
                     string_map_data, label_values) flattened into one shape
    messages.ts      per-thread folders, multi-file merge, message classification
    index.ts         path-based file rules, per-category progress, dedupe
    sources.ts       ZIP (JSZip, JSON entries only) or loose files / unzipped folder
    importer.ts      orchestration; worker.ts runs it off the main thread
  lib/analytics/     ParsedExport + period → WrappedData (pure functions)
  components/upload/ welcome → export guide → upload → analyze → review
  components/wrapped/ story player, slide frame, themes, 11 slides, image export
  hooks/             import (worker), count-up, keyboard, pointer parallax
  types/             instagram.ts (parsed) and wrapped.ts (analytics output)
  fixtures/          SYNTHETIC test export + tests. Never used by the app.
scripts/
  inspect-export.test.ts  dev tool: IG_EXPORT=path/to.zip npx vitest run scripts
```

## Rules the analytics follow

- **No invented numbers.** Every stat comes from records in the export. A slide only appears if its data exists.
- **Messages** count text, shared posts/reels and photos/videos. Reactions ("Liked a message"), unsent messages, calls and group-admin events are excluded. Words and emojis only come from messages you typed.
- **Interactions** = messages you sent + post likes + comment likes + comments + story likes/polls/reactions. Received messages and story *views* are never counted as interacting with someone.
- **"Who doesn't follow you back"** is only computed when the followers list looks complete. If Instagram's own insights report noticeably more followers than the list contains (common with date-limited exports), it's skipped and the UI says why.
- **Closest connection** = the one-on-one chat with the most messages where both people talked. Group chats are ranked separately.
- **Time** is shown in the viewer's local time zone. Partial first/last months are flagged and not called "quiet".
- **Personality** is a deterministic rule over real rates (likes/day, night share, messages/day, follows, comments/week, stories/month); the reasons shown are the numbers that triggered it.

## Supported export layouts

Matches on path tails, so a wrapping top-level folder or older layouts still work. Recognized files include `followers_*.json`, `following.json`, `recently_unfollowed_profiles.json`, `close_friends.json`, `pending_follow_requests.json`, `messages/{inbox,message_requests,…}/<thread>/message_N.json`, `liked_posts.json`, `liked_comments.json`, `post_comments_N.json`, `media/stories.json`, `story_interactions/*`, `recent_searches/*`, `past_instagram_insights/*`, `personal_information.json`, `saved_posts.json`, `reposts.json`, `posts_N.json`. Multiple ZIP parts can be dropped at once. HTML-format exports are detected and rejected with instructions.

Not affiliated with Instagram or Meta.
