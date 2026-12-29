import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { IMDBRating } from '../types'
import { t } from '../i18n'
import { annualHistory } from '../insights'

export function History({ ratings, year }: { ratings: IMDBRating[]; year: number }) {
  const h = t.history
  const points = useMemo(() => annualHistory(ratings), [ratings])
  const [pinned, setPinned] = useState(year)
  const selected = points.find(p => p.year === pinned) ?? points.at(-1)
  const scroller = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const node = scroller.current
    if (!node) return
    function center() {
      const button = node?.querySelector<HTMLButtonElement>('button[aria-pressed=true]')
      if (node && button) node.scrollLeft = button.offsetLeft - (node.clientWidth - button.offsetWidth) / 2
    }
    const observer = new ResizeObserver(center)
    observer.observe(node)
    center()
    return () => observer.disconnect()
  }, [points])

  if (!selected || points.length < 2) return null

  const maxBar = Math.max(1, ...points.map(p => Math.max(p.movies, p.episodes + p.other)))
  const axisStep = Math.max(1, Math.ceil(maxBar / 5))
  const axisMax = axisStep * 5
  const ticks = [5, 4, 3, 2, 1, 0].map(n => n * axisStep)

  return (
    <figure className="history">
      <figcaption className="history-top">
        <h2>{h.title}</h2>
        <small><i/>{h.legendMovies}<i/>{h.legendEpisodes}</small>
      </figcaption>
      <div className="history-plot">
        <div className="history-axis">{ticks.map(n => <span key={n}>{n}</span>)}</div>
        <div className="history-scroll" ref={scroller}>
          <div className="history-grid" style={{ minWidth: points.length * 56 }}>
            {points.map(p => {
              const epOther = p.episodes + p.other
              return (
                <button key={p.year} aria-pressed={p.year === selected.year}
                  aria-label={`${p.year}, ${p.movies} ${h.legendMovies}, ${epOther} ${h.legendEpisodes}`}
                  onClick={() => setPinned(p.year)} onFocus={() => setPinned(p.year)}>
                  <span className="history-bars">
                    <span style={{ height: (p.movies / axisMax) * 100 + '%' }}/>
                    <span style={{ height: (epOther / axisMax) * 100 + '%' }}/>
                  </span>
                  {p.year}
                </button>
              )
            })}
          </div>
        </div>
      </div>
      <p aria-live="polite">
        <strong>{selected.year}</strong> · {h.summary(selected.total, selected.movies, selected.episodes, selected.runtime, selected.ratedCount, selected.avgMine)}
      </p>
      <small>{h.footnote}</small>
    </figure>
  )
}
