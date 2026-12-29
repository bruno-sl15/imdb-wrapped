import { useRef, useState } from 'react'
import { ArrowDown, ArrowUpRight, Clapperboard, Github, Heart, LockKeyhole, Play, Upload } from 'lucide-react'
import { Appearance } from './Appearance'
import { Poster } from './Poster'
import { demoCSV } from '../demo'
import { t } from '../i18n'
import { getWrappedData, parseIMDBCSV } from '../imdbParser'

interface LandingProps {
  onFile: (file: File) => void
  onDemo: () => void
  busy: boolean
  error: string
  postersAvailable?: boolean
}

const sample = getWrappedData(parseIMDBCSV(demoCSV), new Date().getFullYear())

export function Landing({ onFile, onDemo, busy, error, postersAvailable }: LandingProps) {
  const input = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)
  return (
    <div className="landing"
      onDragOver={event => {
        event.preventDefault()
        if (event.dataTransfer.types.includes('Files')) setDragging(true)
      }}
      onDragLeave={event => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragging(false)
      }}
      onDrop={event => {
        event.preventDefault()
        setDragging(false)
        const file = event.dataTransfer.files[0]
        if (file && !busy) onFile(file)
      }}
    >
      {dragging && <div className="drop-hint"><Upload size={42}/>{t.dropHint}</div>}
      <header className="masthead page-width">
        <div className="wordmark"><Clapperboard aria-hidden size={28} strokeWidth={2.4}/>IMDb Wrapped</div>
        <nav aria-label="Main">
          <a href="#guide">{t.howItWorks} <ArrowDown size={15}/></a>
          <Appearance/>
          <a href="https://github.com/bruno-sl15/imdb-wrapped" aria-label={t.sourceOnGithub} title={t.sourceOnGithub}><Github size={21}/></a>
        </nav>
      </header>
      <main className="page-width">
        <section className="hero">
          <div className="pitch">
            <h1>{t.heroLine1}<br/><span>{t.heroLine2}</span></h1>
            <p className="dek">{t.heroDek}</p>
            <div className="actions">
              <input hidden ref={input} type="file" accept=".csv,text/csv" aria-label={t.chooseCsv}
                onChange={event => {
                  const file = event.target.files?.[0]
                  event.target.value = ''
                  if (file) onFile(file)
                }}
              />
              <button disabled={busy} className="action primary" onClick={() => input.current?.click()}>
                <Upload size={19} strokeWidth={2.4}/>{busy ? t.readingFile : t.chooseCsv}
              </button>
              <button disabled={busy} className="action secondary" onClick={onDemo}>
                <Play size={16} fill="currentColor"/>{t.tryDemo}
              </button>
            </div>
            {error && <p role="alert" className="notice">{error}</p>}
            <p className="privacy"><LockKeyhole size={15}/>{t.privacy}</p>
            {postersAvailable && <p className="poster-privacy">{t.posterPrivacy}</p>}
          </div>
          {sample && <button className="poster-stack" aria-label={t.playSample} onClick={onDemo} disabled={busy}>
            <span className="back-print" aria-hidden="true"/>
            <span className="film-strip" aria-hidden="true"/>
            <Poster data={sample}/>
          </button>}
        </section>
        <section id="guide" aria-labelledby="guide-heading">
          <h2 id="guide-heading">{t.howItWorks}</h2>
          <ol className="steps">
            <li>
              <h3>{t.step1Title}</h3>
              <p>{t.step1Before}<a href="https://www.imdb.com/" target="_blank" rel="noreferrer">IMDb <ArrowUpRight/></a>{t.step1Mid}<b>{t.step1Bold1}</b>{t.step1Mid2}<b>{t.step1Bold2}</b>{t.step1After}</p>
            </li>
            <li>
              <h3>{t.step2Title}</h3>
              <p>{t.step2Before}<a href="https://www.imdb.com/exports/" target="_blank" rel="noreferrer">{t.step2Link} <ArrowUpRight/></a>{t.step2After}</p>
            </li>
            <li>
              <h3>{t.step3Title}</h3>
              <p>{t.step3Text}</p>
            </li>
          </ol>
        </section>
      </main>
      <footer className="page-width credits">
        <p>{t.madeBy} <a href="https://eamag.me/">eamag</a>. {t.fanProject}</p>
        <a href="https://eamag.me/2025/recaps-list">{t.moreRecaps} <ArrowUpRight size={15}/></a>
        <a className="sponsor" href="https://github.com/sponsors/eamag" target="_blank" rel="noopener noreferrer">
          <Heart size={15} fill="currentColor" aria-hidden="true"/>{t.sponsor}
        </a>
        {postersAvailable && <div className="tmdb-credit">
          <a href="https://www.themoviedb.org/" target="_blank" rel="noopener noreferrer">
            <img src="./tmdb.svg" width="45" height="33" alt="TMDB"/>
          </a>
          <p>{t.tmdbCredit}</p>
        </div>}
      </footer>
    </div>
  )
}
