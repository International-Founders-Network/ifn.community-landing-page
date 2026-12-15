import { describe, expect, it } from 'vitest';
import { filterMatchLine, nextMeetupsLine } from './meetupCountCopy';

describe('nextMeetupsLine', () => {
    it('keeps the empty-state line for 0', () => {
        expect(nextMeetupsLine(0)).toBe('The next date is not on the calendar yet.');
    });
    it('uses the singular for 1', () => {
        expect(nextMeetupsLine(1)).toBe('The next meetup.');
    });
    it('uses the plural with the count for 2', () => {
        expect(nextMeetupsLine(2)).toBe('The next 2 meetups.');
    });
    it('uses the plural with the count for 10', () => {
        expect(nextMeetupsLine(10)).toBe('The next 10 meetups.');
    });
});

describe('filterMatchLine', () => {
    it('keeps the plural form for 0', () => {
        expect(filterMatchLine(0)).toBe('0 meetups match these filters.');
    });
    it('uses the singular verb for 1', () => {
        expect(filterMatchLine(1)).toBe('1 meetup matches these filters.');
    });
    it('uses the plural for 2', () => {
        expect(filterMatchLine(2)).toBe('2 meetups match these filters.');
    });
    it('uses the plural for 10', () => {
        expect(filterMatchLine(10)).toBe('10 meetups match these filters.');
    });
});
