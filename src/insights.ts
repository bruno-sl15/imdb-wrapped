import type { IMDBRating } from './types'
import { ALL_YEARS, isMovieType, isValidUserRating, splitEpisodeTitle } from './imdbParser'

export function inYear(ratings: IMDBRating[], year: number) {
  if (year === ALL_YEARS) return ratings
  return ratings.filter(r => r.DateRated.startsWith(year + '-'))
}

function frequencies(rows: IMDBRating[], includeEpisodes = false) {
  const counts = new Map<string, number>()
  let known = 0
  for (const row of rows) {
    if (row.IsEpisode && !includeEpisodes) continue
    const genres = new Set(row.Genres.split(',').map(g => g.trim()).filter(Boolean))
    if (genres.size) known++
    for (const genre of genres) counts.set(genre, (counts.get(genre) ?? 0) + 1)
  }
  return { counts, known }
}

// Compare shares, since the two years can contain very different numbers of check-ins.
export function genreShift(current: IMDBRating[], baseline: IMDBRating[], includeEpisodes = false) {
  const a = frequencies(current, includeEpisodes)
  const b = frequencies(baseline, includeEpisodes)
  if (a.known < 5 || b.known < 5) return null
  const changes = Array.from(new Set([...a.counts.keys(), ...b.counts.keys()]), genre => {
    const now = a.counts.get(genre) ?? 0
    const then = b.counts.get(genre) ?? 0
    return { genre, now, then, total: a.known, base: b.known, change: now / a.known - then / b.known }
  }).filter(g => Math.max(g.now, g.then) >= 2 && Math.abs(g.change) >= .005)
  return changes.sort((x, y) => Math.abs(y.change) - Math.abs(x.change))[0] ?? null
}

export function countEpisodesForSeries(
  seriesRows: IMDBRating[],
  yearEpisodes: IMDBRating[],
): Map<string, number> {
  const counts = new Map<string, number>()
  const episodes = yearEpisodes.filter(ep => ep.IsEpisode).map(ep => ({
    seriesTitle: (ep.SeriesTitle ?? '').trim().toLowerCase(),
    origSeriesTitle: ep.OriginalTitle ? splitEpisodeTitle(ep.OriginalTitle).seriesTitle.trim().toLowerCase() : '',
    title: ep.Title.trim().toLowerCase(),
    origTitle: (ep.OriginalTitle ?? '').trim().toLowerCase(),
  }))

  for (const series of seriesRows) {
    if (counts.has(series.const)) continue
    const names = Array.from(
      new Set([series.Title, series.OriginalTitle ?? ''].map(s => s.trim().toLowerCase()).filter(Boolean)),
    )
    if (names.length === 0) {
      counts.set(series.const, 0)
      continue
    }
    let total = 0
    for (const ep of episodes) {
      const matched = names.some(
        name =>
          ep.seriesTitle === name ||
          (ep.origSeriesTitle !== '' && ep.origSeriesTitle === name) ||
          ep.title.startsWith(`${name}:`) ||
          (ep.origTitle !== '' && ep.origTitle.startsWith(`${name}:`)),
      )
      if (matched) total++
    }
    counts.set(series.const, total)
  }

  return counts
}

export function findRatings(
  rows: IMDBRating[],
  month: number | null,
  query: string,
  sort: string,
  genre = '',
  episodeCounts?: Map<string, number>,
) {
  const search = query.trim().toLowerCase()
  const targetGenre = genre.trim().toLowerCase()
  return rows.filter(row => {
    if (month != null && Number(row.DateRated.slice(5, 7)) !== month) return false
    if (targetGenre) {
      const rowGenres = row.Genres.split(',').map(g => g.trim().toLowerCase())
      if (!rowGenres.includes(targetGenre)) return false
    }
    return !search || [
      row.Title,
      row.OriginalTitle ?? '',
      row.SeriesTitle ?? '',
      row.EpisodeTitle ?? '',
      row.Directors,
      row.Genres,
    ].some(s => s.toLowerCase().includes(search))
  }).sort((a, b) => {
    if (sort === 'episodes' && episodeCounts) {
      const ea = episodeCounts.get(a.const) ?? 0
      const eb = episodeCounts.get(b.const) ?? 0
      return eb - ea || (b.YourRating ?? -1) - (a.YourRating ?? -1) || (b.IMDbRating || 0) - (a.IMDbRating || 0) || a.Title.localeCompare(b.Title)
    }
    if (sort === 'rating') {
      const ra = a.YourRating ?? -1
      const rb = b.YourRating ?? -1
      return rb - ra || (b.IMDbRating || 0) - (a.IMDbRating || 0) || a.Title.localeCompare(b.Title)
    }
    if (sort === 'imdb') {
      return (b.IMDbRating || 0) - (a.IMDbRating || 0) || a.Title.localeCompare(b.Title)
    }
    if (sort === 'runtime') {
      return (b.Runtime || 0) - (a.Runtime || 0) || a.Title.localeCompare(b.Title)
    }
    return b.DateRated.localeCompare(a.DateRated) || a.Title.localeCompare(b.Title)
  })
}

export interface AnnualHistoryPoint {
  year: number
  total: number
  movies: number
  episodes: number
  other: number
  runtime: number
  ratedCount: number
  avgMine: number
  avgImdb: number
}

export function annualHistory(checkins: IMDBRating[]): AnnualHistoryPoint[] {
  const annual = new Map<number, {
    total: number
    movies: number
    episodes: number
    other: number
    runtime: number
    ratedCount: number
    mineSum: number
    imdbCount: number
    imdbSum: number
  }>()

  for (const r of checkins) {
    const year = Number(r.DateRated.slice(0, 4))
    if (!Number.isInteger(year) || year <= 0) continue
    const totals = annual.get(year) ?? {
      total: 0, movies: 0, episodes: 0, other: 0, runtime: 0,
      ratedCount: 0, mineSum: 0, imdbCount: 0, imdbSum: 0,
    }
    totals.total++
    if (isMovieType(r.TitleType)) totals.movies++
    else if (r.IsEpisode) totals.episodes++
    else totals.other++
    if (r.Runtime > 0) totals.runtime += r.Runtime
    if (isValidUserRating(r.YourRating)) {
      totals.ratedCount++
      totals.mineSum += r.YourRating
    }
    if (r.IMDbRating > 0) {
      totals.imdbCount++
      totals.imdbSum += r.IMDbRating
    }
    annual.set(year, totals)
  }

  return Array.from(annual, ([year, t]) => ({
    year,
    total: t.total,
    movies: t.movies,
    episodes: t.episodes,
    other: t.other,
    runtime: t.runtime,
    ratedCount: t.ratedCount,
    avgMine: t.ratedCount > 0 ? t.mineSum / t.ratedCount : 0,
    avgImdb: t.imdbCount > 0 ? t.imdbSum / t.imdbCount : 0,
  })).sort((a, b) => a.year - b.year)
}
