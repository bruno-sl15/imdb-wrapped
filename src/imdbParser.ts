import Papa from 'papaparse';
import type { IMDBRating, PersonaKey, SeriesStat, WrappedData } from './types';

const MONTHS = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
];

const WEEKDAYS = [
    'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday',
];

const normalizeHeader = (header: string): string =>
    header.replace(/\uFEFF/g, '').trim().toLowerCase().replace(/[\s_]+/g, '');

const normalizeType = (type: string): string =>
    type
        .trim()
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[\s_-]+/g, '');

export const ALL_YEARS = 0;

const CATEGORY_ALIASES: Record<string, string> = {
    // Movies: Filme + Filme para Televisão + Especial de TV
    movie: 'movie',
    feature: 'movie',
    featurefilm: 'movie',
    tvmovie: 'movie',
    tvspecial: 'movie',
    filme: 'movie',
    filmes: 'movie',
    filmeparatelevisao: 'movie',
    filmedetelevisao: 'movie',
    filmedetv: 'movie',
    filmetv: 'movie',
    telefilme: 'movie',
    especialdetv: 'movie',
    especialdetelevisao: 'movie',
    especialparatelevisao: 'movie',
    especialparaatelevisao: 'movie',
    especialtv: 'movie',

    // Series: Série de TV + Minissérie de televisão
    tvseries: 'tvseries',
    tvminiseries: 'tvseries',
    miniseries: 'tvseries',
    serie: 'tvseries',
    series: 'tvseries',
    seriedetv: 'tvseries',
    seriedetelevisao: 'tvseries',
    serietv: 'tvseries',
    minisserie: 'tvseries',
    minisseries: 'tvseries',
    minisseriedetv: 'tvseries',
    minisseriedetelevisao: 'tvseries',
    minisserieparatelevisao: 'tvseries',
    minisserietv: 'tvseries',

    // Shorts: Curta + Vídeo
    short: 'short',
    shortfilm: 'short',
    tvshort: 'short',
    video: 'short',
    musicvideo: 'short',
    curta: 'short',
    curtas: 'short',
    curtametragem: 'short',
    curtadetv: 'short',
    curtadetelevisao: 'short',
    curtaparatelevisao: 'short',
    videoclipe: 'short',

    // Episodes
    tvepisode: 'tvepisode',
    episodiodetv: 'tvepisode',
    episodiodetelevisao: 'tvepisode',
    episodiodeserie: 'tvepisode',
    episodio: 'tvepisode',
    episodios: 'tvepisode',
    episodiosdetv: 'tvepisode',

    // Other IMDb types
    videogame: 'videogame',
    jogodevideogame: 'videogame',
    podcastseries: 'podcastseries',
    podcast: 'podcastseries',
    seriedepodcast: 'podcastseries',
    podcastepisode: 'podcastepisode',
    episodiodepodcast: 'podcastepisode',
};

export const normalizeTitleCategory = (type: string): string => {
    const normalized = normalizeType(type);
    if (!normalized || normalized === 'unknown') return 'Unknown';
    if (CATEGORY_ALIASES[normalized]) return CATEGORY_ALIASES[normalized];
    if (normalized.includes('episodio') || normalized.includes('episode')) {
        return normalized.includes('podcast') ? 'podcastepisode' : 'tvepisode';
    }
    if (normalized.includes('minisserie') || normalized.includes('miniseries')) {
        return 'tvseries';
    }
    if ((normalized.startsWith('serie') || normalized.includes('tvseries')) && !normalized.includes('podcast')) {
        return 'tvseries';
    }
    if (normalized.includes('videogame') || normalized.includes('jogo')) {
        return 'videogame';
    }
    if (normalized.includes('podcast')) {
        return 'podcastseries';
    }
    if (normalized.includes('curta') || normalized.includes('short') || normalized.includes('video')) {
        return 'short';
    }
    if (
        normalized.includes('filme') ||
        normalized.includes('movie') ||
        normalized.includes('especial') ||
        normalized.includes('special')
    ) {
        return 'movie';
    }
    return type.trim();
};

export const isEpisodeType = (type: string): boolean =>
    normalizeTitleCategory(type) === 'tvepisode';

