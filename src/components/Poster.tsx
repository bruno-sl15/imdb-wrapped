import type { WrappedData } from '../types'
import { t } from '../i18n'

type PosterStats = Pick<
  WrappedData,
  'year' | 'yearLabel' | 'totalTitles' | 'totalRuntime' | 'moviesCount' | 'episodesCount' | 'uniqueSeriesCount' | 'averageImdbRating'
>

// The same print appears in the preview and the user's opening frame.
export function Poster({ data }: { data: PosterStats }) {
  const hours = Math.round(data.totalRuntime / 60)
  const runtimeValue = hours ? `${hours}h` : data.totalRuntime ? `${data.totalRuntime}m` : '—'
  const displayYear = data.yearLabel || String(data.year)
  const isRange = displayYear.length > 4

  const stubs: Array<[string | number, string]> =
    data.moviesCount > 0 && data.episodesCount > 0
      ? [
          [data.moviesCount, t.ticketMovies],
          [data.episodesCount, t.ticketEpisodes],
          [runtimeValue, t.ticketRuntime],
        ]
      : data.episodesCount > 0
        ? [
            [data.episodesCount, t.ticketEpisodes],
            [data.uniqueSeriesCount, t.seriesWord(data.uniqueSeriesCount)],
            [runtimeValue, t.ticketRuntime],
          ]
        : [
            [data.totalTitles, t.ticketCheckins],
            [runtimeValue, t.ticketRuntime],
            [data.averageImdbRating > 0 ? data.averageImdbRating.toFixed(1) : '—', t.ticketImdb],
          ]

  return (
    <div className="ticket">
      <div className="ticket-print">
        <div className="ticket-edition"><span>★</span> {data.year === 0 ? t.ticketEditionAllYears : t.ticketEdition} <span>★</span></div>
        <div className={isRange ? 'ticket-year range' : 'ticket-year'}>{displayYear}</div>
      </div>
      <div className="ticket-stub">
        {stubs.map(([value, label]) => (
          <div key={label}><strong>{value}</strong>{label}</div>
        ))}
      </div>
    </div>
  )
}
