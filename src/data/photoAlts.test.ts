import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { galleryFrames, photos } from './photos.generated';

/**
 * Venkat, Dec 6 2026 (~11:35 PM CT): no captions and no headcounts on photos.
 * Every photo alt describes what is visible with NO counts (digits or number
 * words such as "two", "eleven", "a dozen", "several dozen"), NO venue or
 * organisation names (the old and current venue, the format partner, signage
 * brands) and NO dates, months or volume numbers. "One" is allowed: it is used
 * as a pronoun ("one of them", "one on one"), not as a headcount.
 *
 * Checked on the source of truth (scripts/photos.manifest.json, every slot,
 * shipping or not) and on what ships (src/data/photos.generated.ts).
 */
const manifest = JSON.parse(
    readFileSync(resolve(__dirname, '../../scripts/photos.manifest.json'), 'utf8'),
) as { slots: { name: string; alt: string }[] };

const DIGIT = /\d/;
const COUNT_WORDS =
    /\b(two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundreds?|thousands?|dozens?|couple of|pair of|handful|score of)\b/i;
const VENUES =
    /\b(station austin|capital factory|captain america|reuneo|yani|baker botts|pab|omni|brazos|(first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth|\d+(st|nd|rd|th)) floor|floor \d+)\b/i;
const DATES =
    /\b(january|february|march|april|may|june|july|august|september|october|november|december|jan|feb|mar|apr|jun|jul|aug|sep|sept|oct|nov|dec|vol\.?|volume|tonight|yesterday)\b/i;

function problems(alt: string): string[] {
    const found: string[] = [];
    if (DIGIT.test(alt)) found.push('digit');
    const count = alt.match(COUNT_WORDS);
    if (count) found.push(`count "${count[0]}"`);
    const venue = alt.match(VENUES);
    if (venue) found.push(`name "${venue[0]}"`);
    const date = alt.match(DATES);
    if (date) found.push(`date "${date[0]}"`);
    return found;
}

describe('photo alt text: no counts, no venue names, no dates', () => {
    it('every manifest slot', () => {
        const bad = manifest.slots
            .map((slot) => ({ slot: slot.name, issues: problems(slot.alt) }))
            .filter((row) => row.issues.length > 0);
        expect(bad).toEqual([]);
    });

    it('every generated photo and gallery frame', () => {
        const alts = [
            ...Object.values(photos).map((photo) => [photo.slot, photo.alt] as const),
            ...galleryFrames.map((frame) => [frame.slot, frame.alt] as const),
        ];
        const bad = alts
            .map(([slot, alt]) => ({ slot, issues: problems(alt) }))
            .filter((row) => row.issues.length > 0);
        expect(bad).toEqual([]);
    });

    it('the detector itself catches the banned shapes', () => {
        expect(problems('About a dozen attendees')).toContain('count "dozen"');
        expect(problems('Eleven attendees standing')).toContain('count "Eleven"');
        expect(problems('in front of the Capital Factory logo')).toContain('name "Capital Factory"');
        expect(problems('Group photo at Vol. 10, November 2026')).toEqual(
            expect.arrayContaining(['digit', 'date "Vol"']),
        );
        expect(problems('the Captain America Room, eighth floor')).toContain('name "Captain America"');
        expect(problems('Attendees talking one on one across a round table.')).toEqual([]);
        expect(problems('empty chairs across the polished floor and one person')).toEqual([]);
    });
});
