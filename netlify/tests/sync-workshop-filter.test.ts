import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { mergeWorkshopHistory, readWorkshopHistory, toWorkshopRecords } from '../../scripts/lib/luma-records.js';
import {
    isMeetupWorkshopCopy,
    isWorkshopTitle,
    splitMeetupWorkshopCopies,
} from '../../scripts/lib/workshop-filter.js';

/**
 * The Dec 15, 2026 Sync Events run (223e4ec): Meetup.com copies of the Claude
 * SMB workshops landed in events.json, and the Dec 3 and Dec 14 workshops
 * dropped out of workshops.json.
 */

const meetup = (id: string, title: string, start_at: string) => ({
    id,
    title,
    start_at,
    location_name: 'Austin, TX',
    url: `https://www.meetup.com/international-founders-network-austin/events/${id}/`,
    cover_url: '',
    platform: 'meetup',
    raw_date: start_at,
});

const MEETUP_VOL_12 = meetup('317569077', 'Austin International Founders Meetup (Vol. 12)', '2026-12-15T18:30:00-06:00');
const MEETUP_WS_VIRTUAL = meetup(
    '317802354',
    'Claude SMB Workshop with International Founders Network - Virtual',
    '2026-12-14T18:00:00-06:00',
);
const MEETUP_WS_AUSTIN = meetup(
    '317802371',
    'Claude SMB Workshop with International Founders Network - Austin',
    '2026-12-17T14:00:00-06:00',
);

describe('Meetup.com copies of workshops', () => {
    it('recognises both copies the Dec 15 sync let into events.json', () => {
        expect(isMeetupWorkshopCopy(MEETUP_WS_VIRTUAL)).toBe(true);
        expect(isMeetupWorkshopCopy(MEETUP_WS_AUSTIN)).toBe(true);
    });

    it('leaves real meetups alone, including past ones', () => {
        for (const title of [
            'Austin International Founders Meetup (Vol. 08)',
            'Austin International Founders Meetup (Vol. 10) ',
            'Austin International Founders Meetup (Vol. 12)',
        ]) {
            expect(isMeetupWorkshopCopy(meetup('1', title, '2026-10-22T18:00:00-05:00'))).toBe(false);
        }
    });

    it('matches the word workshop, not meetup or a missing title', () => {
        expect(isWorkshopTitle('Founder Workshops in Austin')).toBe(true);
        expect(isWorkshopTitle('Austin International Founders Meetup (Vol. 12)')).toBe(false);
        expect(isWorkshopTitle(undefined)).toBe(false);
    });

    it('does not treat a Luma meetup record as a Meetup copy', () => {
        expect(isMeetupWorkshopCopy({ ...MEETUP_WS_AUSTIN, platform: 'luma' })).toBe(false);
        expect(
            isMeetupWorkshopCopy({
                id: 'evt-x',
                title: MEETUP_WS_AUSTIN.title,
                registrations: [{ platform: 'luma', url: 'https://lu.ma/x' }],
            }),
        ).toBe(false);
    });

    it('splits the Dec 15 Meetup feed into meetups and workshop copies', () => {
        const { kept, workshopCopies } = splitMeetupWorkshopCopies([
            MEETUP_VOL_12,
            MEETUP_WS_AUSTIN,
            MEETUP_WS_VIRTUAL,
        ]);
        expect(kept).toEqual([MEETUP_VOL_12]);
        expect(workshopCopies.map((e: { id: string }) => e.id)).toEqual(['317802371', '317802354']);
        expect(splitMeetupWorkshopCopies(undefined)).toEqual({ kept: [], workshopCopies: [] });
    });

    it('is applied by scripts/sync-all.js before the merge into events.json', () => {
        const source = readFileSync(resolve(__dirname, '../../scripts/sync-all.js'), 'utf8');
        const split = source.indexOf('splitMeetupWorkshopCopies(meetupData)');
        const merge = source.indexOf('[...lumaData, ...meetupData]');
        expect(split).toBeGreaterThan(-1);
        expect(merge).toBeGreaterThan(split);
    });
});

const DEC_3 = {
    id: 'evt-cgHLpg8sSDms4cH',
    slug: 'awlxti59',
    title: 'Claude SMB Workshop with International Founders Network - Austin',
    start_at: '2026-12-03T20:00:00.000Z',
    end_at: '2026-12-03T23:00:00.000Z',
};
const DEC_14 = {
    id: 'evt-T40nahAQjFiXy7R',
    slug: 'h8fd9nio',
    title: 'Claude SMB Workshop with International Founders Network - Virtual',
    start_at: '2026-12-15T00:00:00.000Z',
    end_at: '2026-12-15T02:30:00.000Z',
};
const DEC_17 = {
    id: 'evt-h19tj8hBUCMXlbz',
    slug: 'lx5nu5r6',
    title: 'Claude SMB Workshop with International Founders Network - Austin',
    start_at: '2026-12-17T20:00:00.000Z',
    end_at: '2026-12-17T23:00:00.000Z',
};

describe('workshops.json keeps past workshops', () => {
    it('keeps earlier records that Luma no longer returns, soonest first', () => {
        expect(mergeWorkshopHistory([DEC_3, DEC_14, DEC_17], [DEC_17])).toEqual([DEC_3, DEC_14, DEC_17]);
    });

    it('lets the fresh Luma record win for the same id, and adds new ones', () => {
        const moved = { ...DEC_17, start_at: '2026-12-18T20:00:00.000Z' };
        const jan = { id: 'evt-jan', slug: 'jan', title: DEC_17.title, start_at: '2027-01-14T20:00:00.000Z' };
        expect(mergeWorkshopHistory([DEC_3, DEC_17], [moved, jan])).toEqual([DEC_3, moved, jan]);
    });

    it('restores the Dec 3 and Dec 14 workshops from past Luma entries', () => {
        const host = [{ api_id: 'usr-8gxHhjHqtCy7lLP', name: 'IFN Community' }];
        const pastEntries = [DEC_14, DEC_3].map((w) => ({
            event: { api_id: w.id, url: w.slug, name: w.title, start_at: w.start_at, end_at: w.end_at },
            hosts: host,
        }));
        const otherHost = {
            event: { api_id: 'evt-other', url: 'other', name: 'Claude Code Workshop', start_at: '2026-12-05T20:00:00.000Z' },
            hosts: [{ api_id: 'usr-someone-else', name: 'IFN Community' }],
        };
        const fresh = toWorkshopRecords([...pastEntries, otherHost]);
        const merged = mergeWorkshopHistory([DEC_17], fresh);
        expect(merged.map((w: { slug: string }) => w.slug)).toEqual(['awlxti59', 'h8fd9nio', 'lx5nu5r6']);
    });

    it('treats a missing or unreadable previous file as empty', () => {
        expect(readWorkshopHistory('/nonexistent/workshops.json')).toEqual([]);
        expect(mergeWorkshopHistory(undefined, [DEC_17])).toEqual([DEC_17]);
    });

    it('is used by the workshops job, which also reads past Luma entries', () => {
        const source = readFileSync(resolve(__dirname, '../../scripts/update-events.js'), 'utf8');
        expect(source).toContain("scrapeLumaCalendar(browser, WORKSHOPS_URL, { period: 'past' })");
        expect(source).toContain('mergeWorkshopHistory(readWorkshopHistory(WORKSHOPS_FILE), toWorkshopRecords(items))');
    });
});
