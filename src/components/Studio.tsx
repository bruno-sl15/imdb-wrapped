import { useEffect, useMemo, useRef, useState } from 'react'
import { Check, Download, Printer, RotateCcw } from 'lucide-react'
import { t } from '../i18n'
import { editions, paintPrint, type PosterLineupItem } from '../prints'
import { downloadSlide } from '../share'
import type { IMDBRating, WrappedData } from '../types'

interface PosterOption extends PosterLineupItem {
  id: string
  year: number
}

function buildPosterOptions(rows: IMDBRating[]): PosterOption[] {
  const map = new Map<string, PosterOption>()
  for (const r of rows) {
    if (r.IsEpisode && r.SeriesTitle) {
      const id = `series:${r.SeriesTitle.toLowerCase()}`
      if (!map.has(id)) map.set(id, { id, title: r.SeriesTitle, year: r.Year })
    } else {
      const id = r.const
      if (!map.has(id)) map.set(id, { id, title: r.Title || r.const, year: r.Year })
    }
  }
  return [...map.values()].sort((a, b) => a.title.localeCompare(b.title))
}

function optionIdFor(item: IMDBRating): string {
  return item.IsEpisode && item.SeriesTitle ? `series:${item.SeriesTitle.toLowerCase()}` : item.const
}

export function Studio({ data, rows, active }: { data: WrappedData; rows: IMDBRating[]; active: boolean }) {
  const s = t.studio
  const [edition, setEdition] = useState(editions[0])
  const [credit, setCredit] = useState('')
  const [stats, setStats] = useState(true)

  const options = useMemo(() => buildPosterOptions(rows), [rows])
  const initial = useMemo(() => {
    const ids = data.featuredTitles.slice(0, 3).map(optionIdFor)
    const unique = [...new Set(ids)].filter(id => options.some(o => o.id === id))
    for (const opt of options) {
      if (unique.length >= 3) break
      if (!unique.includes(opt.id)) unique.push(opt.id)
    }
    return unique
  }, [data.featuredTitles, options])

  const [selected, setSelected] = useState(initial)
  const lineup = useMemo(
    () => selected.map(id => options.find(m => m.id === id)).filter((m): m is PosterOption => Boolean(m)),
    [options, selected],
  )
  const [status, setStatus] = useState<'ready' | 'error' | 'loading'>('loading')
  const canvas = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    if (!active) return
    const art = new Image()
    let cancelled = false
    art.src = edition.src
    const timer = setTimeout(async () => {
      try {
        await Promise.all([art.decode(), document.fonts.load('45px Anton'), document.fonts.load('800 17px "DM Sans"')])
        if (cancelled || !canvas.current) return
        paintPrint(canvas.current, art, edition, data, credit, lineup, stats)
        setStatus('ready')
      } catch {
        if (!cancelled) setStatus('error')
      }
    }, 90)
    return () => { cancelled = true; clearTimeout(timer) }
  }, [active, edition, credit, lineup, stats, data])

  function download() {
    canvas.current?.toBlob(blob => {
      if (blob) downloadSlide(blob, 'my-' + (data.year > 0 ? data.year : 'all-years') + '-' + edition.title.toLowerCase().replaceAll(' ', '-') + '.png')
      else setStatus('error')
    })
  }

  return (
    <section className="wide studio" hidden={!active}>
      <div className="studio-controls">
        <h1>{s.heading}<span>.</span></h1>
        <p>{s.subtitle}</p>
        <fieldset>
          <legend>{s.artwork}</legend>
          <div className="editions">
            {editions.map((option, idx) => (
              <button key={option.title} aria-pressed={option === edition} onClick={() => {
                if (option !== edition) { setStatus('loading'); setEdition(option) }
              }}>
                <img src={option.src} alt=""/>{s.editions[idx] ?? option.title}
                {option === edition && <Check size={16}/>}
              </button>
            ))}
          </div>
        </fieldset>
        <label className="studio-field"><span className="field-title">{s.openingCredit}</span>
          <input placeholder={s.creditPlaceholder} maxLength={28} value={credit}
            onChange={e => { setStatus('loading'); setCredit(e.target.value) }}/>
        </label>
        <fieldset>
          <legend>{s.yourSelection}</legend>
          {lineup.map((item, i) => (
            <label className="lineup" key={i}>
              <span>0{i + 1}</span>
              <select aria-label={s.favoriteAria(i + 1)} value={item.id} onChange={e => {
                const other = e.target.value
                setStatus('loading')
                setSelected(selected.map(id => id === item.id ? other : id === other ? item.id : id))
              }}>
                {options.map(m => <option key={m.id} value={m.id}>{m.title}{m.year ? ' (' + m.year + ')' : ''}</option>)}
              </select>
            </label>
          ))}
        </fieldset>
        <label className="stats-choice"><input type="checkbox" checked={stats}
          onChange={e => { setStatus('loading'); setStats(e.target.checked) }}/>{s.includeStats}</label>
        <button className="reset-print" onClick={() => {
          setStatus('loading'); setCredit(''); setStats(true); setEdition(editions[0]); setSelected(initial)
        }}><RotateCcw size={15}/>{s.resetPoster}</button>
      </div>
      <div className="studio-sheet">
        <canvas ref={canvas} aria-label={data.yearLabel + ' poster featuring ' + lineup.map(m => m.title).join(', ')}/>
        <div className="print-actions">
          <button className="action primary" onClick={download} disabled={status !== 'ready'}><Download size={18}/>{s.savePoster}</button>
          <button className="action secondary" onClick={() => window.print()} disabled={status !== 'ready'}><Printer size={18}/>{s.printPdf}</button>
        </div>
        {status === 'error' ? <p role="alert">{s.renderError}</p> : <p>{s.spec}</p>}
      </div>
    </section>
  )
}
