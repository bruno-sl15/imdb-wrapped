// Synthetic IMDb check-ins export used by the landing page demo.
// Mix of unrated check-ins (movies + TV episodes across multiple series),
// a handful of highly rated favorites, and binge days across two years.

const CURRENT_YEAR = new Date().getFullYear();
const PREVIOUS_YEAR = CURRENT_YEAR - 1;

// [tt, createdMonthDay, title, originalTitle, type, imdb, mins, year, genres, votes, releaseDate, directors, yourRating?]
type Entry = [
    string, string, string, string, string, number, number, number, string, number, string, string, number?,
];

const CURRENT: Entry[] = [
    // Movies (mostly check-ins without ratings, plus a few favorites rated 9-10)
    ['tt0068646', '01-06', 'The Godfather', 'The Godfather', 'Movie', 9.2, 175, 1972, 'Crime,Drama', 2100000, '1972-03-24', 'Francis Ford Coppola', 10],
    ['tt0054215', '01-19', 'Psycho', 'Psycho', 'Movie', 8.5, 109, 1960, 'Horror,Thriller', 750000, '1960-09-08', 'Alfred Hitchcock'],
    ['tt0078748', '02-09', 'Alien', 'Alien', 'Movie', 8.5, 117, 1979, 'Horror,Sci-Fi', 900000, '1979-05-25', 'Ridley Scott'],
    ['tt0114369', '03-14', 'Se7en', 'Se7en', 'Movie', 8.6, 127, 1995, 'Crime,Drama,Mystery', 2100000, '1995-09-22', 'David Fincher'],
    ['tt0133093', '04-12', 'The Matrix', 'The Matrix', 'Movie', 8.7, 136, 1999, 'Action,Sci-Fi', 2200000, '1999-03-31', 'Lana Wachowski, Lilly Wachowski', 9],
    ['tt1375666', '05-03', 'Inception', 'Inception', 'Movie', 8.8, 148, 2010, 'Action,Adventure,Sci-Fi', 2600000, '2010-07-16', 'Christopher Nolan'],
    ['tt0816692', '06-21', 'Interstellar', 'Interstellar', 'Movie', 8.7, 169, 2014, 'Adventure,Drama,Sci-Fi', 2100000, '2014-11-07', 'Christopher Nolan', 10],
    ['tt2582802', '07-05', 'Whiplash', 'Whiplash', 'Movie', 8.5, 106, 2014, 'Drama,Music', 1000000, '2014-10-10', 'Damien Chazelle'],
    ['tt2543164', '08-16', 'Arrival', 'Arrival', 'Movie', 7.9, 116, 2016, 'Drama,Sci-Fi', 750000, '2016-11-11', 'Denis Villeneuve', 9],
    ['tt6751660', '09-20', 'Parasite', 'Gisaengchung', 'Movie', 8.5, 132, 2019, 'Drama,Thriller', 850000, '2019-05-30', 'Bong Joon Ho', 10],
    ['tt1160419', '10-04', 'Dune', 'Dune', 'Movie', 8.0, 155, 2021, 'Action,Adventure,Sci-Fi', 850000, '2021-10-22', 'Denis Villeneuve'],
    ['tt15398776', '10-18', 'Oppenheimer', 'Oppenheimer', 'Movie', 8.3, 180, 2023, 'Biography,Drama,History', 900000, '2023-07-21', 'Christopher Nolan'],
    ['tt15239678', '11-08', 'Dune: Part Two', 'Dune: Part Two', 'Movie', 8.5, 166, 2024, 'Action,Adventure,Sci-Fi', 600000, '2024-03-01', 'Denis Villeneuve', 9],
    ['tt5673752', '11-22', 'Piper', 'Piper', 'Short', 7.8, 6, 2016, 'Animation,Family', 60000, '2016-06-17', 'Alan Barillaro'],

    // TV Episodes — The Americans (includes multi-colon Portuguese title -> Original title switch!)
    ['tt2149175', '02-14', 'The Americans: Rede de Espionagem: Pilot', 'The Americans: Pilot', 'TV Episode', 8.4, 68, 2013, 'Crime,Drama,Mystery', 5400, '2013-01-30', 'Gavin O\'Connor'],
    ['tt2476640', '02-14', 'The Americans: Rede de Espionagem: The Clock', 'The Americans: The Clock', 'TV Episode', 8.2, 46, 2013, 'Crime,Drama,Mystery', 3800, '2013-02-06', 'Adam Arkin'],
    ['tt2565564', '02-14', 'The Americans: Rede de Espionagem: Gregory', 'The Americans: Gregory', 'TV Episode', 8.1, 45, 2013, 'Crime,Drama,Mystery', 3400, '2013-02-13', 'Thomas Schlamme'],
    ['tt2625982', '02-15', 'The Americans: Rede de Espionagem: In Control', 'The Americans: In Control', 'TV Episode', 8.3, 45, 2013, 'Crime,Drama,Mystery', 3300, '2013-02-20', 'Jean de Segonzac'],
    ['tt2666996', '02-16', 'The Americans: Rede de Espionagem: COMINT', 'The Americans: COMINT', 'TV Episode', 8.4, 44, 2013, 'Crime,Drama,Mystery', 3200, '2013-02-27', 'Holly Dale'],
    ['tt3241974', '03-02', 'The Americans: Rede de Espionagem: Echo', 'The Americans: Echo', 'TV Episode', 9.1, 47, 2014, 'Crime,Drama,Mystery', 4600, '2014-05-21', 'Daniel Sackheim', 10],
    ['tt6879282', '03-09', 'The Americans: Rede de Espionagem: START', 'The Americans: START', 'TV Episode', 9.5, 67, 2018, 'Crime,Drama,Mystery', 9200, '2018-05-30', 'Chris Long', 10],

    // TV Episodes — Severance (4-episode binge on July 19!)
    ['tt11280740', '07-19', 'Severance: Good News About Hell', 'Severance: Good News About Hell', 'TV Episode', 8.1, 57, 2022, 'Drama,Mystery,Sci-Fi', 18000, '2022-02-18', 'Ben Stiller'],
    ['tt11280742', '07-19', 'Severance: Half Loop', 'Severance: Half Loop', 'TV Episode', 8.0, 55, 2022, 'Drama,Mystery,Sci-Fi', 15000, '2022-02-18', 'Ben Stiller'],
    ['tt11280744', '07-19', 'Severance: In Perpetuity', 'Severance: In Perpetuity', 'TV Episode', 8.1, 55, 2022, 'Drama,Mystery,Sci-Fi', 14000, '2022-02-25', 'Ben Stiller'],
    ['tt11280746', '07-19', 'Severance: The You You Are', 'Severance: The You You Are', 'TV Episode', 8.4, 46, 2022, 'Drama,Mystery,Sci-Fi', 14500, '2022-03-04', 'Aoife McArdle'],
    ['tt11280754', '07-26', 'Severance: The We We Are', 'Severance: The We We Are', 'TV Episode', 9.7, 40, 2022, 'Drama,Mystery,Sci-Fi', 34000, '2022-04-08', 'Ben Stiller', 10],

    // TV Episodes — The Bear
    ['tt18351584', '08-02', 'The Bear: System', 'The Bear: System', 'TV Episode', 8.1, 47, 2022, 'Comedy,Drama', 12000, '2022-06-23', 'Christopher Storer'],
    ['tt19853282', '08-02', 'The Bear: Hands', 'The Bear: Hands', 'TV Episode', 8.0, 31, 2022, 'Comedy,Drama', 10500, '2022-06-23', 'Christopher Storer'],
    ['tt21056886', '08-09', 'The Bear: Review', 'The Bear: Review', 'TV Episode', 9.5, 20, 2022, 'Comedy,Drama', 19000, '2022-06-23', 'Christopher Storer'],
    ['tt26748649', '08-10', 'The Bear: Forks', 'The Bear: Forks', 'TV Episode', 9.6, 34, 2023, 'Comedy,Drama', 24000, '2023-06-22', 'Christopher Storer', 10],

    // TV Episodes — Succession
    ['tt7660850', '10-11', 'Succession: Celebration', 'Succession: Celebration', 'TV Episode', 7.8, 60, 2018, 'Comedy,Drama', 11000, '2018-06-03', 'Adam McKay'],
    ['tt16912302', '10-12', 'Succession: Connor\'s Wedding', 'Succession: Connor\'s Wedding', 'TV Episode', 9.9, 63, 2023, 'Comedy,Drama', 42000, '2023-04-09', 'Mark Mylod'],
    ['tt16912318', '10-13', 'Succession: With Open Eyes', 'Succession: With Open Eyes', 'TV Episode', 9.6, 88, 2023, 'Comedy,Drama', 31000, '2023-05-28', 'Mark Mylod'],

    // TV Episodes — Breaking Bad
    ['tt0959621', '12-06', 'Breaking Bad: Pilot', 'Breaking Bad: Pilot', 'TV Episode', 9.0, 58, 2008, 'Crime,Drama,Thriller', 45000, '2008-01-20', 'Vince Gilligan'],
    ['tt2301451', '12-07', 'Breaking Bad: Ozymandias', 'Breaking Bad: Ozymandias', 'TV Episode', 10.0, 48, 2013, 'Crime,Drama,Thriller', 230000, '2013-09-15', 'Rian Johnson'],

    // Miniseries check-in
    ['tt7366338', '12-13', 'Chernobyl', 'Chernobyl', 'TV Mini Series', 9.3, 330, 2019, 'Drama,History,Thriller', 880000, '2019-05-06', 'Johan Renck'],
];

