import { Clapperboard, Star } from 'lucide-react'
import { formatRuntime, locale, PERSONAS, t } from '../../i18n'
import type { WrappedData } from '../../types'

export function Summary({ data }: { data: WrappedData }) {
  const c = t.chapters
  const topSeries = data.topSeries[0]?.series
  const genre = data.topGenres[0]?.genre
  const persona = PERSONAS[locale][data.viewerPersona]
  const hasUserFavorites = data.topRatedMovies.length > 0
  const list = hasUserFavorites ? data.topRatedMovies : data.featuredTitles

  const hours = Math.round(data.totalRuntime / 60)
  const runtimeLabel = hours ? `${hours}h` : formatRuntime(data.totalRuntime)

  return (
    <div className="summary">
      <div className="summary-title"><Clapperboard size={22}/>IMDb Wrapped</div>
      <h2>{c.summaryHeading(data.year)}</h2>
      <p className="verdict">{persona.title}</p>
      <div className="summary-stats">
        <div><b>{data.totalTitles}</b>{c.summaryCheckins}</div>
        <div><b>{runtimeLabel}</b>{c.summaryRuntime}</div>
        {topSeries
          ? <div><b>{topSeries}</b>{c.summaryTopSeries}</div>
          : genre && <div><b>{genre}</b>{c.summaryTopGenre}</div>}
      </div>
      <h3>{hasUserFavorites ? c.summaryFavorites : c.summaryHighlights}</h3>
      <ol>
        {list.map((movie, i) => (
          <li key={movie.entryId}>
            <span>{i + 1}</span>
            <strong>{movie.Title || movie.const}</strong>
            {movie.YourRating !== null ? (
              <><Star size={15} fill="currentColor"/>{movie.YourRating}</>
            ) : movie.IMDbRating > 0 ? (
              <><Star size={15} fill="currentColor"/>{movie.IMDbRating.toFixed(1)}</>
            ) : null}
          </li>
        ))}
      </ol>
    </div>
  )
}
