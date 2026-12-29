import type { PersonaKey } from './types';
import { normalizeTitleCategory } from './imdbParser';

export type Locale = 'pt' | 'en';

export function detectLocale(): Locale {
    if (typeof navigator === 'undefined') return 'en';
    const langs = navigator.languages?.length ? navigator.languages : [navigator.language];
    for (const lang of langs) {
        if (typeof lang === 'string' && lang.trim() !== '') {
            return lang.toLowerCase().startsWith('pt') ? 'pt' : 'en';
        }
    }
    return 'en';
}

export const locale: Locale = detectLocale();

const MONTH_KEYS = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
] as const;

const WEEKDAY_KEYS = [
    'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday',
] as const;

const MONTHS_PT: Record<string, { full: string; short: string }> = {
    January: { full: 'Janeiro', short: 'Jan' },
    February: { full: 'Fevereiro', short: 'Fev' },
    March: { full: 'Março', short: 'Mar' },
    April: { full: 'Abril', short: 'Abr' },
    May: { full: 'Maio', short: 'Mai' },
    June: { full: 'Junho', short: 'Jun' },
    July: { full: 'Julho', short: 'Jul' },
    August: { full: 'Agosto', short: 'Ago' },
    September: { full: 'Setembro', short: 'Set' },
    October: { full: 'Outubro', short: 'Out' },
    November: { full: 'Novembro', short: 'Nov' },
    December: { full: 'Dezembro', short: 'Dez' },
};

const WEEKDAYS_PT: Record<string, { full: string; short: string }> = {
    Sunday: { full: 'Domingo', short: 'Dom' },
    Monday: { full: 'Segunda', short: 'Seg' },
    Tuesday: { full: 'Terça', short: 'Ter' },
    Wednesday: { full: 'Quarta', short: 'Qua' },
    Thursday: { full: 'Quinta', short: 'Qui' },
    Friday: { full: 'Sexta', short: 'Sex' },
    Saturday: { full: 'Sábado', short: 'Sáb' },
};

const TITLE_TYPES: Record<Locale, Record<string, string>> = {
    pt: {
        movie: 'Filmes',
        tvepisode: 'Episódio de TV',
        tvseries: 'Série de TV',
        short: 'Curta',
        videogame: 'Videogame',
        podcastepisode: 'Episódio de podcast',
        podcastseries: 'Podcast',
        unknown: 'Outros',
    },
    en: {
        movie: 'Movies',
        tvepisode: 'TV Episode',
        tvseries: 'TV Series',
        short: 'Short',
        videogame: 'Video Game',
        podcastepisode: 'Podcast Episode',
        podcastseries: 'Podcast Series',
        unknown: 'Unknown',
    },
};

export const PERSONAS: Record<Locale, Record<PersonaKey, { title: string; subtitle: string }>> = {
    pt: {
        series_marathoner: {
            title: 'Maratonista de Séries',
            subtitle: 'Sempre pronto para "só mais um episódio".',
        },
        cinema_purist: {
            title: 'Cinéfilo de Carteirinha',
            subtitle: 'Os longas-metragens dominam a sua programação.',
        },
        time_traveler: {
            title: 'Viajante do Tempo',
            subtitle: 'Clássicos e catálogos antigos têm espaço cativo na sua tela.',
        },
        premiere_hunter: {
            title: 'Caçador de Estreias',
            subtitle: 'Sempre ligado nos lançamentos mais recentes.',
        },
        screen_explorer: {
            title: 'Explorador das Telas',
            subtitle: 'Equilíbrio entre filmes, séries e diferentes gêneros.',
        },
    },
    en: {
        series_marathoner: {
            title: 'Series Marathoner',
            subtitle: 'Always ready for "just one more episode".',
        },
        cinema_purist: {
            title: 'Pure Cinephile',
            subtitle: 'Feature films lead your yearly lineup.',
        },
        time_traveler: {
            title: 'Time Traveler',
            subtitle: 'Classics and deep catalog picks own your screen.',
        },
        premiere_hunter: {
            title: 'Premiere Hunter',
            subtitle: 'Always tuned into the latest releases.',
        },
        screen_explorer: {
            title: 'Screen Explorer',
            subtitle: 'A balanced mix of movies, series and genres.',
        },
    },
};

export function formatMonth(key: string, loc: Locale = locale): { full: string; short: string } {
    if (loc === 'pt' && MONTHS_PT[key]) return MONTHS_PT[key];
    return { full: key, short: key.slice(0, 3) };
}

export function formatWeekday(key: string, loc: Locale = locale): { full: string; short: string } {
    if (loc === 'pt' && WEEKDAYS_PT[key]) return WEEKDAYS_PT[key];
    return { full: key, short: key.slice(0, 3) };
}

export function formatTitleType(raw: string, loc: Locale = locale): string {
    const category = normalizeTitleCategory(raw);
    const key = category.toLowerCase();
    return TITLE_TYPES[loc][key] ?? (category || TITLE_TYPES[loc].unknown);
}

