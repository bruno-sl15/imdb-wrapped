import type { MovieMetadata } from './types';

const TMDB_BASE_URL = 'https://api.themoviedb.org/3';
const TMDB_POSTER_BASE_URL = 'https://image.tmdb.org/t/p/w500';
const TMDB_BACKDROP_BASE_URL = 'https://image.tmdb.org/t/p/original';

// The client-side key is configured in index.html (injected at build time
// for production) or served via /__tmdb_dev_key from .env during local dev.
export const getTMDBApiKey = (): string => {
    if (typeof document === 'undefined') return '';
    const content = document
        .querySelector<HTMLMetaElement>('meta[name="tmdb-api-key"]')
        ?.content?.trim();
    return content || '';
};

export const resolveTMDBApiKey = async (): Promise<string> => {
    const metaKey = getTMDBApiKey();
    if (metaKey) return metaKey;
    if (typeof window === 'undefined') return '';
    const host = window.location.hostname;
    if (host !== 'localhost' && host !== '127.0.0.1') return '';
    try {
        const response = await fetch('/__tmdb_dev_key');
        if (!response.ok) return '';
        const data = await response.json();
        return typeof data?.apiKey === 'string' ? data.apiKey.trim() : '';
    } catch {
        return '';
    }
};

const showPosterCache = new Map<number, Promise<string | null>>();

const fetchShowPoster = (
    showId: number,
    apiKey: string,
    signal?: AbortSignal,
): Promise<string | null> => {
    const cached = showPosterCache.get(showId);
    if (cached) return cached;

    const promise = (async () => {
        try {
            const response = await fetch(
                `${TMDB_BASE_URL}/tv/${showId}?api_key=${encodeURIComponent(apiKey)}`,
                { signal },
            );
            if (!response.ok) return null;
            const show = await response.json();
            return show?.poster_path ? `${TMDB_POSTER_BASE_URL}${show.poster_path}` : null;
        } catch {
            showPosterCache.delete(showId);
            return null;
        }
    })();

    showPosterCache.set(showId, promise);
    return promise;
};

// Returns null on any failure (including aborts): the UI falls back to the
// IMDb-derived data and never logs the key or the request URL.
export const fetchMovieMetadata = async (
    imdbId: string,
    apiKey: string,
    signal?: AbortSignal,
): Promise<MovieMetadata | null> => {
    if (!apiKey || !imdbId) return null;
    try {
        const response = await fetch(
            `${TMDB_BASE_URL}/find/${encodeURIComponent(imdbId)}?api_key=${encodeURIComponent(apiKey)}&external_source=imdb_id`,
            { signal },
        );
        if (!response.ok) return null;
        const data = await response.json();
        const movie = data?.movie_results?.[0] ?? data?.tv_results?.[0];
        if (movie) {
            const releaseYear = Number.parseInt(
                String(movie.release_date || movie.first_air_date || '').slice(0, 4),
                10,
            );

            return {
                id: imdbId,
                title: movie.title || movie.name || '',
                posterPath: movie.poster_path
                    ? `${TMDB_POSTER_BASE_URL}${movie.poster_path}`
                    : null,
                backdropPath: movie.backdrop_path
                    ? `${TMDB_BACKDROP_BASE_URL}${movie.backdrop_path}`
                    : null,
                overview: typeof movie.overview === 'string' ? movie.overview : '',
                voteAverage: typeof movie.vote_average === 'number' ? movie.vote_average : 0,
                releaseYear: Number.isInteger(releaseYear) ? releaseYear : 0,
            };
        }

        const episode = data?.tv_episode_results?.[0];
        if (!episode) return null;

        const showPoster = typeof episode.show_id === 'number'
            ? await fetchShowPoster(episode.show_id, apiKey, signal)
            : null;
        const fallbackStill = episode.still_path
            ? `${TMDB_POSTER_BASE_URL}${episode.still_path}`
            : null;
        const releaseYear = Number.parseInt(String(episode.air_date || '').slice(0, 4), 10);

        return {
            id: imdbId,
            title: episode.name || '',
            posterPath: showPoster ?? fallbackStill,
            backdropPath: fallbackStill,
            overview: typeof episode.overview === 'string' ? episode.overview : '',
            voteAverage: typeof episode.vote_average === 'number' ? episode.vote_average : 0,
            releaseYear: Number.isInteger(releaseYear) ? releaseYear : 0,
        };
    } catch {
        return null;
    }
};