export const isMovieType = (type: string): boolean =>
    normalizeTitleCategory(type) === 'movie';

export const isSeriesType = (type: string): boolean =>
    normalizeTitleCategory(type) === 'tvseries';

export const splitEpisodeTitle = (
    rawTitle: string,
    knownSeries?: readonly string[],
): { seriesTitle: string; episodeTitle: string } => {
    const trimmed = rawTitle.trim();
    if (knownSeries && knownSeries.length > 0) {
        const lower = trimmed.toLowerCase();
        let bestMatch = '';
        for (const series of knownSeries) {
            const prefix = `${series.toLowerCase()}:`;
            if (lower.startsWith(prefix) && series.length > bestMatch.length) {
                bestMatch = series;
            }
        }
        if (bestMatch) {
            return {
                seriesTitle: trimmed.slice(0, bestMatch.length).trim(),
                episodeTitle: trimmed.slice(bestMatch.length + 1).trim(),
            };
        }
    }
    const lastColon = trimmed.lastIndexOf(':');
    if (lastColon <= 0) {
        return { seriesTitle: trimmed, episodeTitle: '' };
    }
    return {
        seriesTitle: trimmed.slice(0, lastColon).trim(),
        episodeTitle: trimmed.slice(lastColon + 1).trim(),
    };
};

export const applyTitleMode = (rows: IMDBRating[], useOriginal: boolean): IMDBRating[] => {
    if (!useOriginal) return rows;
    const knownSeries = Array.from(
        new Set(
            rows
                .filter((row) => isSeriesType(row.TitleType))
                .map((row) => (row.OriginalTitle || row.Title).trim())
                .filter(Boolean),
        ),
    );
    return rows.map((row) => {
        const title = row.OriginalTitle || row.Title;
        if (row.IsEpisode) {
            const { seriesTitle, episodeTitle } = splitEpisodeTitle(title, knownSeries);
            return { ...row, Title: title, SeriesTitle: seriesTitle, EpisodeTitle: episodeTitle };
        }
        return { ...row, Title: title };
    });
};

