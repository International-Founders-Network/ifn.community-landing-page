/**
 * Count lines for meetup lists, with correct singular and plural forms.
 *
 * Copy pack v2 (2026-12-06), blocks 1.19 (Home events preview) and 4.4
 * (/events filter count). The old templates read "Showing the next 1 meetup."
 * and "1 meetup match these filters.", which are grammar bugs.
 */

/** Home events preview status line. Zero keeps the existing empty-state line. */
export function nextMeetupsLine(n: number): string {
    if (n === 0) return 'The next date is not on the calendar yet.';
    if (n === 1) return 'The next meetup.';
    return `The next ${n} meetups.`;
}

/** /events filter result count. Zero keeps the existing plural form. */
export function filterMatchLine(n: number): string {
    if (n === 1) return '1 meetup matches these filters.';
    return `${n} meetups match these filters.`;
}
