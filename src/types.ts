export type PersonaKey =
    | 'series_marathoner'
    | 'cinema_purist'
    | 'time_traveler'
    | 'premiere_hunter'
    | 'screen_explorer';

export interface IMDBRating {
    entryId: string;
    const: string;
    YourRating: number | null;
    DateRated: string;
    CheckinDate: string;
    Title: string;
    OriginalTitle?: string;
    SeriesTitle?: string;
    EpisodeTitle?: string;
    IsEpisode: boolean;
    URL: string;
    TitleType: string;
    IMDbRating: number;
    Runtime: number;
    Year: number;
    Genres: string;
    NumVotes: number;
    ReleaseDate: string;
    Directors: string;
    YourRatingDate: string;
}

export type IMDBCheckin = IMDBRating;

export interface MovieMetadata {
    id: string;
    title: string;
    posterPath: string | null;
    backdropPath: string | null;
    overview: string;
    voteAverage: number;
    releaseYear: number;
}

export interface SeriesStat {
    series: string;
    episodes: number;
    runtime: number;
    avgImdb: number;
    bestRated: number | null;
}

export interface WrappedData {
    year: number;
    yearLabel: string;
    totalTitles: number;
    ratedCount: number;
    averageRating: number;
    averageImdbRating: number;
    moviesCount: number;
    moviesRuntime: number;
    episodesCount: number;
    episodesRuntime: number;
    uniqueSeriesCount: number;
    topSeries: SeriesStat[];
    topSeriesBinge: { series: string; date: string; count: number } | null;
    rewatchCount: number;
    sameYearReleasesCount: number;
    monthlyStats: Record<string, number>;
    weekdayStats: Record<string, number>;
    weekendShare: number;
    topGenres: { genre: string; count: number }[];
    topDirectors: { name: string; count: number }[];
    topRatedMovies: IMDBRating[];
    acclaimedTitles: IMDBRating[];
    featuredTitles: IMDBRating[];
    contrarianMovies: { movie: IMDBRating; diff: number }[];
    decadeDistribution: Record<string, number>;
    ratingsDistribution: Record<number, number>;
    totalRuntime: number;
    mediaDiet: { type: string; count: number }[];
    activeDay: { day: string; count: number };
    viewerPersona: PersonaKey;
    oldestTitle: IMDBRating;
    newestTitle: IMDBRating;
    bingeStreak: { date: string; count: number; runtime: number };
}
