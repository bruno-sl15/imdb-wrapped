# AGENTS.md

## Session Startup Protocol

> **Mandatory:** If a `HANDOFF.md` file exists in the repository root, **read it completely before responding to the user or taking any action**. It contains live session context, uncommitted work, known caveats, and next steps. Keep `HANDOFF.md` untracked (it is listed in `.gitignore`).

### Documentation Maintenance

- **`HANDOFF.md` (untracked — update proactively):** Update `HANDOFF.md` at the end of every meaningful task or feature (and whenever leaving work in progress) with the current git state, summary of changes, latest verification results, known caveats, and next steps.
- **`AGENTS.md` (tracked — update only when durable rules change):** Update `AGENTS.md` proactively when a new feature or refactor changes architecture, repository layout, commands, domain rules/invariants, or coding conventions. Do not modify it for minor edits or session-specific status.

---

## Project Overview

**IMDb Wrapped** is a client-side, privacy-first web application that turns an IMDb Check-Ins or Ratings CSV export into an interactive year-in-review (**Story**), an analytical explorer (**Explore**), and a printable A4 poster (**Poster Studio** / **Archive**).

- **Runtime & Bundler:** [Bun](https://bun.sh) (`>= 1.4.5`, no Vite/Webpack — uses `Bun.serve` with HTML bundling in dev and `Bun.build` in production)
- **UI:** React 19, TypeScript (`~5.9`), Lucide React icons, custom CSS (no Tailwind)
- **Data & Export:** `papaparse` (CSV parsing), `html-to-image` (PNG slide capture), HTML5 Canvas (300 ppi A4 print poster)
- **Deployment:** Static build to `dist/` deployed to GitHub Pages via `.github/workflows/deploy.yml`
- **Localization:** Automatic PT-BR / EN detection in `src/i18n.ts` (`locale` derived from `navigator.languages`)

---

## Commands

If `bun` is not on the default non-login shell `PATH`, prepend `/home/bruno/.bun/bin` (or `$HOME/.bun/bin`).

| Command | Purpose |
| :--- | :--- |
| `bun run dev` | Start local HMR dev server (`scripts/dev.ts`) |
| `bun test` | Run unit tests (`tests/*.test.ts`) |
| `bun run typecheck` | TypeScript check (`tsc --noEmit`) |
| `bun run lint` | ESLint check across the repository |
| `bun run build` | Typecheck + production bundle into `dist/` (`scripts/build.ts`) |
| `bun run preview` | Serve built `dist/` locally on port 4173 (`scripts/preview.ts`) |
| `bun run offline` | Build single-file `imdb-wrapped.html` (`--offline`) |

Always run `bun test && bun run typecheck && bun run lint && bun run build` before considering code changes complete.

---

## Repository Map

```text
scripts/
  dev.ts          # Bun dev server (HMR, public/ assets, /__tmdb_dev_key endpoint)
  build.ts        # Production static bundler + SSR landing markup + TMDB meta injection
  preview.ts      # Static preview server for dist/
src/
  App.tsx         # Root state (CSV rows, year/format filters, TMDB key + metadata queue)
  types.ts        # Core TypeScript interfaces (IMDBRating, WrappedData, MovieMetadata, SeriesStat)
  imdbParser.ts   # CSV parsing, PT/EN category normalization, episode splitting, getWrappedData()
  insights.ts     # Year filtering, genreShift(), countEpisodesForSeries(), findRatings(), annualHistory()
  tmdb.ts         # TMDB API key resolution + /find + TV show poster caching for episodes
  i18n.ts         # All PT and EN copy, formatTitleType(), formatRuntime(), formatShortDate()
  prints.ts       # 2480x3508 (A4 300ppi) canvas poster renderer
  share.ts        # Slide PNG capture, download, Web Share API, canonical URL helpers
  demo.ts         # Synthetic multi-year demo CSV
  components/
    Landing.tsx   # Upload/dropzone landing page + sample ticket preview
    Wrapped.tsx   # Top toolbar, year/type filters, mode switcher (Story / Explore / Poster)
    Chapters.tsx  # Story slides builder and slide visibility rules
    Explore.tsx   # Metrics, monthly chart, genre shift, series panel, History, Archive, #titles list
    Poster.tsx    # Opening ticket cover component
    Studio.tsx    # Printable A4 poster studio
    History.tsx   # Multi-year bar chart
    Archive.tsx   # Printable multi-page A4 archive
    slides/       # Charts.tsx (Ranking, List, Columns), Summary.tsx
tests/
  imdbParser.test.ts
  insights.test.ts
  share.test.ts
```

---

## Domain Rules & Invariants

### 1. IMDb CSV Exports (PT-BR & EN)
- Must support both **Check-ins / List exports** (`Const` + `Created`, optional `Your Rating`) and **Ratings exports** (`Const` + `Date Rated` + `Your Rating`).
- IMDb exports localized `Title Type` values when the user's IMDb account is in Portuguese (e.g., `Filme para Televisão`, `Especial de TV`, `Minissérie de televisão`, `Série de TV`, `Episódio de TV`, `Curta`, `Vídeo`).
- All title type checks and grouping must go through `normalizeTitleCategory()` in `src/imdbParser.ts` (accent-insensitive, case-insensitive, with root-word fallbacks).

### 2. Unified Title Categories
| Canonical Key | PT Label | EN Label | Unified Raw Variants |
| :--- | :--- | :--- | :--- |
| `movie` | `Filmes` | `Movies` | `Movie`, `TV Movie`, `TV Special`, `Filme`, `Filme para Televisão`, `Telefilme`, `Especial de TV` |
| `tvseries` | `Série de TV` | `TV Series` | `TV Series`, `TV Mini Series`, `Série`, `Série de TV`, `Minissérie`, `Minissérie de TV`, `Minissérie de televisão` |
| `short` | `Curta` | `Short` | `Short`, `TV Short`, `Video`, `Curta`, `Curta-metragem`, `Curta de TV`, `Vídeo` |
| `tvepisode` | `Episódio de TV` | `TV Episode` | `TV Episode`, `Episódio de TV`, `Episódio de série` |

### 3. Year & Category Filter Behavior
- `ALL_YEARS = 0` represents **"Todos os anos" / "All years"**.
- On CSV/Demo load, initial selection **must default to the most recent year** (`parsedYears[0]`), while `<select>` includes `ALL_YEARS` at the top.
- `Tipo de obra` (`formats`) must only list categories that have at least one entry in the selected year (or across all years when `ALL_YEARS`). Switching to a year that lacks the active format resets `format` to `""` (`Todos os tipos`).

### 4. Story Slide Visibility & Aggregation Rules
- **Formatos (`c.formats`)**: Only shown in `Todos os tipos` (`!format`).
- **Diretores (`c.directors`)**: Shown in `Todos os tipos` and `Filmes` (`!format || format === 'movie'`), counting **only directors of `movie`-category titles** (`isMovieType`).
- **Gêneros (`c.genres`)**: Excludes `Episódio de TV` in general views (`includeEpisodeGenres: false`), and includes episode genres when explicitly filtered to `Episódio de TV` (`includeEpisodeGenres: true`). Same rule applies to `genreShift()` in Explore.
- **Top séries / Mais vistas**: Shows Top 5 series by watched episodes (`topSeries`). When `format === 'tvseries'`, `getWrappedData` receives `{ episodeRows: allTitled }` so `topSeries` still aggregates all episodes watched in the active period, and the chapter name changes from `"Top séries"` to **`"Mais vistas"`** (`"Most watched"` in EN).
- **Máquina do tempo (`c.timeMachine`)**: Only shown when a specific `Tipo de obra` is selected (`Boolean(format)`), hidden in `Todos os tipos`.

### 5. Explore View Rules
- Zero-valued metric cards (`Filmes`, `Episódios`, `Tempo listado`) are omitted from `.metrics`.
- When `data.year === ALL_YEARS`, hide the `"Comparar com"` year comparison selector.
- `#titles` (`ul.library`) includes:
  - Month filter (via monthly bar chart), search input, **Genre `<select>`**, and sort `<select>`.
  - **Lazy-loaded TMDB posters** for the currently visible paginated slice (`results.slice(0, limit)`).
- When `format === 'tvseries'`:
  - Hide the standalone `.series-panel`.
  - Show watched episode count per series directly on each `#titles` row (matched via `countEpisodesForSeries` across localized/original titles and multi-colon prefixes).
  - Add the `"Mais episódios assistidos"` (`sort === 'episodes'`) option to the `#titles` sort dropdown.

### 6. TMDB API Key & Posters (Security & Build Invariant)
- **Production (GitHub Pages):** `.github/workflows/deploy.yml` passes `secrets.TMDB_API_KEY` to `bun run build`. `scripts/build.ts` injects it into `<meta name="tmdb-api-key" content="...">` in `dist/index.html`. `getTMDBApiKey()` reads it synchronously with zero extra network calls. **Never commit an API key into root `index.html`.**
- **Local Development (`bun run dev`):** `scripts/dev.ts` exposes `GET /__tmdb_dev_key` reading `TMDB_API_KEY` from `.env`. `resolveTMDBApiKey()` queries it only on `localhost` / `127.0.0.1` when the meta tag is empty. Do not use `typeof process !== 'undefined'` in browser code (it always evaluates to `false` in the browser).
- **TV Episode Posters:** TMDB `/find/{imdb_id}` returns episodes under `tv_episode_results` (not `tv_results`). `src/tmdb.ts` resolves and caches `/tv/{show_id}` to fetch the vertical series poster, falling back to `still_path`.
- **Privacy:** Never log TMDB API keys or full request URLs. All TMDB failures must fail silently and fall back to local CSV metadata.

---

## Coding Conventions

- Keep all user-facing strings in `src/i18n.ts` for **both `pt` and `en`** — do not hardcode copy inside React components.
- Avoid timezone shifts when parsing CSV dates: always use `parseLocalDate` (`YYYY-MM-DD` parsed as local calendar date).
- Keep pure data transformations in `src/imdbParser.ts` and `src/insights.ts` so they remain directly unit-testable with `bun test`.
- Keep CSS modular by feature (`landing.css`, `recap.css`, `story.css`, `explore.css`, `studio.css`, `archive.css`) and preserve both light and dark themes (`[data-theme="dark"]`) as well as mobile breakpoints (`<= 760px`).
