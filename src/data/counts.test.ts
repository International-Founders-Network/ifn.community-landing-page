import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * THE ONLY COUNT IS "500+ people in the IFN community" (Venkat, Dec 6 2026, via
 * IFN Copy pack v2). It may appear on Home (final CTA), About, Sponsors and the
 * Sponsors meta, and nowhere else. 390+ was retired; 496 (an internal people-DB
 * figure) is never public; no other member or attendee count may be printed.
 *
 * This scans the source of every public surface: src (minus tests, generated
 * photo data and the admin-only research tables), content/ and index.html. The
 * prerender output (dist) is checked by the same rule in scripts/prerender.mjs.
 */
const ROOT = resolve(__dirname, '../..');
const SKIP = [
    /\.test\.tsx?$/,
    /src\/data\/photos\.generated\.ts$/,
    // Admin-only competitor and investor research. Counts there describe other
    // organisations, never IFN, and the page is behind admin sign in.
    /src\/data\/competitorsData\.ts$/,
    /src\/data\/vc-backlog\.json$/,
];

function walk(dir: string): string[] {
    return readdirSync(dir).flatMap((name) => {
        const path = join(dir, name);
        return statSync(path).isDirectory() ? walk(path) : [path];
    });
}

const files = [...walk(join(ROOT, 'src')), ...walk(join(ROOT, 'content')), join(ROOT, 'index.html')]
    .filter((path) => /\.(tsx?|json|md|html)$/.test(path))
    .filter((path) => !SKIP.some((pattern) => pattern.test(path)));

describe('public counts', () => {
    it('never prints 390+ or 496', () => {
        const hits = files.filter((path) => /\b390\+|(?<![\d.])496(?![\d.])/.test(readFileSync(path, 'utf8')));
        expect(hits.map((path) => relative(ROOT, path))).toEqual([]);
    });

    it('prints no "NN+" figure other than 500+', () => {
        const hits = files.flatMap((path) =>
            [...readFileSync(path, 'utf8').matchAll(/\b(\d{2,})\+/g)]
                .filter((match) => match[1] !== '500')
                .map((match) => `${relative(ROOT, path)}: ${match[0]}`),
        );
        expect(hits).toEqual([]);
    });

    it('uses 500+ only in the four approved places', () => {
        const where = files
            .filter((path) => /\b500\+/.test(readFileSync(path, 'utf8')))
            .map((path) => relative(ROOT, path))
            .sort();
        expect(where).toEqual([
            'src/components/FinalCTA.tsx',
            'src/data/seo.ts',
            'src/pages/About.tsx',
            'src/pages/Sponsors.tsx',
        ]);
    });

    it('prints no member or attendee headcount', () => {
        const pattern = /\b\d{2,}\+?\s+(members|attendees|people in the IFN community)\b/gi;
        const hits = files.flatMap((path) =>
            [...readFileSync(path, 'utf8').matchAll(pattern)]
                .filter((match) => match[0] !== '500+ people in the IFN community')
                .map((match) => `${relative(ROOT, path)}: ${match[0]}`),
        );
        expect(hits).toEqual([]);
    });
});
