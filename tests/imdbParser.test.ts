import { describe, expect, test } from "bun:test";
import {
  ALL_YEARS,
  applyTitleMode,
  getRatingYears,
  getWrappedData,
  isEpisodeType,
  isMovieType,
  isSeriesType,
  normalizeTitleCategory,
  parseIMDBCSV,
  splitEpisodeTitle,
} from "../src/imdbParser";

const CHECKINS_HEADER =
  "Position,Const,Created,Modified,Description,Title,Original Title,URL,Title Type,IMDb Rating,Runtime (mins),Year,Genres,Num Votes,Release Date,Directors,Your Rating,Date Rated";

const RATINGS_HEADER =
  "Const,Your Rating,Date Rated,Title,URL,Title Type,IMDb Rating,Runtime (mins),Year,Genres,Num Votes,Release Date,Directors";

const checkinsCsv = (...rows: string[]) => [CHECKINS_HEADER, ...rows].join("\n");
const ratingsCsv = (...rows: string[]) => [RATINGS_HEADER, ...rows].join("\n");

type Entry = ReturnType<typeof parseIMDBCSV>[number];

function entry(overrides: Partial<Entry> = {}): Entry {
  const id = overrides.const ?? "tt0000001";
  const date = overrides.DateRated ?? overrides.CheckinDate ?? "2024-01-15";
  return {
    entryId: `${id}-0`,
    const: id,
    YourRating: null,
    DateRated: date,
    CheckinDate: date,
    Title: "Alpha",
    OriginalTitle: "",
    SeriesTitle: undefined,
    EpisodeTitle: undefined,
    IsEpisode: false,
    URL: `https://www.imdb.com/title/${id}/`,
    TitleType: "Movie",
    IMDbRating: 7.5,
    Runtime: 100,
    Year: 2001,
    Genres: "Drama",
    NumVotes: 1000,
    ReleaseDate: "2001-01-01",
    Directors: "Dir One",
    YourRatingDate: date,
    ...overrides,
  };
}

describe("splitEpisodeTitle", () => {
  test("extracts series name up to the last colon and episode name after it", () => {
    expect(splitEpisodeTitle("The Americans: Rede de Espionagem: Echo")).toEqual({
      seriesTitle: "The Americans: Rede de Espionagem",
      episodeTitle: "Echo",
    });

    expect(splitEpisodeTitle("Breaking Bad: Ozymandias")).toEqual({
      seriesTitle: "Breaking Bad",
      episodeTitle: "Ozymandias",
    });

    expect(splitEpisodeTitle("Standalone Title")).toEqual({
      seriesTitle: "Standalone Title",
      episodeTitle: "",
    });
  });
});