export function formatRuntime(minutes: number): string {
    if (!minutes || minutes <= 0) return '—';
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    if (h === 0) return `${m}m`;
    return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

export function formatShortDate(isoDate: string, loc: Locale = locale, includeYear = false): string {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
    if (!match) return isoDate;
    const year = match[1];
    const monthIdx = Number(match[2]) - 1;
    const day = Number(match[3]);
    const monthKey = MONTH_KEYS[monthIdx];
    if (!monthKey) return isoDate;
    const { short } = formatMonth(monthKey, loc);
    if (includeYear) {
        return loc === 'pt' ? `${day} de ${short} de ${year}` : `${short} ${day}, ${year}`;
    }
    return loc === 'pt' ? `${day} de ${short}` : `${short} ${day}`;
}

export const orderedMonths = MONTH_KEYS;
export const orderedWeekdays = WEEKDAY_KEYS;

export const messages = {
    pt: {
        pageTitle: 'IMDb Wrapped — Sua Retrospectiva de Check-ins',
        dropHint: 'Solte seu CSV de check-ins aqui',
        howItWorks: 'Como funciona',
        sourceOnGithub: 'Código no GitHub',
        heroLine1: 'Seu ano',
        heroLine2: 'nas telas.',
        heroDek: 'Transforme seus check-ins do IMDb em uma retrospectiva. Acompanhe filmes, episódios por série, maratonas e crie um pôster com seus destaques.',
        chooseCsv: 'Escolher CSV de check-ins',
        readingFile: 'Lendo arquivo…',
        tryDemo: 'Ver demo',
        privacy: 'Seu arquivo fica apenas neste dispositivo. Sem login.',
        posterPrivacy: 'IDs de títulos em destaque são enviados ao TMDB para carregar pôsteres.',
        playSample: 'Abrir retrospectiva de exemplo',
        step1Title: 'Exporte seus check-ins',
        step1Before: 'No ',
        step1Mid: ', abra o menu do perfil, vá em ',
        step1Bold1: 'Your Check-Ins',
        step1Mid2: ' (ou listas) e clique em ',
        step1Bold2: 'Export',
        step1After: ' no topo direito.',
        step2Title: 'Escolha um ano',
        step2Before: 'Baixe o CSV em ',
        step2Link: 'Exports',
        step2After: ' e solte aqui. Também funciona com CSV de avaliações. Alterne entre anos e formatos no mesmo arquivo.',
        step3Title: 'Compartilhe sua retrospectiva',
        step3Text: 'Veja séries mais maratonadas, compare anos, salve slides ou monte um pôster A4 com seu nome nos créditos.',
        madeBy: 'Baseado no projeto de',
        fanProject: 'Projeto independente, sem afiliação com o IMDb.',
        tmdbCredit: 'Este produto usa a API do TMDB, mas não é endossado nem certificado pelo TMDB.',

        themeLabel: 'Tema de cores',
        themeChoices: { Auto: 'Auto', Light: 'Claro', Dark: 'Escuro' },

        validation: {
            empty: 'O arquivo está vazio. Exporte seus check-ins em imdb.com/exports e envie o CSV.',
            notCsv: 'Este arquivo não parece ser um CSV válido. Envie o CSV exportado em imdb.com/exports.',
            missingCols: 'Este CSV não contém as colunas esperadas do IMDb ("Const" e "Created" ou "Date Rated"). Verifique se exportou seus check-ins ou avaliações em imdb.com/exports.',
            noValidRows: 'Nenhum check-in válido encontrado. Cada linha precisa de um ID IMDb (ex.: tt0111161) e uma data válida (Created ou Date Rated).',
            demoFailed: 'Não foi possível carregar os dados de demonstração.',
            readFailed: 'Não foi possível ler o arquivo. Tente exportar novamente em imdb.com/exports.',
        },

        close: 'Fechar',
        exitDemo: 'Sair da demo',
        closeRecap: 'Fechar retrospectiva',
        modes: { Story: 'Story', Explore: 'Explorar', Poster: 'Pôster' },
        yearSelect: 'Ano da retrospectiva',
        allYears: 'Todos os anos',
        typeSelect: 'Tipo de obra',
        allTypes: 'Todos os tipos',
        originalTitles: 'Títulos originais',
        sample: 'Demo',
        yourExport: 'Seu arquivo',
        checkinsWord: (n: number) => (n === 1 ? 'check-in' : 'check-ins'),
        titlesWord: (n: number) => (n === 1 ? 'obra' : 'obras'),
        moviesWord: (n: number) => (n === 1 ? 'filme' : 'filmes'),
        episodesWord: (n: number) => (n === 1 ? 'episódio' : 'episódios'),
        seriesWord: (n: number) => (n === 1 ? 'série' : 'séries'),
        yearsWord: (n: number) => (n === 1 ? 'ano' : 'anos'),

        inReview: 'em resumo',
        chaptersAria: 'Capítulos',
        goTo: 'Ir para',
        prevSlide: 'Slide anterior',
        nextSlide: 'Próximo slide',
        savePng: 'Salvar PNG',
        share: 'Compartilhar',
        replay: 'Rever',
        summaryBtn: 'Resumo',
        shareFallback: 'PNG salvo no dispositivo. Não foi possível abrir o compartilhamento nativo.',
        saveError: 'Não foi possível salvar este slide. Tente novamente.',
        shareText: (year: number, origin: string) =>
            year > 0
                ? `Meu ${year} em filmes e séries no IMDb Wrapped. Faça o seu em ${origin} 🎬✨ #IMDbWrapped`
                : `Minha retrospectiva de filmes e séries no IMDb Wrapped. Faça a sua em ${origin} 🎬✨ #IMDbWrapped`,

        ticketEdition: 'Um ano nas telas',
        ticketEditionAllYears: 'Sua jornada nas telas',
        ticketMovies: 'Filmes',
        ticketEpisodes: 'Episódios',
        ticketRuntime: 'Tempo',
        ticketCheckins: 'Check-ins',
        ticketImdb: 'IMDb médio',
        ticketRated: 'Avaliados',

        chapters: {
            cover: 'Capa',
            stats: 'Números',
            statsTitle: 'Os números',
            statsRuntime: (rt: string) => `${rt} de tempo de tela listado`,
            statsBreakdown: (movies: number, episodes: number, series: number, rewatches: number) => {
                const parts: string[] = [];
                if (movies > 0) parts.push(`${movies} ${movies === 1 ? 'filme' : 'filmes'}`);
                if (episodes > 0) parts.push(`${episodes} ${episodes === 1 ? 'episódio' : 'episódios'} em ${series} ${series === 1 ? 'série' : 'séries'}`);
                if (rewatches > 0) parts.push(`${rewatches} ${rewatches === 1 ? 'rewatch' : 'rewatches'}`);
                return parts.join(' · ');
            },
            statsCaption: (day: string, count: number) =>
                `${day} foi seu dia mais ativo da semana, com ${count} ${count === 1 ? 'check-in' : 'check-ins'}.`,

            formats: 'Formatos',
            formatsTitle: 'Nas suas telas',
            formatsCaption: (topCount: number, topType: string, moviesRt: number, episodesRt: number) => {
                if (moviesRt > 0 && episodesRt > 0) {
                    return `${formatRuntime(moviesRt)} em filmes e ${formatRuntime(episodesRt)} em episódios de séries.`;
                }
                return `${topCount} ${topCount === 1 ? 'check-in' : 'check-ins'} em ${topType}, seu formato mais assistido.`;
            },

            topSeries: 'Top séries',
            mostWatched: 'Mais vistas',
            topSeriesTitle: 'Séries mais vistas',
            topSeriesCaption: (totalSeries: number, topName: string, topEps: number, topRt: number) =>
                `Você assistiu a episódios de ${totalSeries} ${totalSeries === 1 ? 'série' : 'séries'}. ${topName} liderou com ${topEps} ${topEps === 1 ? 'episódio' : 'episódios'}${topRt > 0 ? ` (${formatRuntime(topRt)})` : ''}.`,

            binge: 'Maratona',
            bingeTitle: 'Modo maratona',
            bingeUnit: 'check-ins no mesmo dia',
            bingeDateRuntime: (date: string, rt: number) =>
                `${date}${rt > 0 ? ` · ${formatRuntime(rt)} assistidos` : ''}`,
            bingeCaptionSeries: (series: string, count: number, date: string) =>
                `Maior maratona de uma única série: ${count} episódios de ${series} em ${date}.`,
            bingeCaptionDefault: (date: string, count: number) =>
                `Seu maior pico em um único dia foi em ${date}, com ${count} títulos assistidos.`,

            favorites: 'Favoritos',
            favoritesTitle: 'Suas melhores notas',
            favoritesCaption: (ratedCount: number, total: number) =>
                `Você avaliou ${ratedCount} de ${total} check-ins. Estas foram suas notas mais altas, com desempate pela nota do IMDb.`,
            acclaimed: 'Destaques',
            acclaimedTitle: 'Aclamação do público',
            acclaimedCaption: 'As obras mais bem avaliadas no IMDb entre os seus check-ins deste ano.',

            underrated: 'Joias raras',
            underratedTitle: 'Você gostou mais',
            underratedCaption: 'Sua nota à direita. A diferença abaixo compara sua avaliação com a média do IMDb.',

            genres: 'Gêneros',
            genresTitle: 'No seu radar',
            genresCaption: 'Uma mesma obra pode pertencer a mais de um gênero.',

            directors: 'Diretores',
            directorsTitle: 'Atrás das câmeras',
            directorsCaption: 'Cada diretor creditado nos filmes assistidos recebe uma contagem, incluindo codiretores.',

            months: 'Meses',
            monthsCaption: (volume: number, peak: string) =>
                `Você registrou ${volume} ${volume === 1 ? 'check-in' : 'check-ins'} em ${peak}, o pico do ano.`,

            weekdays: 'Semana',
            weekdaysCaption: (day: string, count: number, weekendPct: number) =>
                `${day} liderou com ${count} ${count === 1 ? 'check-in' : 'check-ins'}. ${weekendPct}% dos seus check-ins foram no fim de semana.`,

            decades: 'Décadas',
            decadesTitle: 'Através do tempo',
            decadesCaption: (sameYear: number, year: number) =>
                sameYear > 0
                    ? year > 0
                        ? `Décadas de lançamento mais assistidas. ${sameYear} ${sameYear === 1 ? 'obra era lançamento' : 'obras eram lançamentos'} de ${year}.`
                        : `Décadas de lançamento mais assistidas. ${sameYear} ${sameYear === 1 ? 'obra foi assistida' : 'obras foram assistidas'} no próprio ano de lançamento.`
                    : 'As décadas de lançamento que mais apareceram nos seus check-ins.',

            timeMachine: 'Máquina do tempo',
            timeMachineTitle: (span: number) => `${span} anos de distância`,
            timeMachineCaption: 'A obra mais antiga e a mais recente que você assistiu, por ano de lançamento.',

            summary: 'Resumo',
            summaryHeading: (year: number) => (year > 0 ? `Meu ${year} nas telas` : 'Todos os anos nas telas'),
            summaryCheckins: 'Check-ins',
            summaryRuntime: 'Tempo',
            summaryTopSeries: 'Série #1',
            summaryTopGenre: 'Gênero #1',
            summaryFavorites: 'Mais bem avaliados',
            summaryHighlights: 'Destaques do ano',
        },

        explore: {
            heading: 'Em foco',
            compareWith: 'Comparar com',
            none: 'Nenhum',
            inYear: (year: number) => `em ${year}`,
            metricCheckins: 'Check-ins',
            metricMovies: 'Filmes',
            metricEpisodes: 'Episódios',
            metricRuntime: 'Tempo listado',
            acrossSeries: (n: number) => `em ${n} ${n === 1 ? 'série' : 'séries'}`,
            byMonthTitle: 'Check-ins por mês',
            selectMonthHint: 'Selecione um mês para filtrar a lista abaixo.',
            monthSummary: (month: string, count: number, year: number, prev?: number, compare?: number) =>
                `${month} · ${count} ${count === 1 ? 'check-in' : 'check-ins'}` +
                (year > 0 ? ` em ${year}` : ' (todos os anos)') +
                (prev !== undefined && compare ? ` vs ${prev} em ${compare}` : ''),
            showTitles: 'Ver títulos ↓',
            genreShiftTitle: 'Maior mudança de gênero',
            genreShiftBody: (genre: string, thenCount: number, base: number, compare: number, nowCount: number, total: number, year: number) =>
                `${genre} foi de ${thenCount} de ${base} obras em ${compare} para ${nowCount} de ${total} em ${year}.`,
            genreShiftFoot: 'Proporção entre obras com gênero listado. Cada título pode ter vários gêneros.',
            topSeriesCardTitle: 'Série mais maratonada',
            topSeriesCardBody: (eps: number, rt: number) =>
                `${eps} ${eps === 1 ? 'episódio assistido' : 'episódios assistidos'}${rt > 0 ? ` · ${formatRuntime(rt)}` : ''}.`,
            topSeriesCardPrev: (year: number, series: string, eps: number) =>
                `Líder em ${year} · ${series} (${eps} eps)`,
            topPickCardTitle: 'Destaque do ano',
            topPickCardRated: (rating: number) => `Você avaliou com ${rating}/10.`,
            topPickCardImdb: (rating: number) => `Nota IMDb ${rating.toFixed(1)}/10.`,
            seriesPanelTitle: 'Episódios assistidos por série',
            seriesPanelSummary: (seriesCount: number, epCount: number) =>
                `${seriesCount} ${seriesCount === 1 ? 'série' : 'séries'} · ${epCount} ${epCount === 1 ? 'episódio' : 'episódios'}`,
            showMoreSeries: 'Mostrar mais séries',
            titlesHeading: (monthLabel: string, year: number, count: number) =>
                `${monthLabel}${year > 0 ? year : 'Todos os anos'} — títulos (${count})`,
            allMonths: 'Todos os meses',
            allGenres: 'Todos os gêneros',
            genreAria: 'Filtrar por gênero',
            searchPlaceholder: 'Título, série, diretor ou gênero',
            searchAria: 'Buscar check-ins',
            sortAria: 'Ordenar títulos',
            sortRecent: 'Mais recentes',
            sortRating: 'Sua nota',
            sortImdb: 'Nota IMDb',
            sortRuntime: 'Maior duração',
            sortEpisodes: 'Mais episódios assistidos',
            emptyResults: 'Nenhum título encontrado. Tente outro mês ou termo de busca.',
            showMoreTitles: 'Mostrar mais títulos',
            method: 'Anos e meses usam a data do check-in (Created) ou avaliação. A duração soma os tempos listados quando disponíveis.',
        },

        history: {
            title: 'Sua jornada ano a ano',
            legendMovies: 'Filmes',
            legendEpisodes: 'Episódios e outros',
            summary: (total: number, movies: number, episodes: number, rt: number, ratedCount: number, avgMine: number) => {
                const parts = [
                    `${total} ${total === 1 ? 'check-in' : 'check-ins'}`,
                    `${movies} ${movies === 1 ? 'filme' : 'filmes'}`,
                    `${episodes} ${episodes === 1 ? 'episódio' : 'episódios'}`,
                ];
                if (rt > 0) parts.push(formatRuntime(rt));
                if (ratedCount > 0) parts.push(`${ratedCount} aval. (média ${avgMine.toFixed(1)})`);
                return parts.join(' · ');
            },
            footnote: 'Selecione um ano para comparar o volume de filmes e episódios registrados nos seus check-ins.',
        },

        archive: {
            inviteTitle: 'Meu arquivo de tela',
            inviteMeta: (range: string | number, count: number, pages: number) =>
                `${range} · ${count} check-ins · ${pages} páginas A4`,
            printBtn: 'Imprimir arquivo / PDF',
            ariaLabel: 'Arquivo imprimível de check-ins',
            allTitles: 'Todos os títulos',
            coverH1a: 'Minha vida',
            coverH1b: 'nas telas.',
            totalCheckins: 'Check-ins',
            totalYears: (n: number) => (n === 1 ? 'Ano' : 'Anos'),
            totalHours: 'Horas',
            totalSeries: 'Séries',
            trendTitle: 'Check-ins por ano',
            trendKeyTotal: 'Total de check-ins',
            trendKeyMovies: 'Filmes',
            trendFootnote: 'Agrupado pelo ano do check-in (Created) ou avaliação presente no arquivo.',
            mostActive: 'Ano mais ativo',
            topPickPrefix: 'Destaque · ',
            topSeriesPrefix: 'Série #1 · ',
            footer: 'Coleção pessoal',
            picksH1a: 'Destaques',
            picksH1b: 'por ano.',
            picksDesc: 'Até três destaques por ano, priorizando suas maiores avaliações e depois a nota do IMDb.',
            yearSummary: (count: number, movies: number, episodes: number) =>
                `${count} check-ins · ${movies}F / ${episodes}E`,
        },

        studio: {
            heading: 'Estúdio de pôster',
            subtitle: 'Escolha a arte e quais filmes ou séries ganham destaque no cartaz.',
            artwork: 'Arte',
            editions: ['Pôr do sol', 'Riviera', 'Madrugada'],
            openingCredit: 'Crédito de abertura',
            creditPlaceholder: 'Seu nome (opcional)',
            yourSelection: 'Sua seleção',
            favoriteAria: (i: number) => `Destaque ${i}`,
            includeStats: 'Incluir minhas estatísticas de check-in',
            resetPoster: 'Redefinir pôster',
            savePoster: 'Salvar pôster',
            printPdf: 'Imprimir / PDF',
            renderError: 'Não foi possível renderizar. Tente outra arte.',
            spec: 'PNG 2480 × 3508 · A4 em 300 ppi',
            presents: 'APRESENTA',
            defaultTop: 'UM ANO NAS TELAS',
            officialSelection: 'SELEÇÃO OFICIAL',
            printMovies: (n: number) => (n === 1 ? 'FILME' : 'FILMES'),
            printEpisodes: (n: number) => (n === 1 ? 'EPISÓDIO' : 'EPISÓDIOS'),
            printCheckins: (n: number) => (n === 1 ? 'CHECK-IN' : 'CHECK-INS'),
            printRuntime: 'DE TELA',
        },
    },

    en: {
        pageTitle: 'IMDb Wrapped — Your Year in Check-ins, Free & Private',
        dropHint: 'Drop your check-ins CSV here',
        howItWorks: 'How it works',
        sourceOnGithub: 'Source on GitHub',
        heroLine1: 'Your year',
        heroLine2: 'on screen.',
        heroDek: 'Turn your IMDb check-ins into a story. Track movies, episodes per series, binge marathons and design a printable poster starring your favorites.',
        chooseCsv: 'Choose check-ins CSV',
        readingFile: 'Reading file…',
        tryDemo: 'Try demo',
        privacy: 'Your file stays on this device. No sign-up.',
        posterPrivacy: 'Featured IMDb title IDs are sent to TMDB to load posters.',
        playSample: 'Play the sample recap',
        step1Title: 'Export your check-ins',
        step1Before: 'On ',
        step1Mid: ', open your profile menu, choose ',
        step1Bold1: 'Your Check-Ins',
        step1Mid2: ' (or lists) and click ',
        step1Bold2: 'Export',
        step1After: ' at the top right.',
        step2Title: 'Choose a year',
        step2Before: 'Download the CSV from ',
        step2Link: 'Exports',
        step2After: ' and drop it here. Ratings CSV exports also work. Switch between years and formats in the same file.',
        step3Title: 'Share your recap',
        step3Text: 'See your top binged series, compare years, share a slide or design a printable A4 poster with your name in the credits.',
        madeBy: 'Based on the project by',
        fanProject: 'An independent fan project, unaffiliated with IMDb.',
        tmdbCredit: 'This product uses the TMDB API but is not endorsed or certified by TMDB.',

        themeLabel: 'Color theme',
        themeChoices: { Auto: 'Auto', Light: 'Light', Dark: 'Dark' },

        validation: {
            empty: 'The file is empty. Export your check-ins from imdb.com/exports and upload the CSV.',
            notCsv: "This doesn't look like a CSV file. Upload the CSV you downloaded from imdb.com/exports.",
            missingCols: 'This CSV is missing the expected IMDb columns ("Const" and "Created" or "Date Rated"). Make sure it is exported from imdb.com/exports.',
            noValidRows: 'No valid check-ins found. Each row needs an IMDb title ID (e.g. tt0111161) and a valid date (Created or Date Rated).',
            demoFailed: 'The demo data failed to load.',
            readFailed: 'Could not read the file. Please re-download your export from imdb.com/exports and try again.',
        },

        close: 'Close',
        exitDemo: 'Exit demo',
        closeRecap: 'Close recap',
        modes: { Story: 'Story', Explore: 'Explore', Poster: 'Poster' },
        yearSelect: 'Recap year',
        allYears: 'All years',
        typeSelect: 'Title type',
        allTypes: 'All types',
        originalTitles: 'Original titles',
        sample: 'Sample',
        yourExport: 'Your export',
        checkinsWord: (n: number) => (n === 1 ? 'check-in' : 'check-ins'),
        titlesWord: (n: number) => (n === 1 ? 'title' : 'titles'),
        moviesWord: (n: number) => (n === 1 ? 'movie' : 'movies'),
        episodesWord: (n: number) => (n === 1 ? 'episode' : 'episodes'),
        seriesWord: (n: number) => (n === 1 ? 'series' : 'series'),
        yearsWord: (n: number) => (n === 1 ? 'year' : 'years'),

        inReview: 'in review',
        chaptersAria: 'Chapters',
        goTo: 'Go to',
        prevSlide: 'Previous slide',
        nextSlide: 'Next slide',
        savePng: 'Save PNG',
        share: 'Share',
        replay: 'Replay',
        summaryBtn: 'Summary',
        shareFallback: 'Saved a PNG instead. Your device could not share this file.',
        saveError: 'Could not save this slide. Please try again.',
        shareText: (year: number, origin: string) =>
            year > 0
                ? `My ${year} in movies & series. Get yours at ${origin} 🎬✨ #IMDbWrapped`
                : `My all-time recap in movies & series. Get yours at ${origin} 🎬✨ #IMDbWrapped`,

        ticketEdition: 'A year on screen',
        ticketEditionAllYears: 'All years on screen',
        ticketMovies: 'Movies',
        ticketEpisodes: 'Episodes',
        ticketRuntime: 'Runtime',
        ticketCheckins: 'Check-ins',
        ticketImdb: 'Avg IMDb',
        ticketRated: 'Rated',

        chapters: {
            cover: 'Cover',
            stats: 'Stats',
            statsTitle: 'The numbers',
            statsRuntime: (rt: string) => `${rt} of listed watch time`,
            statsBreakdown: (movies: number, episodes: number, series: number, rewatches: number) => {
                const parts: string[] = [];
                if (movies > 0) parts.push(`${movies} ${movies === 1 ? 'movie' : 'movies'}`);
                if (episodes > 0) parts.push(`${episodes} ${episodes === 1 ? 'episode' : 'episodes'} across ${series} series`);
                if (rewatches > 0) parts.push(`${rewatches} ${rewatches === 1 ? 'rewatch' : 'rewatches'}`);
                return parts.join(' · ');
            },
            statsCaption: (day: string, count: number) =>
                `${day} was your busiest day of the week, with ${count} ${count === 1 ? 'check-in' : 'check-ins'}.`,

            formats: 'Formats',
            formatsTitle: 'On your screen',
            formatsCaption: (topCount: number, topType: string, moviesRt: number, episodesRt: number) => {
                if (moviesRt > 0 && episodesRt > 0) {
                    return `${formatRuntime(moviesRt)} in movies and ${formatRuntime(episodesRt)} in TV episodes.`;
                }
                return `${topCount} ${topCount === 1 ? 'check-in' : 'check-ins'} in ${topType}, your most watched format.`;
            },

            topSeries: 'Top series',
            mostWatched: 'Most watched',
            topSeriesTitle: 'Series rotation',
            topSeriesCaption: (totalSeries: number, topName: string, topEps: number, topRt: number) =>
                `You watched episodes from ${totalSeries} series. ${topName} led with ${topEps} ${topEps === 1 ? 'episode' : 'episodes'}${topRt > 0 ? ` (${formatRuntime(topRt)})` : ''}.`,

            binge: 'Marathon',
            bingeTitle: 'Binge mode',
            bingeUnit: 'check-ins in a single day',
            bingeDateRuntime: (date: string, rt: number) =>
                `${date}${rt > 0 ? ` · ${formatRuntime(rt)} watched` : ''}`,
            bingeCaptionSeries: (series: string, count: number, date: string) =>
                `Biggest single-series marathon: ${count} episodes of ${series} on ${date}.`,
            bingeCaptionDefault: (date: string, count: number) =>
                `Your busiest day of the year was ${date}, with ${count} titles watched.`,

            favorites: 'Favorites',
            favoritesTitle: 'Top billing',
            favoritesCaption: (ratedCount: number, total: number) =>
                `You rated ${ratedCount} of ${total} check-ins. These are your highest scores, with ties broken by IMDb rating.`,
            acclaimed: 'Highlights',
            acclaimedTitle: 'Crowd favorites',
            acclaimedCaption: 'The highest IMDb-rated titles among your check-ins this year.',

            underrated: 'Hidden gems',
            underratedTitle: 'You liked it more',
            underratedCaption: 'Your score on the right. The gap below each title compares it with the IMDb average.',

            genres: 'Genres',
            genresTitle: 'In the mix',
            genresCaption: 'A title can count toward more than one genre.',

            directors: 'Directors',
            directorsTitle: 'Behind the lens',
            directorsCaption: 'Each credited director across the movies you watched gets a count, including co-directors.',

            months: 'Months',
            monthsCaption: (volume: number, peak: string) =>
                `You logged ${volume} ${volume === 1 ? 'check-in' : 'check-ins'} in ${peak}, a high for the year.`,

            weekdays: 'Weekdays',
            weekdaysCaption: (day: string, count: number, weekendPct: number) =>
                `${day} led with ${count} ${count === 1 ? 'check-in' : 'check-ins'}. ${weekendPct}% of your check-ins happened on weekends.`,

            decades: 'Decades',
            decadesTitle: 'Out of time',
            decadesCaption: (sameYear: number, year: number) =>
                sameYear > 0
                    ? year > 0
                        ? `The release decades you watched most. ${sameYear} ${sameYear === 1 ? 'title was a' : 'titles were'} ${year} ${sameYear === 1 ? 'release' : 'releases'}.`
                        : `The release decades you watched most. ${sameYear} ${sameYear === 1 ? 'title was' : 'titles were'} watched in ${sameYear === 1 ? 'its' : 'their'} release year.`
                    : 'The release decades that showed up most in your check-ins.',

            timeMachine: 'Time machine',
            timeMachineTitle: (span: number) => `${span} years apart`,
            timeMachineCaption: 'Your oldest and newest picks by release year.',

            summary: 'Summary',
            summaryHeading: (year: number) => (year > 0 ? `My ${year} on screen` : 'All years on screen'),
            summaryCheckins: 'Check-ins',
            summaryRuntime: 'Runtime',
            summaryTopSeries: 'Top series',
            summaryTopGenre: 'Top genre',
            summaryFavorites: 'Highest rated',
            summaryHighlights: 'Year highlights',
        },

        explore: {
            heading: 'In focus',
            compareWith: 'Compare with',
            none: 'None',
            inYear: (year: number) => `in ${year}`,
            metricCheckins: 'Check-ins',
            metricMovies: 'Movies',
            metricEpisodes: 'Episodes',
            metricRuntime: 'Listed runtime',
            acrossSeries: (n: number) => `across ${n} series`,
            byMonthTitle: 'Check-ins by month',
            selectMonthHint: 'Select a month to filter the list below.',
            monthSummary: (month: string, count: number, year: number, prev?: number, compare?: number) =>
                `${month} · ${count} ${count === 1 ? 'check-in' : 'check-ins'}` +
                (year > 0 ? ` in ${year}` : ' (all years)') +
                (prev !== undefined && compare ? ` vs ${prev} in ${compare}` : ''),
            showTitles: 'Show titles ↓',
            genreShiftTitle: 'Biggest genre shift',
            genreShiftBody: (genre: string, thenCount: number, base: number, compare: number, nowCount: number, total: number, year: number) =>
                `${genre} went from ${thenCount} of ${base} titles in ${compare} to ${nowCount} of ${total} in ${year}.`,
            genreShiftFoot: 'Share of titles with listed genres. Each title may have multiple genres.',
            topSeriesCardTitle: 'Most watched series',
            topSeriesCardBody: (eps: number, rt: number) =>
                `${eps} ${eps === 1 ? 'episode watched' : 'episodes watched'}${rt > 0 ? ` · ${formatRuntime(rt)}` : ''}.`,
            topSeriesCardPrev: (year: number, series: string, eps: number) =>
                `Top in ${year} · ${series} (${eps} eps)`,
            topPickCardTitle: 'Top highlight',
            topPickCardRated: (rating: number) => `You gave it ${rating}/10.`,
            topPickCardImdb: (rating: number) => `IMDb score ${rating.toFixed(1)}/10.`,
            seriesPanelTitle: 'Episodes watched by series',
            seriesPanelSummary: (seriesCount: number, epCount: number) =>
                `${seriesCount} series · ${epCount} ${epCount === 1 ? 'episode' : 'episodes'}`,
            showMoreSeries: 'Show more series',
            titlesHeading: (monthLabel: string, year: number, count: number) =>
                `${monthLabel}${year > 0 ? year : 'All years'} titles (${count})`,
            allMonths: 'All months',
            allGenres: 'All genres',
            genreAria: 'Filter by genre',
            searchPlaceholder: 'Title, series, director or genre',
            searchAria: 'Search check-ins',
            sortAria: 'Sort titles',
            sortRecent: 'Most recent',
            sortRating: 'Your rating',
            sortImdb: 'IMDb rating',
            sortRuntime: 'Longest runtime',
            sortEpisodes: 'Most episodes watched',
            emptyResults: 'No matching titles. Try a different month or search.',
            showMoreTitles: 'Show more titles',
            method: 'Years and months use the check-in date (Created) or rating date. Runtime adds the listed durations where available.',
        },

        history: {
            title: 'Your screen journey by year',
            legendMovies: 'Movies',
            legendEpisodes: 'Episodes & other',
            summary: (total: number, movies: number, episodes: number, rt: number, ratedCount: number, avgMine: number) => {
                const parts = [
                    `${total} ${total === 1 ? 'check-in' : 'check-ins'}`,
                    `${movies} ${movies === 1 ? 'movie' : 'movies'}`,
                    `${episodes} ${episodes === 1 ? 'episode' : 'episodes'}`,
                ];
                if (rt > 0) parts.push(formatRuntime(rt));
                if (ratedCount > 0) parts.push(`${ratedCount} rated (${avgMine.toFixed(1)} avg)`);
                return parts.join(' · ');
            },
            footnote: 'Pick a year to compare your check-in volume across movies and episodes.',
        },

        archive: {
            inviteTitle: 'My screen archive',
            inviteMeta: (range: string | number, count: number, pages: number) =>
                `${range} · ${count} check-ins · ${pages} A4 pages`,
            printBtn: 'Print archive / PDF',
            ariaLabel: 'Printable check-ins archive',
            allTitles: 'All titles',
            coverH1a: 'My life',
            coverH1b: 'on screen.',
            totalCheckins: 'Check-ins',
            totalYears: (n: number) => (n === 1 ? 'Year' : 'Years'),
            totalHours: 'Hours',
            totalSeries: 'Series',
            trendTitle: 'Check-ins by year',
            trendKeyTotal: 'Total check-ins',
            trendKeyMovies: 'Movies',
            trendFootnote: 'Grouped by check-in date (Created) or rating date from your export.',
            mostActive: 'Most active year',
            topPickPrefix: 'Top pick · ',
            topSeriesPrefix: 'Top series · ',
            footer: 'Personal collection',
            picksH1a: 'Top picks',
            picksH1b: 'by year.',
            picksDesc: 'Up to three highlights per year, prioritizing your highest ratings and then IMDb score.',
            yearSummary: (count: number, movies: number, episodes: number) =>
                `${count} check-ins · ${movies}M / ${episodes}E`,
        },

        studio: {
            heading: 'Poster studio',
            subtitle: 'Pick the artwork and choose which movies or series get top billing.',
            artwork: 'Artwork',
            editions: ['Sundown', 'Riviera', 'After hours'],
            openingCredit: 'Opening credit',
            creditPlaceholder: 'Your name (optional)',
            yourSelection: 'Your selection',
            favoriteAria: (i: number) => `Featured ${i}`,
            includeStats: 'Include my check-in statistics',
            resetPoster: 'Reset poster',
            savePoster: 'Save poster',
            printPdf: 'Print / PDF',
            renderError: 'Could not render. Try another print.',
            spec: '2480 × 3508 PNG · A4 at 300 ppi',
            presents: 'PRESENTS',
            defaultTop: 'A YEAR ON SCREEN',
            officialSelection: 'OFFICIAL SELECTION',
            printMovies: (n: number) => (n === 1 ? 'MOVIE' : 'MOVIES'),
            printEpisodes: (n: number) => (n === 1 ? 'EPISODE' : 'EPISODES'),
            printCheckins: (n: number) => (n === 1 ? 'CHECK-IN' : 'CHECK-INS'),
            printRuntime: 'WATCHED',
        },
    },
} as const;

export const t = messages[locale];
