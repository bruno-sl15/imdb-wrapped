import { useEffect, useMemo, useRef, useState } from 'react'
import { ChartColumn, ChevronLeft, ChevronRight, Download, Film, Image, LoaderCircle, Share2, X } from 'lucide-react'
import type { IMDBRating, MovieMetadata, WrappedData } from '../types'
import { formatTitleType, t } from '../i18n'
import { ALL_YEARS } from '../imdbParser'
import { captureSlide, downloadSlide, publicSiteLabel, shareSlide } from '../share'
import { inYear } from '../insights'
import { Appearance } from './Appearance'
import { chapters } from './Chapters'
import { Explore } from './Explore'
import { Studio } from './Studio'

interface WrappedProps {
  data: WrappedData
  ratings: IMDBRating[]
  allRatings: IMDBRating[]
  years: number[]
  onYear: (year: number) => void
  formats: string[]
  format: string
  onFormat: (format: string) => void
  original: boolean
  onOriginal?: (original: boolean) => void
  onClose: () => void
  demo: boolean
  metadata: Record<string, MovieMetadata>
  onRequestMetadata: (ids: string[]) => void
}

const siteHost = publicSiteLabel()
const modeIcons = { Story: Film, Explore: ChartColumn, Poster: Image } as const
type ModeKey = keyof typeof modeIcons

export function Wrapped(props: WrappedProps) {
  const {data, years, ratings, allRatings, onYear, demo, onClose, formats, format, original, onOriginal, metadata, onRequestMetadata} = props
  const [studioOpened, setStudioOpened] = useState(false)
  const [mode, setMode] = useState<ModeKey>('Story')
  const rows = useMemo(() => inYear(ratings, data.year), [ratings, data.year])
  const key = data.year + format
  const studioKey = key + String(original)

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [mode])

  useEffect(() => {
    function exit(event: KeyboardEvent) {
      if (event.key === 'Escape' && !(event.target instanceof HTMLInputElement || event.target instanceof HTMLSelectElement)) onClose()
    }
    window.addEventListener('keydown', exit)
    return () => window.removeEventListener('keydown', exit)
  }, [onClose])

  return (
    <main className="recap">
      <header className="work-header">
        <div className="wide toolbar">
          <button onClick={onClose} aria-label={t.closeRecap} className="return"><X size={19}/>{demo ? t.exitDemo : t.close}</button>
          <nav aria-label="Recap views">
            {(Object.keys(modeIcons) as ModeKey[]).map((modeKey) => {
              const Icon = modeIcons[modeKey]
              return (
                <button key={modeKey} onClick={() => {
                  if (modeKey === 'Poster') setStudioOpened(true)
                  setMode(modeKey)
                }} aria-pressed={mode === modeKey}>
                  <Icon size={17}/>{t.modes[modeKey]}
                </button>
              )
            })}
          </nav>
          <Appearance/>
        </div>
        <div className="wide filters">
          <select value={data.year} onChange={e => onYear(Number(e.target.value))} aria-label={t.yearSelect}>
            <option value={ALL_YEARS}>{t.allYears}</option>
            {years.map(year => <option key={year} value={year}>{year}</option>)}
          </select>
          {formats.length > 0 && <select value={format} aria-label={t.typeSelect} onChange={e => props.onFormat(e.target.value)}>
            <option value="">{t.allTypes}</option>
            {formats.map(type => <option key={type} value={type}>{formatTitleType(type)}</option>)}
          </select>}
          {onOriginal && <label><input type="checkbox" checked={original} onChange={e => onOriginal(e.target.checked)}/>{t.originalTitles}</label>}
          <span>{demo ? t.sample : t.yourExport} · {ratings.length.toLocaleString()} {t.checkinsWord(ratings.length)}</span>
        </div>
      </header>
      {mode === 'Story' && <Story key={'story' + key} {...props}/>}
      {mode === 'Explore' && (
        <Explore
          format={format}
          key={'explore' + key}
          data={data}
          ratings={ratings}
          allRatings={allRatings}
          metadata={metadata}
          onRequestMetadata={onRequestMetadata}
        />
      )}
      {studioOpened && <Studio key={'studio' + studioKey} active={mode === 'Poster'} data={data} rows={rows}/>}
    </main>
  )
}