const formatLocalDate = (date: Date): string =>
    `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

// Parses the calendar date from an ISO-like string as local time,
// so "2024-01-02" never shifts across a time zone boundary.
const parseLocalDate = (value: unknown): Date | null => {
    if (typeof value !== 'string') return null;
    const match = /^(\d{4})-(\d{2})-(\d{2})(?:$|[T\s])/.exec(value.trim());
    if (!match) return null;
    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    if (month < 1 || month > 12 || day < 1 || day > 31) return null;
    const date = new Date(year, month - 1, day);
    if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) {
        return null;
    }
    return date;
};

const parseInteger = (value: string): number => {
    const parsed = Number(value.replace(/,/g, ''));
    return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : 0;
};

const parseDecimal = (value: string): number => {
    const parsed = Number(value.replace(/[\s,]/g, ''));
    return Number.isFinite(parsed) ? parsed : 0;
};

export const isValidUserRating = (value: unknown): value is number =>
    typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 10;

const hasImdbScore = (value: unknown): value is number =>
    typeof value === 'number' && Number.isFinite(value) && value >= 1 && value <= 10;

export const parseIMDBCSV = (text: string): IMDBRating[] => {
    const { data } = Papa.parse<Record<string, string>>(text.replace(/^\uFEFF/, ''), {
        header: true,
        skipEmptyLines: 'greedy',
        transformHeader: normalizeHeader,
    });

    const entries: IMDBRating[] = [];

    for (let i = 0; i < data.length; i++) {
        const row = data[i];
        if (!row || typeof row !== 'object') continue;

        const field = (...keys: string[]): string => {
            for (const key of keys) {
                const value = row[key];
                if (typeof value === 'string' && value.trim() !== '') return value.trim();
                if (typeof value === 'number' && Number.isFinite(value)) return String(value);
            }
            return '';
        };

        const id = field('const', 'titleid', 'imdbid');
        if (!/^tt\d+$/.test(id)) continue;

        const createdRaw = field('created', 'checkindate', 'checkin', 'dateadded');
        const dateRatedRaw = field('daterated', 'yourratingdate', 'rateddate');
        const hasCheckinDate = createdRaw !== '';
        const date = parseLocalDate(createdRaw) ?? parseLocalDate(dateRatedRaw);
        if (!date) continue;

        const rawRating = field('yourrating', 'yourratingvalue', 'rating');
        let yourRating: number | null = null;
        if (rawRating !== '') {
            const parsedRating = Number(rawRating);
            if (isValidUserRating(parsedRating)) {
                yourRating = parsedRating;
            } else if (!hasCheckinDate) {
                // Pure ratings export row with an invalid score.
                continue;
            }
        }

        const checkinDate = formatLocalDate(date);
        const imdbScore = parseDecimal(field('imdbrating', 'imdbaveragerating'));
        const titleType = field('titletype', 'type');
        const title = field('title', 'primarytitle', 'originaltitle') || id;
        const originalTitle = field('originaltitle');
        const isEpisode = isEpisodeType(titleType);
        const split = isEpisode ? splitEpisodeTitle(title) : null;
        const position = field('position');

        entries.push({
            entryId: position ? `${id}-${position}-${i}` : `${id}-${i}`,
            const: id,
            YourRating: yourRating,
            DateRated: checkinDate,
            CheckinDate: checkinDate,
            Title: title,
            OriginalTitle: originalTitle,
            SeriesTitle: split?.seriesTitle,
            EpisodeTitle: split?.episodeTitle,
            IsEpisode: isEpisode,
            URL: field('url'),
            TitleType: titleType,
            IMDbRating: hasImdbScore(imdbScore) ? imdbScore : 0,
            Runtime: parseInteger(field('runtime(mins)', 'runtime')),
            Year: parseInteger(field('year', 'releaseyear')),
            Genres: field('genres', 'genre'),
            NumVotes: parseInteger(field('numvotes', 'votes')),
            ReleaseDate: field('releasedate'),
            Directors: field('directors', 'director'),
            YourRatingDate: dateRatedRaw || checkinDate,
        });
    }

    const knownSeries = Array.from(
        new Set(
            entries
                .filter((entry) => isSeriesType(entry.TitleType))
                .map((entry) => entry.Title.trim())
                .filter(Boolean),
        ),
    );
    if (knownSeries.length > 0) {
        for (const entry of entries) {
            if (entry.IsEpisode) {
                const split = splitEpisodeTitle(entry.Title, knownSeries);
                entry.SeriesTitle = split.seriesTitle;
                entry.EpisodeTitle = split.episodeTitle;
            }
        }
    }

    return entries;
};

export const getRatingYears = (ratings: IMDBRating[]): number[] => {
    const years = new Set<number>();
    for (const rating of ratings) {
        const date = parseLocalDate(rating.DateRated);
        if (date) years.add(date.getFullYear());
    }
    return [...years].sort((a, b) => b - a);
};

const dedupeKey = (item: IMDBRating): string =>
    item.IsEpisode && item.SeriesTitle ? `series:${item.SeriesTitle.toLowerCase()}` : item.const;

export interface WrappedDataOptions {
    episodeRows?: IMDBRating[];
    includeEpisodeGenres?: boolean;
}

export const getWrappedData = (
    ratings: IMDBRating[],
    year: number,
    options?: WrappedDataOptions,
): WrappedData | null => {
    const isAllYears = year === ALL_YEARS;
    const filtered = ratings.filter((rating) => {
        const date = parseLocalDate(rating.DateRated);
        return date !== null && (isAllYears || date.getFullYear() === year);
    });

    if (filtered.length === 0) return null;

    let minCheckinYear = Infinity;
    let maxCheckinYear = -Infinity;
    for (const r of filtered) {
        const d = parseLocalDate(r.DateRated);
        if (!d) continue;
        const y = d.getFullYear();
        if (y < minCheckinYear) minCheckinYear = y;
        if (y > maxCheckinYear) maxCheckinYear = y;
    }
    const yearLabel = isAllYears
        ? (minCheckinYear === maxCheckinYear ? String(minCheckinYear) : `${minCheckinYear}–${maxCheckinYear}`)
        : String(year);

    const totalTitles = filtered.length;
    const ratedTitles = filtered.filter((r) => isValidUserRating(r.YourRating));
    const ratedCount = ratedTitles.length;
    const averageRating = ratedCount > 0
        ? ratedTitles.reduce((acc, curr) => acc + (curr.YourRating as number), 0) / ratedCount
        : 0;

    const imdbScored = filtered.filter((r) => hasImdbScore(r.IMDbRating));
    const averageImdbRating = imdbScored.length > 0
        ? imdbScored.reduce((acc, curr) => acc + curr.IMDbRating, 0) / imdbScored.length
        : 0;

    const monthlyStats: Record<string, number> = {};
    for (const month of MONTHS) monthlyStats[month] = 0;

    const weekdayStats: Record<string, number> = {};
    for (const day of WEEKDAYS) weekdayStats[day] = 0;

    const ratingsDistribution: Record<number, number> = {};
    const titleTypeDistribution: Record<string, number> = Object.create(null);
    const dateDistribution: Record<string, { count: number; runtime: number }> = Object.create(null);
    const decadeDistribution: Record<string, number> = {};
    const directorCount: Record<string, number> = Object.create(null);
    const genreCount: Record<string, number> = Object.create(null);
    const constCount: Record<string, number> = Object.create(null);
    const seriesMap = new Map<string, {
        series: string;
        episodes: number;
        runtime: number;
        imdbSum: number;
        imdbCount: number;
        bestRated: number | null;
    }>();
    const seriesByDay = new Map<string, { series: string; date: string; count: number }>();
    const uniqueSeries = new Set<string>();

    let totalRuntime = 0;
    let moviesCount = 0;
    let moviesRuntime = 0;
    let episodesCount = 0;
    let episodesRuntime = 0;
    let sameYearReleasesCount = 0;
    let pre2000Count = 0;
    let knownYearCount = 0;

    let oldestTitle = filtered[0];
    let newestTitle = filtered[0];

    filtered.forEach((rating) => {
        const date = parseLocalDate(rating.DateRated);
        if (!date) return;

        const month = MONTHS[date.getMonth()];
        monthlyStats[month] = (monthlyStats[month] || 0) + 1;

        const weekday = WEEKDAYS[date.getDay()];
        weekdayStats[weekday] = (weekdayStats[weekday] || 0) + 1;

        const dateStr = formatLocalDate(date);
        const runtime = typeof rating.Runtime === 'number' && rating.Runtime > 0 ? rating.Runtime : 0;
        const dayEntry = dateDistribution[dateStr] ?? { count: 0, runtime: 0 };
        dayEntry.count += 1;
        dayEntry.runtime += runtime;
        dateDistribution[dateStr] = dayEntry;

        constCount[rating.const] = (constCount[rating.const] || 0) + 1;

        if (isValidUserRating(rating.YourRating)) {
            ratingsDistribution[rating.YourRating] = (ratingsDistribution[rating.YourRating] || 0) + 1;
        }

        const type = normalizeTitleCategory(rating.TitleType);
        titleTypeDistribution[type] = (titleTypeDistribution[type] || 0) + 1;

        totalRuntime += runtime;

        if (isMovieType(rating.TitleType)) {
            moviesCount += 1;
            moviesRuntime += runtime;
        }

        if (rating.IsEpisode) {
            episodesCount += 1;
            episodesRuntime += runtime;
            const seriesName = (rating.SeriesTitle || rating.Title || rating.const).trim();
            if (seriesName) {
                const key = seriesName.toLowerCase();
                uniqueSeries.add(key);
                const existing = seriesMap.get(key) ?? {
                    series: seriesName,
                    episodes: 0,
                    runtime: 0,
                    imdbSum: 0,
                    imdbCount: 0,
                    bestRated: null,
                };
                existing.episodes += 1;
                existing.runtime += runtime;
                if (hasImdbScore(rating.IMDbRating)) {
                    existing.imdbSum += rating.IMDbRating;
                    existing.imdbCount += 1;
                }
                if (isValidUserRating(rating.YourRating)) {
                    existing.bestRated = existing.bestRated === null
                        ? rating.YourRating
                        : Math.max(existing.bestRated, rating.YourRating);
                }
                seriesMap.set(key, existing);

                const bingeKey = `${key}::${dateStr}`;
                const b = seriesByDay.get(bingeKey) ?? { series: existing.series, date: dateStr, count: 0 };
                b.count += 1;
                seriesByDay.set(bingeKey, b);
            }
        } else if (isSeriesType(rating.TitleType) && rating.Title) {
            uniqueSeries.add(rating.Title.trim().toLowerCase());
        }

        if ((!rating.IsEpisode || options?.includeEpisodeGenres) && typeof rating.Genres === 'string' && rating.Genres.trim() !== '') {
            rating.Genres.split(',').forEach((genre) => {
                const trimmed = genre.trim();
                if (trimmed !== '') genreCount[trimmed] = (genreCount[trimmed] || 0) + 1;
            });
        }

        if (isMovieType(rating.TitleType) && typeof rating.Directors === 'string' && rating.Directors.trim() !== '') {
            rating.Directors.split(',').forEach((director) => {
                const trimmed = director.trim();
                if (trimmed !== '') directorCount[trimmed] = (directorCount[trimmed] || 0) + 1;
            });
        }

        if (typeof rating.Year === 'number' && rating.Year > 0) {
            knownYearCount += 1;
            if (rating.Year === (isAllYears ? date.getFullYear() : year)) sameYearReleasesCount += 1;
            if (rating.Year < 2000) pre2000Count += 1;

            const decade = Math.floor(rating.Year / 10) * 10;
            const decadeStr = `${decade}s`;
            decadeDistribution[decadeStr] = (decadeDistribution[decadeStr] || 0) + 1;

            if (!(oldestTitle.Year > 0) || rating.Year < oldestTitle.Year) oldestTitle = rating;
            if (!(newestTitle.Year > 0) || rating.Year > newestTitle.Year) newestTitle = rating;
        }
    });

    if (episodesCount === 0 && options?.episodeRows?.length) {
        for (const ep of options.episodeRows) {
            if (!ep.IsEpisode) continue;
            const date = parseLocalDate(ep.DateRated);
            if (!date || (!isAllYears && date.getFullYear() !== year)) continue;
            const seriesName = (ep.SeriesTitle || ep.Title || ep.const).trim();
            if (!seriesName) continue;
            const key = seriesName.toLowerCase();
            const runtime = typeof ep.Runtime === 'number' && ep.Runtime > 0 ? ep.Runtime : 0;
            const existing = seriesMap.get(key) ?? {
                series: seriesName,
                episodes: 0,
                runtime: 0,
                imdbSum: 0,
                imdbCount: 0,
                bestRated: null,
            };
            existing.episodes += 1;
            existing.runtime += runtime;
            if (hasImdbScore(ep.IMDbRating)) {
                existing.imdbSum += ep.IMDbRating;
                existing.imdbCount += 1;
            }
            if (isValidUserRating(ep.YourRating)) {
                existing.bestRated = existing.bestRated === null
                    ? ep.YourRating
                    : Math.max(existing.bestRated, ep.YourRating);
            }
            seriesMap.set(key, existing);
        }
    }

    const rewatchCount = Object.values(constCount).reduce((sum, n) => sum + (n > 1 ? n - 1 : 0), 0);

    const topSeries: SeriesStat[] = [...seriesMap.values()]
        .map((s) => ({
            series: s.series,
            episodes: s.episodes,
            runtime: s.runtime,
            avgImdb: s.imdbCount > 0 ? s.imdbSum / s.imdbCount : 0,
            bestRated: s.bestRated,
        }))
        .sort((a, b) => b.episodes - a.episodes || b.runtime - a.runtime || a.series.localeCompare(b.series));

    const topSeriesBinge = [...seriesByDay.values()]
        .filter((entry) => entry.count >= 2)
        .sort((a, b) => b.count - a.count || b.date.localeCompare(a.date))[0] ?? null;

    const topGenres = Object.entries(genreCount)
        .map(([genre, count]) => ({ genre, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 5);

    const topDirectors = Object.entries(directorCount)
        .map(([name, count]) => ({ name, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 5);

    const topRatedMovies = [...ratedTitles]
        .sort((a, b) =>
            (b.YourRating as number) - (a.YourRating as number) ||
            (b.IMDbRating || 0) - (a.IMDbRating || 0) ||
            b.DateRated.localeCompare(a.DateRated),
        )
        .slice(0, 5);

    // Highest IMDb-rated works, deduplicated by series/title so one show doesn't occupy all 5 slots.
    const seenAcclaimed = new Set<string>();
    const acclaimedTitles: IMDBRating[] = [];
    for (const item of [...imdbScored].sort((a, b) => b.IMDbRating - a.IMDbRating || b.NumVotes - a.NumVotes)) {
        const key = dedupeKey(item);
        if (seenAcclaimed.has(key)) continue;
        seenAcclaimed.add(key);
        acclaimedTitles.push(item);
        if (acclaimedTitles.length >= 5) break;
    }

    // Featured titles: user's highest-rated picks first, padded with top acclaimed / checked-in works.
    const seenFeatured = new Set<string>();
    const featuredTitles: IMDBRating[] = [];
    for (const item of [...topRatedMovies, ...acclaimedTitles, ...filtered]) {
        const key = dedupeKey(item);
        if (seenFeatured.has(key)) continue;
        seenFeatured.add(key);
        featuredTitles.push(item);
        if (featuredTitles.length >= 5) break;
    }

    // Keep only positive contrarians (titles the user rated higher than IMDb).
    const contrarianMovies = ratedTitles
        .filter((rating) => hasImdbScore(rating.IMDbRating))
        .map((rating) => ({ movie: rating, diff: (rating.YourRating as number) - rating.IMDbRating }))
        .filter((entry) => entry.diff >= 0.5)
        .sort((a, b) => b.diff - a.diff)
        .slice(0, 5);

    const mediaDiet = Object.entries(titleTypeDistribution)
        .map(([type, count]) => ({ type, count }))
        .sort((a, b) => b.count - a.count);

    const activeDayEntry = Object.entries(weekdayStats).sort((a, b) => b[1] - a[1])[0];
    const activeDay = { day: activeDayEntry[0], count: activeDayEntry[1] };

    const weekendCount = (weekdayStats.Saturday || 0) + (weekdayStats.Sunday || 0);
    const weekendShare = Math.round((weekendCount / totalTitles) * 100);

    const bingeEntry = Object.entries(dateDistribution)
        .sort((a, b) => b[1].count - a[1].count || b[1].runtime - a[1].runtime)[0];
    const bingeStreak = { date: bingeEntry[0], count: bingeEntry[1].count, runtime: bingeEntry[1].runtime };

    let viewerPersona: PersonaKey = 'screen_explorer';
    if (episodesCount / totalTitles >= 0.55 || episodesCount >= 40) {
        viewerPersona = 'series_marathoner';
    } else if (moviesCount / totalTitles >= 0.8) {
        viewerPersona = 'cinema_purist';
    } else if (knownYearCount > 0 && sameYearReleasesCount / knownYearCount >= 0.45) {
        viewerPersona = 'premiere_hunter';
    } else if ((knownYearCount > 0 && pre2000Count / knownYearCount >= 0.35) || Object.keys(decadeDistribution).length >= 5) {
        viewerPersona = 'time_traveler';
    }

    return {
        year,
        yearLabel,
        totalTitles,
        ratedCount,
        averageRating,
        averageImdbRating,
        moviesCount,
        moviesRuntime,
        episodesCount,
        episodesRuntime,
        uniqueSeriesCount: uniqueSeries.size,
        topSeries,
        topSeriesBinge,
        rewatchCount,
        sameYearReleasesCount,
        monthlyStats,
        weekdayStats,
        weekendShare,
        topGenres,
        topDirectors,
        topRatedMovies,
        acclaimedTitles,
        featuredTitles,
        contrarianMovies,
        decadeDistribution,
        ratingsDistribution,
        totalRuntime,
        mediaDiet,
        activeDay,
        viewerPersona,
        oldestTitle,
        newestTitle,
        bingeStreak,
    };
};
