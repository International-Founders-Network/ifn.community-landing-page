import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { load } from 'cheerio';
import { DEFAULT_OG_IMAGE, ROUTE_SEO } from './seo';

/**
 * index.html carries the fallback <head> for any URL that has no prerendered
 * file (the six placeholder routes, /admin, the 404 shell). It must say what the
 * home page says: IFN Copy v3 (b) set it to the v2 home meta, and drift here is
 * invisible on the prerendered routes, so nothing else would catch it.
 */
const $ = load(readFileSync(resolve(__dirname, '../../index.html'), 'utf8'));
const home = ROUTE_SEO['/'];

describe('index.html fallback meta matches the home route in seo.ts', () => {
    it('title, og:title and twitter:title', () => {
        expect($('title').text()).toBe(home.title);
        expect($('meta[property="og:title"]').attr('content')).toBe(home.title);
        expect($('meta[name="twitter:title"]').attr('content')).toBe(home.title);
    });

    it('description, og:description and twitter:description', () => {
        expect($('meta[name="description"]').attr('content')).toBe(home.description);
        expect($('meta[property="og:description"]').attr('content')).toBe(home.description);
        expect($('meta[name="twitter:description"]').attr('content')).toBe(home.description);
    });

    it('og:image and twitter:image use the default share image', () => {
        expect($('meta[property="og:image"]').attr('content')).toBe(DEFAULT_OG_IMAGE);
        expect($('meta[name="twitter:image"]').attr('content')).toBe(DEFAULT_OG_IMAGE);
    });
});
