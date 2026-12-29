import { Star } from 'lucide-react'
import { Ranking, List, Columns } from './slides/Charts'
import type { ReactNode } from 'react'
import type { MovieMetadata, WrappedData } from '../types'
import {
  formatMonth,
  formatRuntime,
  formatShortDate,
  formatTitleType,
  formatWeekday,
  orderedMonths,
  orderedWeekdays,
  t,
} from '../i18n'
import { Poster } from './Poster'
import { Summary } from './slides/Summary'

type Posters = Record<string, MovieMetadata>

export function chapters(data: WrappedData, metadata: Posters, format = '') {
  const {
    year,
    yearLabel,
    contrarianMovies,
    topRatedMovies,
    acclaimedTitles,
    topSeries,
    topSeriesBinge,
    topGenres,
    topDirectors,
    mediaDiet,
    totalTitles,
    ratedCount,
    moviesCount,
    moviesRuntime,
    episodesCount,
    episodesRuntime,
    uniqueSeriesCount,
    rewatchCount,
    sameYearReleasesCount,
    activeDay,
    weekendShare,
    totalRuntime,
    oldestTitle,
    newestTitle,
    bingeStreak,
  } = data

  const c = t.chapters
  const slides: Array<{ name: string; view: ReactNode }> = [
    { name: c.cover, view: <div className="story-cover"><Poster data={data}/></div> },
  ]

  const add = (name: string, tone: string, title: string, content: ReactNode, caption: string) => {
    slides.push({
      name,
      view: (
        <article className={'chapter ' + tone}>
          <div className="chapter-top"><span>{yearLabel} / {name}</span><Star fill="currentColor"/></div>
          <h2>{title}</h2>
          <div className="chapter-main">{content}</div>
          <p>{caption}</p>
        </article>
      ),
    })
  }

  const breakdown = c.statsBreakdown(moviesCount, episodesCount, uniqueSeriesCount, rewatchCount)
  const activeDayLabel = formatWeekday(activeDay.day).full
  add(
    c.stats,
    'teal',
    c.statsTitle,
    <div className="big-number">
      <b>{totalTitles}</b>
      {t.checkinsWord(totalTitles)}
      {totalRuntime > 0 && <strong>{c.statsRuntime(formatRuntime(totalRuntime))}</strong>}
      {breakdown && <strong>{breakdown}</strong>}
    </div>,
    c.statsCaption(activeDayLabel, activeDay.count),
  )

  if (!format && mediaDiet.some((row) => row.type !== 'Unknown')) {
    const topFormat = formatTitleType(mediaDiet[0].type)
    add(
      c.formats,
      'honey',
      c.formatsTitle,
      <List entries={mediaDiet.map((item) => ({ label: formatTitleType(item.type), count: item.count }))}/>,
      c.formatsCaption(mediaDiet[0].count, topFormat, moviesRuntime, episodesRuntime),
    )
  }

  if (topSeries.length > 0) {
    const leader = topSeries[0]
    add(
      format === 'tvseries' ? c.mostWatched : c.topSeries,
      'plum',
      c.topSeriesTitle,
      <List entries={topSeries.map((s) => ({ label: s.series, count: s.episodes }))}/>,
      c.topSeriesCaption(topSeries.length, leader.series, leader.episodes, leader.runtime),
    )
  }

  if (bingeStreak.count >= 2) {
    const includeYear = year === 0
    const formattedDate = formatShortDate(bingeStreak.date, undefined, includeYear)
    const caption = topSeriesBinge
      ? c.bingeCaptionSeries(
          topSeriesBinge.series,
          topSeriesBinge.count,
          formatShortDate(topSeriesBinge.date, undefined, includeYear),
        )
      : c.bingeCaptionDefault(formattedDate, bingeStreak.count)
    add(
      c.binge,
      'blue',
      c.bingeTitle,
      <div className="big-number">
        <b>{bingeStreak.count}</b>
        {c.bingeUnit}
        <strong>{c.bingeDateRuntime(formattedDate, bingeStreak.runtime)}</strong>
      </div>,
      caption,
    )
  }

  if (topRatedMovies.length > 0) {
    add(
      c.favorites,
      'rust',
      c.favoritesTitle,
      <Ranking movies={topRatedMovies} metadata={metadata}/>,
      c.favoritesCaption(ratedCount, totalTitles),
    )
  } else if (acclaimedTitles.length > 0) {
    add(
      c.acclaimed,
      'rust',
      c.acclaimedTitle,
      <Ranking movies={acclaimedTitles} metadata={metadata}/>,
      c.acclaimedCaption,
    )
  }

  if (contrarianMovies.length > 0) {
    add(
      c.underrated,
      'teal',
      c.underratedTitle,
      <Ranking movies={contrarianMovies.map((row) => row.movie)} metadata={metadata} compare/>,
      c.underratedCaption,
    )
  }

  if (topGenres.length > 0) {
    add(
      c.genres,
      'rust',
      c.genresTitle,
      <List entries={topGenres.map((g) => ({ label: g.genre, count: g.count }))}/>,
      c.genresCaption,
    )
  }

  if ((!format || format === 'movie') && topDirectors.length > 0) {
    add(
      c.directors,
      'blue',
      c.directorsTitle,
      <List entries={topDirectors.map((d) => ({ label: d.name, count: d.count }))}/>,
      c.directorsCaption,
    )
  }

  const months = orderedMonths.map((key) => ({
    key,
    label: formatMonth(key).short,
    full: formatMonth(key).full,
    count: data.monthlyStats[key] ?? 0,
  }))
  const peakMonth = months.reduce((a, b) => (a.count >= b.count ? a : b))
  add(
    c.months,
    'teal',
    peakMonth.full,
    <Columns entries={months.map(({ label, count }) => ({ label, count }))}/>,
    c.monthsCaption(peakMonth.count, peakMonth.full),
  )

  const weekdays = orderedWeekdays.map((key) => ({
    key,
    label: formatWeekday(key).short,
    full: formatWeekday(key).full,
    count: data.weekdayStats[key] ?? 0,
  }))
  const peakWeekday = weekdays.reduce((a, b) => (a.count >= b.count ? a : b))
  add(
    c.weekdays,
    'honey',
    peakWeekday.full,
    <Columns entries={weekdays.map(({ label, count }) => ({ label, count }))}/>,
    c.weekdaysCaption(peakWeekday.full, peakWeekday.count, weekendShare),
  )

  const decades = Object.entries(data.decadeDistribution)
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count)
  if (decades.length > 0) {
    add(
      c.decades,
      'plum',
      c.decadesTitle,
      <List entries={decades}/>,
      c.decadesCaption(sameYearReleasesCount, year),
    )
  }

  if (format && oldestTitle.Year > 0 && newestTitle.Year > oldestTitle.Year) {
    add(
      c.timeMachine,
      'teal',
      c.timeMachineTitle(newestTitle.Year - oldestTitle.Year),
      <div className="time-pair">
        {[oldestTitle, newestTitle].map((m) => (
          <div key={m.entryId}>
            <b>{m.Year}</b>
            <strong>{m.Title || m.const}</strong>
          </div>
        ))}
      </div>,
      c.timeMachineCaption,
    )
  }

  slides.push({ name: c.summary, view: <Summary data={data}/> })
  return slides
}
