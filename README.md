# IMDb Wrapped

Turn an [IMDb check-ins export](https://www.imdb.com/exports/) (or ratings export) into a shareable story, an illustrated A4 poster and a printable history. This is an independent fan project adapted for IMDb check-ins, based on the [original IMDb Wrapped](https://imdb-wrapped.eamag.me/) by eamag. Live site: [bruno-sl15.github.io/imdb-wrapped](https://bruno-sl15.github.io/imdb-wrapped/).

## Make a recap

1. In IMDb, open the profile menu and choose **Your Check-Ins** (or **Your Ratings**). Select **Export** at the top right and download the CSV from Exports.
2. Choose the CSV or drop it anywhere on the landing page. **Try demo** uses two years of illustrative check-ins (movies, TV episodes and optional ratings) through the same importer.
3. Pick a year (or **All years**) and title type. Use **Original titles** if your export includes localized names. The year comes from `Created` (check-in date), falling back to `Date Rated`. The listed runtime can include TV series and individual episodes, so it is only a sum of known durations.
4. In **Story**, tap either edge, use the arrow keys or jump to a chapter. Save a PNG or share through the native sheet on supported devices.
5. In **Explore**, compare two years, filter the list by month or genre, and sort titles (including by most watched episodes in TV Series). The history chart compares movies and episodes across years. **Print archive / PDF** includes every available year for the selected title type.
6. In **Poster**, choose the illustration, credit and lineup. Download a 2480 × 3508 PNG or print at A4 size. Use the browser's Save as PDF destination for PDF output.

## Privacy

Check-ins and ratings are held in memory in the current tab. Closing the recap clears them. The only saved preference is appearance, which follows your device by default. The CSV is processed locally and the file itself is not uploaded. No sign-in or analytics integration is required.

For posters, the app sends displayed IMDb title IDs to TMDB and loads the images from TMDB. The recap works without posters if the service is unavailable. In production builds the client-side key is injected into the `tmdb-api-key` meta element (and treated as public); in local development it can be provided via `TMDB_API_KEY` in `.env`. Check the [TMDB terms and FAQ](https://developer.themoviedb.org/docs/faq) when using or adapting this integration.

The TMDB logo is by Travis Bell, provided via [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Tmdb.new.logo.svg) under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). The file is unchanged. TMDB branding is subject to its own guidelines.

## Develop with Bun

Use Bun 1.4.5. Run these commands from the repository root.

```sh
bun install --frozen-lockfile
bun run dev
```

| Command | Purpose |
| --- | --- |
| `bun run dev` | Bun's development server with hot reload on localhost, port 3000 |
| `bun test` | Import, date, ranking and analysis tests using synthetic records |
| `bun run lint` | ESLint |
| `bun run typecheck` | TypeScript for the app, scripts and tests |
| `bun run build` | Type-check, bundle, prerender the landing page and copy public assets into dist |
| `bun run offline` | Build a self-contained `imdb-wrapped.html` to open without a server or internet access |
| `bun run preview` | Serve the built site locally on port 4173 |

Set `PORT` to override either local port. The browser app uses React, native CSS, PapaParse, Lucide and html-to-image. Production builds are deployed to GitHub Pages via `.github/workflows/deploy.yml` (serving `dist/`). If changing domains, update the canonical and social URLs in `index.html`, including the absolute URL of the social image. The story imprint reads the canonical URL.