describe("parseIMDBCSV", () => {
  test("parses an IMDb check-ins export with unrated rows, rated rows, and TV episodes", () => {
    const rows = parseIMDBCSV(
      checkinsCsv(
        '1,tt0000001,2025-01-15,2025-01-15,,Alpha,Alpha Original,https://www.imdb.com/title/tt0000001/,Movie,7.5,100,2001,"Drama,Comedy",12345,2001-05-01,"Dir One,Dir Two",,',
        '2,tt0000002,2025-02-10,2025-02-10,,"The Americans: Rede de Espionagem: Echo","The Americans: Echo",https://www.imdb.com/title/tt0000002/,TV Episode,9.1,47,2014,"Crime,Drama",4600,2014-05-21,Daniel Sackheim,10,2025-02-10',
      ),
    );

    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({
      const: "tt0000001",
      YourRating: null,
      DateRated: "2025-01-15",
      Title: "Alpha",
      IsEpisode: false,
      Runtime: 100,
    });
    expect(rows[1]).toMatchObject({
      const: "tt0000002",
      YourRating: 10,
      DateRated: "2025-02-10",
      IsEpisode: true,
      SeriesTitle: "The Americans: Rede de Espionagem",
      EpisodeTitle: "Echo",
    });

    const withOriginal = applyTitleMode(rows, true);
    expect(withOriginal[1]).toMatchObject({
      Title: "The Americans: Echo",
      SeriesTitle: "The Americans",
      EpisodeTitle: "Echo",
    });
  });

  test("remains compatible with standard IMDb ratings exports, BOM, and quoted commas", () => {
    const rows = parseIMDBCSV(
      "\uFEFF" +
        ratingsCsv(
          'tt0000001,8,2024-01-15,Alpha,https://www.imdb.com/title/tt0000001/,movie,7.5,100,2001,"Drama,Comedy",12345,2001-05-01,"Dir One,Dir Two"',
          'tt0000002,9,2024-01-16,"Bravo, Part Two",https://www.imdb.com/title/tt0000002/,movie,8,120,2020,Comedy,23456,2020-06-01,Dir Three',
        ),
    );

    expect(rows).toHaveLength(2);
    expect(rows[0].YourRating).toBe(8);
    expect(rows[1].Title).toBe("Bravo, Part Two");
  });

  test("accepts rows with missing optional metadata without crashing Wrapped", () => {
    const minimalRow = [
      "1",
      "tt0000004",
      "2024-03-10",
      "2024-03-10",
      "",
      "Minimal",
      "",
      "https://www.imdb.com/title/tt0000004/",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
    ].join(",");

    const rows = parseIMDBCSV(checkinsCsv(minimalRow));
    expect(rows).toHaveLength(1);
    expect(rows[0].YourRating).toBeNull();

    const wrapped = getWrappedData(rows, 2024);
    expect(wrapped?.totalTitles).toBe(1);
    expect(wrapped?.ratedCount).toBe(0);
    expect(wrapped?.topRatedMovies).toEqual([]);
    expect(wrapped?.featuredTitles).toHaveLength(1);
    expect(wrapped?.mediaDiet).toEqual([{ type: "Unknown", count: 1 }]);
  });

  test("skips rows with invalid dates and skips malformed ratings-only scores", () => {
    const row = (id: string, score: string, date: string, title: string) =>
      [
        id,
        score,
        date,
        title,
        `https://www.imdb.com/title/${id}/`,
        "movie",
        "7",
        "100",
        "2000",
        "Drama",
        "1000",
        "2000-01-01",
        "Dir One",
      ].join(",");

    const rows = parseIMDBCSV(
      ratingsCsv(
        row("tt0000010", "8", "2024-01-15", "Alpha"),
        row("tt0000011", "9", "2024-02-30", "Bravo"),
        row("tt0000012", "9", "not-a-date", "Charlie"),
        row("tt0000013", "", "2024-01-15", "Unrated"),
        row("tt0000014", "0", "2024-01-15", "Zero"),
        row("tt0000015", "11", "2024-01-15", "Eleven"),
      ),
    );

    expect(rows.map((r) => r.const)).toEqual(["tt0000010", "tt0000013"]);
    expect(getWrappedData(rows, 2024)?.totalTitles).toBe(2);
    expect(getWrappedData(rows, 2024)?.ratedCount).toBe(1);
    expect(getWrappedData(rows, 2024)?.averageRating).toBe(8);
  });
});

describe("getRatingYears", () => {
  test("returns unique years in descending order, ignoring invalid dates", () => {
    const rows = [
      entry({ const: "tt1000001", DateRated: "2023-05-01" }),
      entry({ const: "tt1000002", DateRated: "2025-01-01" }),
      entry({ const: "tt1000003", DateRated: "2024-12-31" }),
      entry({ const: "tt1000004", DateRated: "2025-06-01" }),
      entry({ const: "tt1000005", DateRated: "2024-02-30" }),
      entry({ const: "tt1000006", DateRated: "" }),
    ];

    expect(getRatingYears(rows)).toEqual([2025, 2024, 2023]);
  });
});

