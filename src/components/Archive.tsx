import { Clapperboard, Printer } from 'lucide-react'
import { useMemo } from 'react'
import type { IMDBRating } from '../types'
import { formatTitleType, t } from '../i18n'
import { isMovieType, isSeriesType } from '../imdbParser'
import { annualHistory } from '../insights'

const pageSize = 7

function buildArchive(ratings: IMDBRating[]) {
  const groups = new Map<number, IMDBRating[]>()
  const uniqueSeries = new Set<string>()
  let totalRuntime = 0
  let totalMovies = 0

  for (const r of ratings) {
    const year = Number(r.DateRated.slice(0, 4))
    if (!groups.has(year)) groups.set(year, [])
    groups.get(year)!.push(r)
    if (r.Runtime > 0) totalRuntime += r.Runtime
    if (isMovieType(r.TitleType)) totalMovies++
    if (r.IsEpisode && r.SeriesTitle) uniqueSeries.add(r.SeriesTitle.toLowerCase())
    else if (isSeriesType(r.TitleType) && r.Title) uniqueSeries.add(r.Title.toLowerCase())
  }

  const years = [...groups].sort(([a], [b]) => a - b).map(([year, rows]) => {
    let movies = 0
    let episodes = 0
    const seriesCounts = new Map<string, { name: string; count: number }>()
    for (const r of rows) {
      if (isMovieType(r.TitleType)) movies++
      if (r.IsEpisode) {
        episodes++
        const name = r.SeriesTitle || r.Title
        const key = name.toLowerCase()
        const prev = seriesCounts.get(key) ?? { name, count: 0 }
        prev.count++
        seriesCounts.set(key, prev)
      }
    }
    const topSeries = [...seriesCounts.values()].sort((a, b) => b.count - a.count)[0] ?? null

    // Top 3 distinct picks: user-rated first, then IMDb score, deduplicated by series/title.
    const seen = new Set<string>()
    const top: IMDBRating[] = []
    const sorted = [...rows].sort((a, b) =>
      (b.YourRating ?? -1) - (a.YourRating ?? -1) ||
      (b.IMDbRating || 0) - (a.IMDbRating || 0),
    )
    for (const item of sorted) {
      const key = item.IsEpisode && item.SeriesTitle ? `series:${item.SeriesTitle.toLowerCase()}` : item.const
      if (seen.has(key)) continue
      seen.add(key)
      top.push(item)
      if (top.length >= 3) break
    }

    return { year, count: rows.length, movies, episodes, topSeries, top }
  })

  const pages = Array.from({ length: Math.ceil(years.length / pageSize) }, (_, i) =>
    years.slice(i * pageSize, (i + 1) * pageSize),
  )

  return {
    years,
    pages,
    totalHours: Math.round(totalRuntime / 60),
    totalSeries: uniqueSeries.size,
    totalMovies,
    history: annualHistory(ratings),
  }
}