const PREVIOUS: Entry[] = [
    ['tt0102926', '01-12', 'The Silence of the Lambs', 'The Silence of the Lambs', 'Movie', 8.6, 118, 1991, 'Crime,Drama,Thriller', 1700000, '1991-02-14', 'Jonathan Demme', 9],
    ['tt0245429', '02-23', 'Spirited Away', 'Sen to Chihiro no kamikakushi', 'Movie', 8.6, 125, 2001, 'Animation,Adventure,Family', 900000, '2001-07-20', 'Hayao Miyazaki', 9],
    ['tt1392190', '03-09', 'Mad Max: Fury Road', 'Mad Max: Fury Road', 'Movie', 8.3, 106, 2015, 'Action,Adventure,Sci-Fi', 1000000, '2015-05-15', 'George Miller'],
    ['tt8946378', '04-19', 'Knives Out', 'Knives Out', 'Movie', 7.9, 130, 2019, 'Comedy,Crime,Drama', 800000, '2019-11-27', 'Rian Johnson'],
    ['tt3783958', '05-24', 'La La Land', 'La La Land', 'Movie', 8.0, 128, 2016, 'Comedy,Drama,Music', 750000, '2016-12-09', 'Damien Chazelle'],
    ['tt2380307', '07-26', 'Coco', 'Coco', 'Movie', 8.4, 105, 2017, 'Animation,Adventure,Comedy', 600000, '2017-11-22', 'Lee Unkrich, Adrian Molina'],
    ['tt1856101', '08-15', 'Blade Runner 2049', 'Blade Runner 2049', 'Movie', 8.0, 164, 2017, 'Action,Drama,Sci-Fi', 700000, '2017-10-06', 'Denis Villeneuve', 9],
    ['tt1798709', '09-13', 'Her', 'Her', 'Movie', 8.0, 126, 2013, 'Drama,Romance,Sci-Fi', 750000, '2013-12-18', 'Spike Jonze'],
    ['tt2278388', '12-11', 'The Grand Budapest Hotel', 'The Grand Budapest Hotel', 'Movie', 8.1, 99, 2014, 'Adventure,Comedy,Crime', 700000, '2014-03-28', 'Wes Anderson'],
    ['tt1480055', '06-14', 'Game of Thrones: Winter Is Coming', 'Game of Thrones: Winter Is Coming', 'TV Episode', 8.9, 62, 2011, 'Action,Adventure,Drama', 55000, '2011-04-17', 'Tim Van Patten'],
    ['tt2178784', '06-15', 'Game of Thrones: The Rains of Castamere', 'Game of Thrones: The Rains of Castamere', 'TV Episode', 9.9, 51, 2013, 'Action,Adventure,Drama', 115000, '2013-06-02', 'David Nutter', 10],
    ['tt4283088', '06-16', 'Game of Thrones: Battle of the Bastards', 'Game of Thrones: Battle of the Bastards', 'TV Episode', 9.9, 60, 2016, 'Action,Adventure,Drama', 225000, '2016-06-19', 'Miguel Sapochnik'],
    ['tt3032476', '10-20', 'Better Call Saul: Uno', 'Better Call Saul: Uno', 'TV Episode', 8.6, 53, 2015, 'Crime,Drama', 24000, '2015-02-08', 'Vince Gilligan'],
    ['tt11630828', '10-21', 'Better Call Saul: Plan and Execution', 'Better Call Saul: Plan and Execution', 'TV Episode', 9.9, 50, 2022, 'Crime,Drama', 62000, '2022-05-23', 'Thomas Schnauz'],
];

