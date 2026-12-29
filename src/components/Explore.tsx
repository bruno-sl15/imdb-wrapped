import { Archive } from './Archive'
import { History } from './History'
import { useMemo, useState } from 'react'
import { ArrowUpRight, Search, Star } from 'lucide-react'
import type { IMDBRating, WrappedData } from '../types'
import { formatMonth, formatRuntime, orderedMonths, t } from '../i18n'
import { getWrappedData } from '../imdbParser'
import { findRatings, genreShift, inYear } from '../insights'

interface ExploreProps {
  data: WrappedData
  ratings: IMDBRating[]
  years: number[]
  format: string
}

export function Explore({ data, ratings, years, format }: ExploreProps) {
  const e = t.explore
  const alternatives = years.filter(year => year !== data.year)
  const [compare, setCompare] = useState<number | undefined>(alternatives.find(y => y < data.year) ?? alternatives[0])
  const [month, setMonth] = useState<number | null>(null)
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState('recent')
  const [limit, setLimit] = useState(10)
  const [seriesLimit, setSeriesLimit] = useState(8)

  const rows = useMemo(() => inYear(ratings, data.year), [ratings, data.year])
  const baseline = useMemo(() => compare ? getWrappedData(ratings, compare) : null, [ratings, compare])
  const shift = useMemo(() => compare ? genreShift(rows, inYear(ratings, compare)) : null, [rows, ratings, compare])
  const results = useMemo(() => findRatings(rows, month, query, sort), [rows, month, query, sort])

  const entries = orderedMonths.map(key => [key, data.monthlyStats[key] ?? 0] as const)
  const max = Math.max(1, ...entries.map(([, c]) => c), ...Object.values(baseline?.monthlyStats ?? {}))

  const metrics: Array<[string, string | number, string | null]> = [
    [e.metricCheckins, data.totalTitles, baseline ? `${baseline.totalTitles} ${e.inYear(baseline.year)}` : null],
    [e.metricMovies, data.moviesCount, baseline ? `${baseline.moviesCount} ${e.inYear(baseline.year)}` : null],
    [
      e.metricEpisodes,
      data.episodesCount,
      baseline
        ? `${baseline.episodesCount} ${e.inYear(baseline.year)}`
        : data.uniqueSeriesCount > 0
          ? e.acrossSeries(data.uniqueSeriesCount)
          : null,
    ],
    [e.metricRuntime, formatRuntime(data.totalRuntime), baseline ? `${formatRuntime(baseline.totalRuntime)} ${e.inYear(baseline.year)}` : null],
  ]

  const topSeries = data.topSeries[0]
  const topHighlight = data.topRatedMovies[0] ?? data.featuredTitles[0]
  const maxSeriesEpisodes = Math.max(1, data.topSeries[0]?.episodes ?? 1)

  return (
    <section className="explore wide">
      <div className="section-title">
        <h1>{e.heading}<span>.</span></h1>
        {alternatives.length > 0 && <label>{e.compareWith}
          <select value={compare ?? 0} onChange={ev => setCompare(Number(ev.target.value))}>
            {alternatives.map(year => <option key={year}>{year}</option>)}
            <option value="0">{e.none}</option>
          </select>
        </label>}
      </div>

      <div className="metrics">
        {metrics.map(([label, value, sub]) => (
          <div key={label}>
            <h2>{label}</h2>
            <strong>{value}</strong>
            {sub && <small>{sub}</small>}
          </div>
        ))}
      </div>

      <div className="insight-layout">
        <figure className="comparison">
          <figcaption>
            <h2>{e.byMonthTitle}</h2>
            <span>{data.year}</span>{baseline && <span>{baseline.year}</span>}
          </figcaption>
          <div className="month-chart">
            {entries.map(([key, count], i) => {
              const prev = baseline?.monthlyStats[key] ?? 0
              const { full, short } = formatMonth(key)
              const description = e.monthSummary(full, count, data.year, baseline ? prev : undefined, compare)
              return (
                <button key={key} aria-label={description} title={description} aria-pressed={month === i + 1}
                  onClick={() => { setMonth(month === i + 1 ? null : i + 1); setLimit(10) }}>
                  <span className="pair">
                    <span style={{ height: count / max * 100 + '%' }}><b>{count || ''}</b></span>
                    {baseline && <span style={{ height: prev / max * 100 + '%' }}/>}
                  </span>
                  <span>{short}</span>
                </button>
              )
            })}
          </div>
          <p aria-live="polite">
            {month === null
              ? e.selectMonthHint
              : e.monthSummary(
                  formatMonth(entries[month - 1][0]).full,
                  entries[month - 1][1],
                  data.year,
                  baseline ? baseline.monthlyStats[entries[month - 1][0]] : undefined,
                  compare,
                )}
            {month !== null && <button className="jump" onClick={() => document.getElementById('titles')?.scrollIntoView()}>{e.showTitles}</button>}
          </p>
        </figure>
        <aside>
          {shift ? <>
            <h2>{e.genreShiftTitle}</h2>
            <strong>{shift.genre} {shift.change > 0 ? '↗' : '↘'}</strong>
            <p>{e.genreShiftBody(shift.genre, shift.then, shift.base, compare!, shift.now, shift.total, data.year)}</p>
            <small>{e.genreShiftFoot}</small>
          </> : topSeries ? <>
            <h2>{e.topSeriesCardTitle}</h2>
            <strong>{topSeries.series}</strong>
            <p>{e.topSeriesCardBody(topSeries.episodes, topSeries.runtime)}</p>
            {baseline?.topSeries[0] && (
              <small>{e.topSeriesCardPrev(baseline.year, baseline.topSeries[0].series, baseline.topSeries[0].episodes)}</small>
            )}
          </> : topHighlight ? <>
            <h2>{e.topPickCardTitle}</h2>
            <strong>{topHighlight.Title || topHighlight.const}</strong>
            <p>
              {topHighlight.YourRating !== null
                ? e.topPickCardRated(topHighlight.YourRating)
                : topHighlight.IMDbRating > 0
                  ? e.topPickCardImdb(topHighlight.IMDbRating)
                  : ''}
            </p>
          </> : null}
        </aside>
      </div>

      {data.topSeries.length > 0 && (
        <section className="series-panel" aria-labelledby="series-heading">
          <div className="series-head">
            <h2 id="series-heading">{e.seriesPanelTitle}</h2>
            <small>{e.seriesPanelSummary(data.topSeries.length, data.episodesCount)}</small>
          </div>
          <ol className="series-list">
            {data.topSeries.slice(0, seriesLimit).map((item, idx) => (
              <li key={item.series}>
                <span className="series-rank">{String(idx + 1).padStart(2, '0')}</span>
                <div className="series-info">
                  <div className="series-row">
                    <strong>{item.series}</strong>
                    <span className="series-meta">
                      {item.episodes} {t.episodesWord(item.episodes)}
                      {item.runtime > 0 ? ` · ${formatRuntime(item.runtime)}` : ''}
                      {item.bestRated !== null ? ` · ★ ${item.bestRated}` : ''}
                    </span>
                  </div>
                  <div className="series-bar"><div style={{ width: (item.episodes / maxSeriesEpisodes) * 100 + '%' }}/></div>
                </div>
              </li>
            ))}
          </ol>
          {data.topSeries.length > seriesLimit && (
            <button className="action secondary" onClick={() => setSeriesLimit(seriesLimit + 12)}>{e.showMoreSeries}</button>
          )}
        </section>
      )}

      <History ratings={ratings} year={data.year}/>
      <Archive ratings={ratings} format={format}/>

      <div className="library-head" id="titles">
        <h2>{e.titlesHeading(month ? formatMonth(entries[month - 1][0]).full + ' ' : '', data.year, results.length)}</h2>
        {month && <button onClick={() => setMonth(null)}>{e.allMonths}</button>}
        <label><Search size={16}/><input type="search" placeholder={e.searchPlaceholder} aria-label={e.searchAria}
          value={query} onChange={ev => { setQuery(ev.target.value); setLimit(10) }}/></label>
        <select aria-label={e.sortAria} value={sort} onChange={ev => setSort(ev.target.value)}>
          <option value="recent">{e.sortRecent}</option>
          <option value="rating">{e.sortRating}</option>
          <option value="imdb">{e.sortImdb}</option>
          <option value="runtime">{e.sortRuntime}</option>
        </select>
      </div>

      {!results.length && <p className="empty">{e.emptyResults}</p>}
      <ul className="library">
        {results.slice(0, limit).map(r => (
          <li key={r.entryId}>
            <div>
              <a href={'https://www.imdb.com/title/' + r.const + '/'} target="_blank" rel="noreferrer">
                {r.IsEpisode && r.SeriesTitle && r.EpisodeTitle
                  ? `${r.SeriesTitle} · ${r.EpisodeTitle}`
                  : (r.Title || r.const)} <ArrowUpRight size={15}/>
              </a>
              <small>{[r.Year, r.Directors, r.Genres.replace(/,\s*/g, ', ')].filter(Boolean).join(' · ')}</small>
            </div>
            <time>{r.DateRated}</time>
            <span>IMDb {r.IMDbRating || '—'}</span>
            {r.YourRating !== null
              ? <strong><Star size={15} fill="currentColor"/>{r.YourRating}</strong>
              : <strong className="unrated">—</strong>}
          </li>
        ))}
      </ul>
      {results.length > limit && <button className="action secondary" onClick={() => setLimit(limit + 30)}>{e.showMoreTitles}</button>}
      <p className="method">{e.method}</p>
    </section>
  )
}
