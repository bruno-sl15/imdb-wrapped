import { describe, expect, test } from 'bun:test';
import { publicSiteLabel, publicSiteUrl } from '../src/share';

describe('publicSite formatting', () => {
    test('preserves subpath for GitHub Pages project sites', () => {
        const site = new URL('https://bruno-sl15.github.io/imdb-wrapped/');
        expect(publicSiteUrl(site)).toBe('https://bruno-sl15.github.io/imdb-wrapped');
        expect(publicSiteLabel(site)).toBe('bruno-sl15.github.io/imdb-wrapped');
    });

    test('omits trailing slash for root domains', () => {
        const site = new URL('https://imdb-wrapped.example.com/');
        expect(publicSiteUrl(site)).toBe('https://imdb-wrapped.example.com');
        expect(publicSiteLabel(site)).toBe('imdb-wrapped.example.com');
    });

    test('handles nested subpaths without trailing slash', () => {
        const site = new URL('https://user.github.io/apps/imdb-wrapped');
        expect(publicSiteUrl(site)).toBe('https://user.github.io/apps/imdb-wrapped');
        expect(publicSiteLabel(site)).toBe('user.github.io/apps/imdb-wrapped');
    });
});