const quote = (value: string): string =>
    value.includes(',') || value.includes('"') ? `"${value.replaceAll('"', '""')}"` : value;

const row = (entry: Entry, year: number, position: number): string => {
    const [tt, monthDay, title, originalTitle, type, score, mins, releaseYear, genres, votes, releaseDate, directors, yourRating] = entry;
    const created = `${year}-${monthDay}`;
    return [
        position,
        tt,
        created,
        created,
        '',
        quote(title),
        quote(originalTitle),
        `https://www.imdb.com/title/${tt}/`,
        type,
        score,
        mins,
        releaseYear,
        quote(genres),
        votes,
        releaseDate,
        quote(directors),
        yourRating ?? '',
        yourRating ? created : '',
    ].join(',');
};

const ALL = [
    ...CURRENT.map((entry, idx) => row(entry, CURRENT_YEAR, idx + 1)),
    ...PREVIOUS.map((entry, idx) => row(entry, PREVIOUS_YEAR, CURRENT.length + idx + 1)),
];

export const demoCSV = [
    'Position,Const,Created,Modified,Description,Title,Original Title,URL,Title Type,IMDb Rating,Runtime (mins),Year,Genres,Num Votes,Release Date,Directors,Your Rating,Date Rated',
    ...ALL,
].join('\n');