describe("getWrappedData", () => {
  test("computes check-ins, episodes per series, binge streaks, rewatches, and omits lowest ratings", () => {
    const rows = [
      entry({
        entryId: "1",
        const: "tt2000001",
        Title: "Alpha Movie",
        YourRating: 10,
        IMDbRating: 8.0,
        DateRated: "2025-01-01",
        Runtime: 120,
        Year: 2025,
        Genres: "Drama,Comedy",
        Directors: "Dir One",
        TitleType: "Movie",
      }),
      entry({
        entryId: "2",
        const: "tt2000001",
        Title: "Alpha Movie",
        YourRating: null,
        IMDbRating: 8.0,
        DateRated: "2025-06-01",
        Runtime: 120,
        Year: 2025,
        Genres: "Drama,Comedy",
        Directors: "Dir One",
        TitleType: "Movie",
      }),
      entry({
        entryId: "3",
        const: "tt3000001",
        Title: "The Americans: Rede de Espionagem: Pilot",
        SeriesTitle: "The Americans: Rede de Espionagem",
        EpisodeTitle: "Pilot",
        IsEpisode: true,
        YourRating: null,
        IMDbRating: 8.4,
        DateRated: "2025-02-14",
        Runtime: 60,
        Year: 2013,
        Genres: "Crime,Drama",
        Directors: "Dir Two",
        TitleType: "TV Episode",
      }),
      entry({
        entryId: "4",
        const: "tt3000002",
        Title: "The Americans: Rede de Espionagem: Echo",
        SeriesTitle: "The Americans: Rede de Espionagem",
        EpisodeTitle: "Echo",
        IsEpisode: true,
        YourRating: 9,
        IMDbRating: 9.1,
        DateRated: "2025-02-14",
        Runtime: 50,
        Year: 2014,
        Genres: "Crime,Drama",
        Directors: "Dir Two",
        TitleType: "TV Episode",
      }),
      entry({
        entryId: "5",
        const: "tt3000003",
        Title: "Severance: Pilot",
        SeriesTitle: "Severance",
        EpisodeTitle: "Pilot",
        IsEpisode: true,
        YourRating: null,
        IMDbRating: 8.1,
        DateRated: "2025-03-01",
        Runtime: 55,
        Year: 2022,
        Genres: "Sci-Fi",
        Directors: "Dir Three",
        TitleType: "TV Episode",
      }),
    ];

    const data = getWrappedData(rows, 2025)!;

    expect(data.year).toBe(2025);
    expect(data.totalTitles).toBe(5);
    expect(data.moviesCount).toBe(2);
    expect(data.episodesCount).toBe(3);
    expect(data.uniqueSeriesCount).toBe(2);
    expect(data.rewatchCount).toBe(1);
    expect(data.sameYearReleasesCount).toBe(2);
    expect(data.ratedCount).toBe(2);
    expect(data.averageRating).toBe(9.5);
    expect(data.topSeries).toEqual([
      {
        series: "The Americans: Rede de Espionagem",
        episodes: 2,
        runtime: 110,
        avgImdb: 8.75,
        bestRated: 9,
      },
      {
        series: "Severance",
        episodes: 1,
        runtime: 55,
        avgImdb: 8.1,
        bestRated: null,
      },
    ]);
    expect(data.topSeriesBinge).toEqual({
      series: "The Americans: Rede de Espionagem",
      date: "2025-02-14",
      count: 2,
    });
    expect(data.bingeStreak).toEqual({
      date: "2025-02-14",
      count: 2,
      runtime: 110,
    });
    // Only positive contrarians (>= 0.5) are kept; negative diffs are excluded.
    expect(data.contrarianMovies.map((c) => c.movie.const)).toEqual(["tt2000001"]);
    expect("lowestRatedMovies" in data).toBe(false);
    // Directors are counted only for movie-category titles, not TV episodes.
    expect(data.topDirectors).toEqual([{ name: "Dir One", count: 2 }]);
    // Genres exclude TV episodes (only the 2 Alpha Movie entries count).
    expect(data.topGenres).toEqual([
      { genre: "Drama", count: 2 },
      { genre: "Comedy", count: 2 },
    ]);
  });

  test("unifies categories across English and Portuguese exports and populates topSeries for tvseries filter", () => {
    expect(normalizeTitleCategory("Especial de TV")).toBe("movie");
    expect(normalizeTitleCategory("Filme para Televisão")).toBe("movie");
    expect(normalizeTitleCategory("Filme")).toBe("movie");
    expect(normalizeTitleCategory("TV Movie")).toBe("movie");
    expect(normalizeTitleCategory("TV Special")).toBe("movie");
    expect(isMovieType("Especial de TV")).toBe(true);

    expect(normalizeTitleCategory("Série de TV")).toBe("tvseries");
    expect(normalizeTitleCategory("Minissérie")).toBe("tvseries");
    expect(normalizeTitleCategory("Minissérie de televisão")).toBe("tvseries");
    expect(normalizeTitleCategory("Série de televisão")).toBe("tvseries");
    expect(normalizeTitleCategory("TV Mini Series")).toBe("tvseries");
    expect(isSeriesType("Minissérie de TV")).toBe(true);
    expect(isSeriesType("Minissérie de televisão")).toBe(true);

    expect(normalizeTitleCategory("Vídeo")).toBe("short");
    expect(normalizeTitleCategory("Curta")).toBe("short");
    expect(normalizeTitleCategory("TV Short")).toBe("short");

    expect(normalizeTitleCategory("Episódio de TV")).toBe("tvepisode");
    expect(isEpisodeType("Episódio de TV")).toBe(true);

    const rows = parseIMDBCSV(
      checkinsCsv(
        '1,tt1000001,2025-01-10,2025-01-10,,Especial Ano Novo,New Year Special,,Especial de TV,7.8,60,2025,Comedy,500,2025-01-01,Dir Special,,',
        '2,tt1000002,2025-01-11,2025-01-11,,Telefilme Exemplo,TV Movie Example,,Filme para Televisão,7.2,90,2024,Drama,400,2024-05-01,Dir TVMovie,,',
        '3,tt1000003,2025-01-12,2025-01-12,,Clipe Exemplo,Video Example,,Vídeo,7.0,5,2023,Music,100,2023-02-01,Dir Video,,',
        '4,tt1000004,2025-01-13,2025-01-13,,Curta Exemplo,Short Example,,Curta,7.5,12,2022,Animation,200,2022-03-01,Dir Short,,',
        '5,tt1000005,2025-02-01,2025-02-01,,Black Mirror,Black Mirror,,Série de TV,8.7,60,2011,"Drama,Sci-Fi",500000,2011-12-04,Dir Series,,',
        '6,tt1000006,2025-02-02,2025-02-02,,"Black Mirror: USS Callister: Into Infinity","Black Mirror: USS Callister: Into Infinity",,Episódio de TV,8.5,70,2025,"Sci-Fi,Thriller",12000,2025-04-10,Dir Ep,,',
        '7,tt1000007,2025-02-03,2025-02-03,,"Black Mirror: Common People","Black Mirror: Common People",,Episódio de TV,8.2,56,2025,"Drama,Sci-Fi",10000,2025-04-10,Dir Ep,,',
      ),
    );

    const allWrapped = getWrappedData(rows, 2025)!;
    expect(allWrapped.mediaDiet).toEqual([
      { type: "movie", count: 2 },
      { type: "short", count: 2 },
      { type: "tvepisode", count: 2 },
      { type: "tvseries", count: 1 },
    ]);
    // Only movie-category directors are counted (Especial de TV + Filme para Televisão).
    expect(allWrapped.topDirectors.map((d) => d.name).sort()).toEqual(["Dir Special", "Dir TVMovie"]);
    // Multi-colon episode title is grouped under known series "Black Mirror".
    expect(allWrapped.topSeries).toEqual([
      { series: "Black Mirror", episodes: 2, runtime: 126, avgImdb: 8.35, bestRated: null },
    ]);

    // When filtering by tvseries, passing episodeRows still populates topSeries for the year.
    const seriesOnly = rows.filter((r) => normalizeTitleCategory(r.TitleType) === "tvseries");
    const seriesWrapped = getWrappedData(seriesOnly, 2025, { episodeRows: rows })!;
    expect(seriesWrapped.totalTitles).toBe(1);
    expect(seriesWrapped.episodesCount).toBe(0);
    expect(seriesWrapped.topSeries).toEqual([
      { series: "Black Mirror", episodes: 2, runtime: 126, avgImdb: 8.35, bestRated: null },
    ]);

    // When filtering by tvepisode with includeEpisodeGenres: true, episode genres are counted.
    const episodesOnly = rows.filter((r) => normalizeTitleCategory(r.TitleType) === "tvepisode");
    const epWrapped = getWrappedData(episodesOnly, 2025, { includeEpisodeGenres: true })!;
    expect(epWrapped.topGenres[0]).toEqual({ genre: "Sci-Fi", count: 2 });
  });

  test("aggregates all years when year is ALL_YEARS and computes yearLabel range", () => {
    const multiYear = [
      entry({ entryId: "1", const: "tt1", DateRated: "2023-04-10", TitleType: "Movie", Year: 2023 }),
      entry({ entryId: "2", const: "tt2", DateRated: "2025-08-20", TitleType: "Minissérie de televisão", Year: 2022 }),
    ];
    const all = getWrappedData(multiYear, ALL_YEARS)!;
    expect(all.year).toBe(ALL_YEARS);
    expect(all.yearLabel).toBe("2023–2025");
    expect(all.totalTitles).toBe(2);
    expect(all.sameYearReleasesCount).toBe(1);
  });

  test("returns null for a year with no check-ins", () => {
    expect(getWrappedData([entry({ DateRated: "2024-01-15" })], 1999)).toBeNull();
    expect(getWrappedData([], 2024)).toBeNull();
  });
});