function Story({data, metadata, demo, format, original}: WrappedProps) {
  const [index, setIndex] = useState(0)
  const frame = useRef<HTMLDivElement>(null)
  const slides = chapters(data, metadata, format)
  const last = slides.length - 1
  const safeIndex = Math.min(index, last)
  const { name, view } = slides[safeIndex]

  useEffect(() => {
    function navigate(event: KeyboardEvent) {
      if (event.target instanceof HTMLSelectElement || event.altKey || event.ctrlKey || event.metaKey) return
      if (event.key === 'ArrowLeft') setIndex(i => Math.max(0, i - 1))
      if (event.key === 'ArrowRight') setIndex(i => Math.min(last, i + 1))
    }
    window.addEventListener('keydown', navigate)
    return () => window.removeEventListener('keydown', navigate)
  }, [last])

  return (
    <section className="story">
      <aside>
        <h1>{data.year === ALL_YEARS ? t.allYears : data.year} <span>{t.inReview}</span></h1>
        <p>{data.totalTitles} {t.checkinsWord(data.totalTitles)}{format && ' · ' + formatTitleType(format)}</p>
        <nav aria-label={t.chaptersAria}>
          {slides.map((slide, i) => (
            <button key={slide.name} aria-current={safeIndex === i ? 'step' : undefined} onClick={() => setIndex(i)}>
              <span>{String(i + 1).padStart(2, '0')}</span>{slide.name}
            </button>
          ))}
        </nav>
      </aside>
      <div className="viewer">
        <div className="story-progress">
          {slides.map((slide, i) => (
            <button key={slide.name} aria-current={safeIndex === i ? 'step' : undefined} aria-label={`${t.goTo} ${slide.name}`}
              className={i <= safeIndex ? 'seen' : ''} title={slide.name} onClick={() => setIndex(i)}/>
          ))}
        </div>
        <div className="stage">
          <div className="arrival" key={name}>
            <div className="frame" ref={frame}>
              <div className="frame-view">{view}</div>
              <div className="imprint">{demo && `${t.sample} · `}{data.yearLabel} · {siteHost}</div>
            </div>
          </div>
          <div className="tap-zones" aria-hidden="true">
            <div onClick={() => setIndex(Math.max(0, safeIndex - 1))}/>
            <div onClick={() => setIndex(Math.min(last, safeIndex + 1))}/>
          </div>
        </div>
        <nav className="story-nav" aria-label="Story controls">
          <button className="direction" aria-label={t.prevSlide} disabled={safeIndex === 0} onClick={() => setIndex(safeIndex - 1)}><ChevronLeft/></button>
          <div className="slide-info" aria-live="polite"><strong>{name}</strong><span>{safeIndex + 1} / {slides.length}</span></div>
          <button className="direction" aria-label={t.nextSlide} disabled={safeIndex === last} onClick={() => setIndex(safeIndex + 1)}><ChevronRight/></button>
        </nav>
        <ExportControls key={name + original} frame={frame} name={name} year={data.year} metadata={metadata}/>
        <button className="skip" onClick={() => setIndex(safeIndex === last ? 0 : last)}>{safeIndex === last ? t.replay : t.summaryBtn}</button>
      </div>
    </section>
  )
}

interface ExportProps {
  frame: React.RefObject<HTMLDivElement | null>
  name: string
  year: number
  metadata: WrappedProps['metadata']
}

function ExportControls({ frame, name, year, metadata }: ExportProps) {
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const canShare = typeof navigator.share === 'function'
  const cachedTheme = useRef<string | undefined>(undefined)
  const ready = useRef<Promise<Blob> | undefined>(undefined)

  // Prepare the image after the entrance animation so the native share sheet
  // can open within the user gesture. Desktop downloads are generated on demand.
  useEffect(() => {
    const node = frame.current
    const timer = setTimeout(() => {
      if (node && canShare) {
        cachedTheme.current = document.documentElement.dataset.theme
        ready.current = captureSlide(node)
        ready.current.catch(() => { ready.current = undefined })
      }
    }, 950)
    return () => {
      clearTimeout(timer)
      ready.current = undefined
    }
  }, [frame, canShare, metadata])

  async function save(share: boolean) {
    const node = frame.current
    if (busy || !node) return
    setMessage('')
    setBusy(true)
    try {
      const slug = name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, '-')
      const fileName = 'imdb-wrapped-' + (year > 0 ? year : 'all-years') + '-' + slug + '.png'
      const cached = cachedTheme.current === document.documentElement.dataset.theme ? ready.current : undefined
      const blob = await (cached ?? captureSlide(node))
      const result = share ? await shareSlide(blob, fileName, year) : downloadSlide(blob, fileName)
      if (result === 'downloaded') setMessage(t.shareFallback)
    } catch {
      setMessage(t.saveError)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="export-controls">
      <button className="action primary" onClick={() => save(false)} disabled={busy}>
        {busy ? <LoaderCircle size={18} className="animate-spin"/> : <Download size={18}/>}{t.savePng}
      </button>
      {canShare && <button className="action secondary" onClick={() => save(true)} disabled={busy}><Share2 size={17}/>{t.share}</button>}
      {message && <p role="status">{message}</p>}
    </div>
  )
}
