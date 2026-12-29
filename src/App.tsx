import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Landing } from './components/Landing'
import { Wrapped } from './components/Wrapped'
import { demoCSV } from './demo'
import { locale, t } from './i18n'
import {
  ALL_YEARS,
  applyTitleMode,
  getRatingYears,
  getWrappedData,
  normalizeTitleCategory,
  parseIMDBCSV,
} from './imdbParser'
import { inYear } from './insights'
import { fetchMovieMetadata, getTMDBApiKey, resolveTMDBApiKey } from './tmdb'
import type { IMDBRating, MovieMetadata, WrappedData } from './types'

const TMDB_CONCURRENCY = 4
const FORMAT_ORDER = ['movie', 'tvseries', 'tvepisode', 'short', 'videogame', 'podcastseries', 'podcastepisode']

// Content-level validation with actionable messages: supports IMDb check-ins /
// list exports (Const + Created) as well as ratings exports (Const + Date Rated).
const validateCSV = (text: string): string | null => {
  if (text.trim() === '') {
    return t.validation.empty
  }
  if (text.includes('\u0000') || /^\s*</.test(text)) {
    return t.validation.notCsv
  }
  const header = text.trimStart().slice(0, 1024).split(/\r?\n/, 1)[0].toLowerCase().replace(/[\s_]/g, '')
  if (!header.includes(',')) {
    return t.validation.notCsv
  }
  const hasId = header.includes('const') || header.includes('titleid') || header.includes('imdbid')
  const hasDate =
    header.includes('created') ||
    header.includes('checkindate') ||
    header.includes('dateadded') ||
    header.includes('daterated') ||
    header.includes('yourratingdate') ||
    header.includes('rateddate')
  if (!hasId || !hasDate) {
    return t.validation.missingCols
  }
  return null
}

// Titles the wrapped slides highlight for the chosen year.
const neededIds = (data: WrappedData): string[] => {
  const titles = [
    ...data.topRatedMovies,
    ...data.acclaimedTitles,
    ...data.contrarianMovies.map((entry) => entry.movie),
  ]
  return [...new Set(titles.map((title) => title?.const).filter((id): id is string => Boolean(id)))]
}

