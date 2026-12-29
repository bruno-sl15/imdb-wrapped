import { expect, test } from 'bun:test'
import { ALL_YEARS, parseIMDBCSV, getWrappedData } from '../src/imdbParser'
import { annualHistory, countEpisodesForSeries, findRatings, genreShift, inYear } from '../src/insights'

const header = 'Position,Const,Created,Modified,Description,Title,Original Title,URL,Title Type,IMDb Rating,Runtime (mins),Year,Genres,Num Votes,Release Date,Directors,Your Rating,Date Rated'
const rows = parseIMDBCSV([
  header,
  '1,tt01,2025-03-01,2025-03-01,,Uno,One,,Movie,7.5,110,2020,Drama,1000,,Dir A,9,2025-03-01',
  '2,tt02,2026-01-01,2026-01-01,,Dos,Two,,Movie,7.0,95,2021,Crime,1000,,Dir B,,',
  '3,tt03,2026-01-02,2026-01-02,,"The Americans: Rede de Espionagem: Echo","The Americans: Echo",,TV Episode,9.1,47,2014,Drama,5000,,Dir C,10,2026-01-02',
  '4,tt04,2026-12-31,2026-12-31,,Cuatro,Four,,Movie,8.2,140,2022,Drama,2000,,Dir D,,',
  '5,tt06,2026-03-01invalid,2026-03-01,,Seis,Six,,Movie,8.0,100,2020,Drama,1000,,Dir E,9,2026-03-01invalid',
].join('\n'))

test('preserves unrated check-ins, episode series titles, and rejects malformed dates', () => {
  expect(rows).toHaveLength(4)
  expect(rows[0]).toMatchObject({ Title: 'Uno', OriginalTitle: 'One', YourRating: 9 })
  expect(rows[1]).toMatchObject({ Title: 'Dos', YourRating: null })
  expect(rows[2]).toMatchObject({
    SeriesTitle: 'The Americans: Rede de Espionagem',
    EpisodeTitle: 'Echo',
    IsEpisode: true,
    YourRating: 10,
  })
  expect(getWrappedData(rows, 2026)?.totalTitles).toBe(3)
})

test('annualHistory aggregates movies, episodes, runtime, and optional ratings per year', () => {
  expect(annualHistory(rows)).toEqual([
    { year: 2025, total: 1, movies: 1, episodes: 0, other: 0, runtime: 110, ratedCount: 1, avgMine: 9, avgImdb: 7.5 },
    { year: 2026, total: 3, movies: 2, episodes: 1, other: 0, runtime: 282, ratedCount: 1, avgMine: 10, avgImdb: 8.1 },
  ])
})

test('filters months, searches series/episode/original titles, and sorts cleanly with unrated items', () => {
  const current = inYear(rows, 2026)
  expect(findRatings(current, 1, ' TW ', 'recent').map(r => r.Title)).toEqual(['Dos'])
  expect(findRatings(current, 1, 'espionagem', 'recent').map(r => r.EpisodeTitle)).toEqual(['Echo'])
  expect(findRatings(current, null, '', 'rating').map(r => r.const)).toEqual(['tt03', 'tt04', 'tt02'])
  expect(findRatings(current, null, '', 'runtime').map(r => r.const)).toEqual(['tt04', 'tt02', 'tt03'])
})

test('genre shifts use the share of titles with usable genres, ignore TV episodes by default, and allow opting in for episode view', () => {
  const make = (n: number, Genres: string, isEpisode = false) =>
    Array.from({ length: n }, () => ({ ...rows[0], Genres, IsEpisode: isEpisode }))
  const current = [...make(5, 'Drama, Drama'), ...make(5, 'Mystery'), ...make(2, ''), ...make(20, 'Comedy', true)]
  const baseline = make(5, 'Drama')
  expect(genreShift(current, baseline)).toEqual({ genre: 'Drama', now: 5, then: 5, total: 10, base: 5, change: -0.5 })
  expect(genreShift(make(6, 'Comedy', true), make(6, 'Drama', true), true)?.genre).toBe('Comedy')
  expect(genreShift(current, make(4, 'Drama'))).toBeNull()
  expect(genreShift(current, current)).toBeNull()
  expect(inYear(rows, ALL_YEARS)).toHaveLength(rows.length)
})

test('filters by genre, counts episodes per series, and sorts series by most episodes watched', () => {
  const seriesAndEps = parseIMDBCSV([
    header,
    '1,tt10,2026-01-05,2026-01-05,,Alpha Show,Alpha Show,,Série de TV,8.5,50,2020,"Drama,Sci-Fi",5000,,Dir A,9,2026-01-05',
    '2,tt11,2026-01-10,2026-01-10,,Beta Show,Beta Show,,Minissérie,8.8,60,2022,"Crime,Drama",6000,,Dir B,10,2026-01-10',
    '3,tt12,2026-01-06,2026-01-06,,"Alpha Show: Ep 1","Alpha Show: Ep 1",,Episódio de TV,8.1,45,2020,"Drama,Sci-Fi",1000,,Dir A,,',
    '4,tt13,2026-01-07,2026-01-07,,"Alpha Show: Part 2: Finale","Alpha Show: Part 2: Finale",,Episódio de TV,8.9,55,2020,"Drama,Sci-Fi",1200,,Dir A,,',
    '5,tt14,2026-01-11,2026-01-11,,"Beta Show: Pilot","Beta Show: Pilot",,Episódio de TV,8.4,60,2022,"Crime,Drama",1500,,Dir B,,',
  ].join('\n'))

  const seriesRows = seriesAndEps.filter(r => !r.IsEpisode)
  const counts = countEpisodesForSeries(seriesRows, seriesAndEps)
  expect(counts.get('tt10')).toBe(2)
  expect(counts.get('tt11')).toBe(1)

  expect(findRatings(seriesRows, null, '', 'episodes', '', counts).map(r => r.const)).toEqual(['tt10', 'tt11'])
  expect(findRatings(seriesRows, null, '', 'recent', 'Crime', counts).map(r => r.const)).toEqual(['tt11'])
})
