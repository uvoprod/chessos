# ChessOS

A 30-day chess training program for beginners (under 500 Elo), about 30 minutes a day.
It installs on a phone and works fully offline.

## Run it

```bash
npm install
npm run dev        # development, http://localhost:3000 (no offline caching)
npm run build      # static export to out/ + generates out/sw.js
npm start          # serves out/ on http://localhost:3000 (offline works here)
npm test           # content validation + storage/progression tests
```

## Live site

Every push to `main` is tested, built and deployed to GitHub Pages by
`.github/workflows/pages.yml` (served under `/<repo-name>/`).

## Put it on your phone (offline)

Browsers only allow offline service workers over **HTTPS** (or on localhost), so the
`out/` folder has to be hosted on any static HTTPS host (Netlify, Vercel, Cloudflare Pages,
GitHub Pages). Then open the URL on the phone once, and:

- **iPhone (Safari):** Share → Add to Home Screen.
- **Android (Chrome):** ⋮ → Install app.

After the first visit every page, font and piece image is cached, so it runs with no connection.
Progress is stored on the device only. Use **Settings → Download backup** now and then.

## Architecture

```
src/
  app/                    routes (all statically exported)
    page.tsx              Overview (dashboard)
    onboarding/           intro → program → rating → diagnostic → skill profile
    program/              30-day list; [day]/ lesson, practice, check, review
    progress/ settings/   real-data analytics; profile, prefs, backup/restore
    trainer/ academy/ play/ analysis/   honest "not built yet" pages (phases 2–4)
  content/                diagnostic + 30-day curriculum (pure data)
  lib/
    chess/position.ts     rule-computed facts: attacks, defenders, hanging, forks,
                          pins, skewers, mate-in-1, forced mate-in-2 search
    exercises/            exercise types + evaluator (answers computed, not typed)
    storage/              repository interface, localStorage impl, zod schema
    program.ts skills.ts  day completion rules; skill profile from attempts
  state/store.tsx         React context over the repository
  components/             board, exercise runner, shell, UI primitives
scripts/                  service-worker generator, icon rasteriser
tests/                    vitest
```

### Data correctness rules

- Every exercise answer that can be computed from the rules **is** computed with chess.js.
- Hand-listed tactic answers are checked by `tests/content.test.ts`: the move must be legal,
  must really create the named tactic, and the list must include **every** move that does.
  Mate-in-2 answers are proven by exhaustive search.
- Skill statistics are derived from saved attempts; nothing is estimated.
- A day completes only when its activities are done, never by elapsed time.

### Swapping in Supabase

Implement `ChessOSRepository` (`src/lib/storage/repository.ts`) against Supabase and pass it
to `<ChessOSProvider repository={…}>`. The models in `src/lib/types.ts` map 1:1 to tables.

### Known constraints

- The optional AI coach (Phase 5) needs a server route for the API key. With a static
  export that will be a separate serverless function. Everything else stays offline.
- Stockfish (Phase 4) will use the single-threaded WASM build, which needs no special
  cross-origin headers and can be cached for offline play.