export function Archive({ ratings, format }: { ratings: IMDBRating[]; format: string }) {
  const a = t.archive
  const { years, pages, totalHours, totalSeries, totalMovies, history } = useMemo(() => buildArchive(ratings), [ratings])
  if (!years.length) return null

  const range = years.length > 1 ? `${years[0].year} — ${years.at(-1)!.year}` : years[0].year
  const labelStep = Math.max(1, Math.ceil(history.length / 14))
  const busiest = years.reduce((x, y) => (x.count >= y.count ? x : y))
  const maxVolume = Math.max(1, ...history.map(h => h.total))
  const axisMax = Math.ceil(maxVolume / 5) * 5
  const yTicks = [0, 1, 2, 3, 4, 5].map(i => Math.round((axisMax / 5) * i))

  const header = (n: number) => (
    <header>
      <Clapperboard size={25}/> IMDb Wrapped <span>{format ? formatTitleType(format) : a.allTitles} &nbsp; / &nbsp; {range}</span>
      <b>{String(n).padStart(2, '0')}</b>
    </header>
  )

  return (
    <>
      <div className="print-invite">
        <div>
          <h2>{a.inviteTitle}</h2>
          <small>{a.inviteMeta(range, ratings.length, pages.length + 1)}</small>
        </div>
        <button className="action secondary" onClick={() => window.print()}><Printer size={17}/>{a.printBtn}</button>
      </div>
      <section className="archive" aria-label={a.ariaLabel}>
        <article>
          {header(1)}
          <h1>{a.coverH1a} <em>{a.coverH1b}</em></h1>
          <div className="archive-totals">
            <div><b>{ratings.length}</b>{a.totalCheckins}</div>
            <div><b>{years.length}</b>{a.totalYears(years.length)}</div>
            <div><b>{totalHours}h</b>{a.totalHours}</div>
            <div><b>{totalSeries > 0 ? totalSeries : totalMovies}</b>{totalSeries > 0 ? a.totalSeries : t.ticketMovies}</div>
          </div>
          {history.length >= 2 && <div className="archive-trend">
            <h2>{a.trendTitle}</h2>
            <div className="archive-key"><b>● &nbsp; {a.trendKeyTotal}</b><b>● &nbsp; {a.trendKeyMovies}</b></div>
            <div className="plot-area">
              {yTicks.map((val, idx) => <span key={idx} style={{ bottom: (idx / 5) * 100 + '%' }}>{val}</span>)}
              <svg viewBox="0 0 680 260" preserveAspectRatio="none" aria-hidden>
                {(['total', 'movies'] as const).map(field => {
                  const points = history.map((row, i) => [
                    16 + (i / (history.length - 1)) * 648,
                    (1 - row[field] / axisMax) * 260,
                  ])
                  return (
                    <g key={field} color={field === 'total' ? '#c34120' : '#096c66'}>
                      <polyline points={points.map(p => p.join(',')).join(' ')} stroke="currentColor" fill="none" strokeWidth="3"/>
                      {points.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="5" fill="currentColor"/>)}
                    </g>
                  )
                })}
              </svg>
              {history.map((row, i) => (history.length - i - 1) % labelStep === 0 &&
                <b key={row.year} style={{ left: (16 + (i / (history.length - 1)) * 648) / 6.8 + '%' }}>{row.year}</b>)}
            </div>
            <p>{a.trendFootnote}</p>
          </div>}
          <div className="archive-highlight">
            <div><small>{a.mostActive}</small><b>{busiest.year}</b></div>
            <div>
              <strong>{busiest.count} {t.checkinsWord(busiest.count)}</strong>
              <p>
                {busiest.topSeries
                  ? `${a.topSeriesPrefix}${busiest.topSeries.name} (${busiest.topSeries.count} eps)`
                  : busiest.top[0]
                    ? `${a.topPickPrefix}${busiest.top[0].Title}`
                    : ''}
              </p>
            </div>
          </div>
          <footer>{a.footer} <span>{range}</span></footer>
        </article>
        {pages.map((page, i) => (
          <article key={page[0].year}>
            {header(i + 2)}
            <h1>{a.picksH1a} <em>{a.picksH1b}</em></h1>
            <p>{a.picksDesc}</p>
            <div className="archive-list">
              {page.map(row => (
                <div key={row.year} className="year-row">
                  <div><b>{row.year}</b><small>{a.yearSummary(row.count, row.movies, row.episodes)}</small></div>
                  <ol>
                    {row.top.map(r => (
                      <li key={r.entryId}>
                        <span>{r.IsEpisode && r.SeriesTitle ? r.SeriesTitle : r.Title}</span>
                        <strong>{r.YourRating !== null ? `★ ${r.YourRating}` : r.IMDbRating > 0 ? `IMDb ${r.IMDbRating.toFixed(1)}` : ''}</strong>
                      </li>
                    ))}
                  </ol>
                </div>
              ))}
            </div>
            <footer>{a.footer} <span>{range}</span></footer>
          </article>
        ))}
      </section>
    </>
  )
}
