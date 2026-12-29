import { describe, expect, test } from "bun:test";
import {
  applyTitleMode,
  getRatingYears,
  getWrappedData,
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
    // Directors are counted across all works in the active set.
    expect(data.topDirectors.slice(0, 2)).toEqual([
      { name: "Dir One", count: 2 },
      { name: "Dir Two", count: 2 },
    ]);
  });

  test("returns null for a year with no check-ins", () => {
    expect(getWrappedData([entry({ DateRated: "2024-01-15" })], 1999)).toBeNull();
    expect(getWrappedData([], 2024)).toBeNull();
  });
});
