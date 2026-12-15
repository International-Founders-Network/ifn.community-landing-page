/**
 * MEETUP.COM COPIES OF IFN WORKSHOPS STAY OUT OF events.json.
 *
 * IFN's Claude workshops live on lu.ma/claudeworkshops and are synced into
 * src/data/workshops.json. IFN also lists some of them on its Meetup.com
 * group, and scripts/sync-meetup.js picks those listings up with the
 * meetups. Before Dec 15, 2026 no workshop had been listed on Meetup, so
 * scripts/sync-all.js merged every Meetup event into events.json. On Dec 15
 * the Meetup copies of the Dec 14 (Virtual) and Dec 17 (Austin) workshops
 * went in, and the workshop showed on /events, the home page and the /events
 * Event JSON-LD. Workshops belong on /workshops only.
 *
 * A Meetup event is treated as a workshop copy when its title names a
 * workshop. Every real meetup on the group is titled "Austin International
 * Founders Meetup (Vol. NN)", and src/pages/workshops.test.tsx requires every
 * events.json title to contain "meetup". The check is on the title rather
 * than the start time, so a copy whose Meetup time differs from Luma's is
 * still caught. The known series title is "Claude SMB Workshop with
 * International Founders Network".
 *
 * Only Meetup records are checked. Luma records come from lu.ma/IFN_ATX, the
 * meetup calendar, and a Meetup copy merged into a Luma meetup by start time
 * would only add a registration link, so copies are removed before the merge.
 */

const WORKSHOP_TITLE = /\bworkshops?\b/i;

export function isWorkshopTitle(title) {
    return typeof title === 'string' && WORKSHOP_TITLE.test(title);
}

/** True for a Meetup.com record that is a copy of a workshop. */
export function isMeetupWorkshopCopy(event) {
    if (!event) return false;
    const fromMeetup =
        event.platform === 'meetup' ||
        (Array.isArray(event.registrations) &&
            event.registrations.length > 0 &&
            event.registrations.every((r) => r?.platform === 'meetup'));
    return fromMeetup && isWorkshopTitle(event.title);
}

/**
 * Splits Meetup records into the ones that belong in events.json and the
 * workshop copies that do not.
 */
export function splitMeetupWorkshopCopies(meetupEvents) {
    const kept = [];
    const workshopCopies = [];
    for (const event of Array.isArray(meetupEvents) ? meetupEvents : []) {
        (isMeetupWorkshopCopy(event) ? workshopCopies : kept).push(event);
    }
    return { kept, workshopCopies };
}