function App() {
  const [ratings, setRatings] = useState<IMDBRating[] | null>(null)
  const [format, setFormat] = useState('')
  const [original, setOriginal] = useState(false)
  const [year, setYear] = useState<number | null>(null)
  const [demo, setDemo] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [metadata, setMetadata] = useState<Record<string, MovieMetadata>>({})
  const [apiKey, setApiKey] = useState(() => getTMDBApiKey())

  useEffect(() => {
    document.documentElement.lang = locale === 'pt' ? 'pt-BR' : 'en'
    document.title = t.pageTitle
  }, [])

  useEffect(() => {
    if (apiKey) return
    let cancelled = false
    void resolveTMDBApiKey().then((key) => {
      if (!cancelled && key) setApiKey(key)
    })
    return () => {
      cancelled = true
    }
  }, [apiKey])

  const hasOriginals = useMemo(() => ratings?.some(r => r.OriginalTitle && r.OriginalTitle !== r.Title), [ratings])
  const allTitled = useMemo(() => applyTitleMode(ratings ?? [], original), [ratings, original])
  const years = useMemo(() => getRatingYears(allTitled), [allTitled])
  const selectedYear = year === ALL_YEARS
    ? ALL_YEARS
    : (year !== null && years.includes(year) ? year : years[0])

  const formats = useMemo(() => {
    if (selectedYear === undefined) return []
    const yearRows = inYear(allTitled, selectedYear)
    const unique = Array.from(
      new Set(
        yearRows
          .map(r => normalizeTitleCategory(r.TitleType))
          .filter(cat => Boolean(cat) && cat !== 'Unknown'),
      ),
    )
    return unique.sort((a, b) => {
      const ia = FORMAT_ORDER.indexOf(a)
      const ib = FORMAT_ORDER.indexOf(b)
      if (ia !== -1 && ib !== -1) return ia - ib
      if (ia !== -1) return -1
      if (ib !== -1) return 1
      return a.localeCompare(b)
    })
  }, [allTitled, selectedYear])

  const activeFormat = formats.includes(format) ? format : ''

  const selected = useMemo(
    () => allTitled.filter(r => !activeFormat || normalizeTitleCategory(r.TitleType) === activeFormat),
    [allTitled, activeFormat],
  )

  const data = useMemo(
    () =>
      selectedYear !== undefined
        ? getWrappedData(selected, selectedYear, {
            episodeRows: activeFormat === 'tvseries' ? allTitled : undefined,
            includeEpisodeGenres: activeFormat === 'tvepisode',
          })
        : null,
    [selected, selectedYear, activeFormat, allTitled],
  )

  // Artwork bookkeeping: one attempt per title per session; in-flight runs
  // are aborted on close so no stale state can land.
  const attemptedRef = useRef<Set<string>>(new Set())
  const inFlightRef = useRef<Set<string>>(new Set())
  const abortRef = useRef<AbortController | null>(null)

  const requestMetadata = useCallback((ids: string[]) => {
    if (!apiKey || ids.length === 0) return
    const queue = Array.from(new Set(ids)).filter(
      (id) => Boolean(id) && !attemptedRef.current.has(id) && !inFlightRef.current.has(id),
    )
    if (queue.length === 0) return

    if (!abortRef.current || abortRef.current.signal.aborted) {
      abortRef.current = new AbortController()
    }
    const { signal } = abortRef.current
    queue.forEach((id) => inFlightRef.current.add(id))

    const worker = async () => {
      while (queue.length > 0) {
        const id = queue.shift()
        if (!id) break
        const meta = await fetchMovieMetadata(id, apiKey, signal)
        inFlightRef.current.delete(id)
        if (signal.aborted) return
        attemptedRef.current.add(id)
        if (meta) {
          setMetadata((prev) => (prev[id] ? prev : { ...prev, [id]: meta }))
        }
      }
    }

    void Promise.all(Array.from({ length: Math.min(TMDB_CONCURRENCY, queue.length) }, worker))
  }, [apiKey])

  const loadRatings = (text: string, isDemo: boolean) => {
    setBusy(true)
    try {
      const validationError = validateCSV(text)
      if (validationError) {
        setError(validationError)
        return
      }
      const parsed = parseIMDBCSV(text.trimStart())
      const parsedYears = getRatingYears(parsed)
      if (parsedYears.length === 0) {
        setError(isDemo ? t.validation.demoFailed : t.validation.noValidRows)
        return
      }
      setRatings(parsed)
      setYear(parsedYears[0])
      setDemo(isDemo)
      setError('')
    } finally {
      setBusy(false)
    }
  }

  const handleFile = async (file: File) => {
    setError('')
    setBusy(true)
    try {
      loadRatings(await file.text(), false)
    } catch {
      setError(t.validation.readFailed)
    } finally {
      setBusy(false)
    }
  }

  const handleDemo = () => loadRatings(demoCSV, true)

  const handleClose = () => {
    abortRef.current?.abort()
    abortRef.current = null
    inFlightRef.current.clear()
    setRatings(null)
    setFormat('')
    setOriginal(false)
    setYear(null)
    setDemo(false)
    setMetadata({})
    attemptedRef.current.clear()
    setError('')
  }

  useEffect(() => () => { abortRef.current?.abort() }, [])

  // Fetch posters for featured titles in the active year.
  useEffect(() => {
    if (!data) return
    requestMetadata(neededIds(data))
  }, [data, requestMetadata])

  return (
    <div className="app">
      {data && ratings ? (
        <Wrapped
          ratings={selected}
          allRatings={allTitled}
          format={activeFormat}
          formats={formats}
          onFormat={setFormat}
          original={original}
          onOriginal={hasOriginals ? setOriginal : undefined}
          data={data}
          years={years}
          onYear={setYear}
          onClose={handleClose}
          demo={demo}
          metadata={metadata}
          onRequestMetadata={requestMetadata}
        />
      ) : (
        <Landing
          onFile={handleFile}
          onDemo={handleDemo}
          error={error}
          busy={busy}
          postersAvailable={Boolean(apiKey)}
        />
      )}
    </div>
  )
}

export default App
