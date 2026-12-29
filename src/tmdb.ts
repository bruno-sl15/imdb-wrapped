import type { MovieMetadata } from './types';

const TMDB_BASE_URL = 'https://api.themoviedb.org/3';
const TMDB_POSTER_BASE_URL = 'https://image.tmdb.org/t/p/w500';
const TMDB_BACKDROP_BASE_URL = 'https://image.tmdb.org/t/p/original';

// The client-side key is configured in index.html (injected at build time)
// or via TMDB_API_KEY in .env during local development.
export const getTMDBApiKey = (): string => {
    if (typeof document !== 'undefined') {
        const content = document
            .querySelector<HTMLMetaElement>('meta[name="tmdb-api-key"]')
            ?.content?.trim();
        if (content) return content;
    }
    const devKey = typeof process !== 'undefined' ? process.env.BUN_PUBLIC_TMDB_API_KEY : undefined;
    return typeof devKey === 'string' ? devKey.trim() : '';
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
        if (!movie) return null;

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
    } catch {
        return null;
    }
};
