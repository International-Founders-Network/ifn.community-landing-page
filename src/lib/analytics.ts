/**
 * GOOGLE ANALYTICS 4.
 *
 * The site had no measurement of any kind: no vendor tag anywhere in the
 * bundle, Netlify Analytics not enabled on the account, and the only thing
 * resembling an event log was two `console.log` calls writing visitor email
 * addresses into ephemeral Netlify function logs. The question "how many people
 * visited, and how many of them joined" had no answer.
 *
 * Google Search Console, by contrast, IS already verified — via a DNS TXT
 * record on the apex (`google-site-verification=90MHOrfuYTGyBMQxF68DP-…`), not
 * via anything in this repo, which is why no file here mentions it. GSC covers
 * how people ARRIVE from search; GA4 covers what they do once they are here.
 * The two are complementary and linking them in the GA4 admin is worth doing.
 *
 * DESIGN CONSTRAINTS THIS FILE HONOURS:
 *
 *   1. NO TAG WITHOUT CONSENT. GA4 writes first-party cookies, so it loads
 *      behind Google Consent Mode v2 with storage denied by default. Until a
 *      visitor accepts, GA4 sends cookieless pings: aggregate counts still
 *      arrive, no identifier is stored, and no consent banner is required for
 *      that state to be lawful. Accepting upgrades the same session in place.
 *
 *   2. NO TAG WITHOUT AN ID. If VITE_GA4_MEASUREMENT_ID is unset the whole
 *      module is inert — no script injected, no globals touched, every export a
 *      no-op. That keeps local dev and preview deploys out of the production
 *      property without anybody having to remember to disable anything.
 *
 *   3. MANUAL PAGEVIEWS. `send_page_view: false` is set at config time. GA4's
 *      automatic pageview fires once, on script load, and never again — in a
 *      single-page app that means one recorded pageview per SESSION, with every
 *      subsequent route change attributed to the landing URL. Pageviews are
 *      sent explicitly from src/components/Head.tsx instead, after the title
 *      has been updated for the new route.
 */

import {
    grantClarity,
    initClarity,
    isClarityConfigured,
    revokeClarity,
    syncClarityRoute,
} from './clarity';
import { redactSensitivePath } from './sensitiveUrl';

const MEASUREMENT_ID = import.meta.env.VITE_GA4_MEASUREMENT_ID as
    | string
    | undefined;

/**
 * `gtag.js` communicates through two globals it expects to already exist.
 * Declaring them is not optional here: tsconfig.app.json sets `strict: true`
 * and CI runs `tsc -b`, so touching `window.gtag` without this fails the build
 * with TS2339. src/pages/Admin.tsx already establishes this pattern for the
 * Google Identity library, which also proves `declare global` survives the
 * `erasableSyntaxOnly` setting in this project's tsconfig.
 */
declare global {
    interface Window {
        /**
         * Entries are `IArguments`, not arrays — see the note on gtag() below.
         * Typed loosely because gtag.js also pushes its own internal objects.
         */
        dataLayer?: unknown[];
        gtag?: (...args: unknown[]) => void;
    }
}

const CONSENT_STORAGE_KEY = 'ifn-analytics-consent';

export type ConsentChoice = 'granted' | 'denied';

/**
 * Whether any analytics is configured at all, and therefore whether the consent
 * banner has anything to ask about. Clarity counts on its own: a build with only
 * VITE_CLARITY_PROJECT_ID set still needs the banner, or Clarity could never be
 * granted.
 */
export const isAnalyticsEnabled = Boolean(MEASUREMENT_ID) || isClarityConfigured;

/**
 * The visitor's stored choice, or null if they have not made one.
 * Wrapped because Safari in private browsing throws on localStorage access
 * rather than returning null — the same reason the theme bootstrap in
 * index.html is wrapped.
 */
export function storedConsent(): ConsentChoice | null {
    try {
        const value = localStorage.getItem(CONSENT_STORAGE_KEY);
        return value === 'granted' || value === 'denied' ? value : null;
    } catch {
        return null;
    }
}

function persistConsent(choice: ConsentChoice) {
    try {
        localStorage.setItem(CONSENT_STORAGE_KEY, choice);
    } catch {
        /* Storage unavailable. The choice holds for this page view only. */
    }
}

/**
 * THIS MUST PUSH `arguments`, NOT AN ARRAY, AND IT MUST BE A `function`.
 *
 * gtag.js does not read dataLayer entries generically. It inspects each entry
 * as an `arguments` object — an array-LIKE with numeric keys and a `length`,
 * whose prototype is Object, not Array. A genuine Array is silently skipped:
 * no error, no warning, no network request.
 *
 * The first version of this file used rest parameters and pushed `args`, which
 * is a real Array. The result was a tag that looked completely healthy and
 * transmitted nothing. gtag.js loaded, the consent banner worked, the dataLayer
 * filled up with plausible-looking `['config', 'G-…']` and `['event',
 * 'page_view', {…}]` entries — and every single one was ignored, so the
 * measurement ID was never configured and not one hit was ever sent. Verified
 * against production in a real browser: gtag.js fetched, zero requests to
 * /g/collect, on load and after consent and across a route change.
 *
 * That failure mode is the reason for the length of this comment. It cannot be
 * caught by typechecking (both shapes satisfy `unknown[]`-ish uses), it cannot
 * be caught by linting, and it cannot be caught by looking at the page source,
 * the built bundle, or the dataLayer's apparent contents. It looks right
 * everywhere except the one place that matters.
 *
 * An arrow function cannot be used here: arrow functions have no `arguments`
 * binding of their own. `prefer-rest-params` is disabled for exactly one line,
 * because the rest-parameter form it wants is the bug.
 */
// eslint-disable-next-line @typescript-eslint/no-unused-vars
function gtag(..._args: unknown[]) {
    window.dataLayer = window.dataLayer || [];
    /**
     * `_args` exists ONLY to give this function a call signature TypeScript can
     * check; it is deliberately not the thing that gets pushed. A non-arrow
     * function keeps its own `arguments` binding even when it also declares
     * rest parameters, so this pushes the array-LIKE object gtag.js requires
     * while callers still get argument checking. Pushing `_args` instead would
     * compile, lint and run — and transmit nothing.
     */
    // eslint-disable-next-line prefer-rest-params
    window.dataLayer.push(arguments);
}

let initialised = false;

/**
 * Queue the consent defaults and the config command now; fetch gtag.js after
 * load. Safe to call more than once; only the first call does anything.
 *
 * Called from src/main.tsx before the app mounts, so that the consent defaults
 * are registered before any event can be queued. See the long note by the
 * injection below for why the script itself is allowed to arrive later.
 */
export function initAnalytics() {
    /** Clarity is gated on the stored choice alone, independent of GA4's id. */
    initClarity(storedConsent() === 'granted');

    if (!MEASUREMENT_ID || initialised) return;
    if (typeof window === 'undefined' || typeof document === 'undefined') return;

    /**
     * Never measure the prerender. scripts/prerender.mjs drives a real Chrome
     * over the built site, so without this guard every production build would
     * fire a pageview for all eleven routes from a data-centre IP and pollute
     * the property with phantom traffic on every deploy.
     */
    if (navigator.webdriver) return;

    initialised = true;

    const consent = storedConsent();

    /**
     * Consent Mode v2 defaults, set BEFORE the config command and before the
     * script tag, which is the order Google's documentation requires — defaults
     * registered after the first config are not applied retroactively.
     *
     * `ad_storage`, `ad_user_data` and `ad_personalization` are denied
     * unconditionally and are never upgraded, because this site runs no ads and
     * has no reason to build advertising profiles of its visitors. Only
     * `analytics_storage` is subject to the visitor's choice.
     */
    gtag('consent', 'default', {
        ad_storage: 'denied',
        ad_user_data: 'denied',
        ad_personalization: 'denied',
        analytics_storage: consent === 'granted' ? 'granted' : 'denied',
        wait_for_update: 500,
    });

    gtag('js', new Date());
    gtag('config', MEASUREMENT_ID, {
        send_page_view: false,
        /** Truncate the referrer and drop the query from the reported page path's
         *  sensitive parts is not needed here, but IP anonymisation is implicit
         *  in GA4 and stated for the reader's benefit rather than configured. */
        anonymize_ip: true,
    });

    /**
     * THE TAG IS INJECTED AFTER LOAD, NOT NOW, AND THE ORDER ABOVE IS WHY THAT
     * IS SAFE.
     *
     * gtag.js is by a wide margin the heaviest thing this page fetches: 172 kB
     * over the wire, 511 kB decoded, roughly a third of the site's entire
     * transfer weight. Injected during app init it lands squarely inside the
     * LCP window, and on Lighthouse's simulated mobile link (1.6 Mbps ~ 200
     * kB/s) 172 kB of contention is about 860 ms of bandwidth the hero image is
     * not getting. Measured: injecting it here cost ~1.1 s of simulated LCP.
     *
     * Deferring the SCRIPT does not defer the MEASUREMENT, and the distinction
     * is the whole reason this is safe. `dataLayer` is an ordinary array until
     * gtag.js arrives and drains it IN PUSH ORDER. Every command above has
     * already been pushed synchronously, so when the tag finally loads it reads
     * `consent default` first, then `js`, then `config` — exactly the order
     * Google's Consent Mode v2 documentation requires, which is an order-in-the-
     * queue requirement, not a wall-clock one. Pageviews and conversions pushed
     * by Head.tsx or trackEvent() in the meantime simply queue behind them and
     * are transmitted on arrival. `wait_for_update: 500` above is likewise a
     * timer gtag.js starts when it processes the consent command, so it is
     * unaffected by when that processing happens.
     *
     * DO NOT change this to fire on first interaction. It looks like a further
     * improvement and it silently deletes the measurement of every bounced
     * session — the sessions a marketing site most needs to count. `load` plus
     * one idle callback keeps every visitor who stays long enough for the page
     * to finish painting, which is all of them.
     *
     * The `requestIdleCallback` timeout is not optional: without it a page that
     * never goes idle (an open animation, a busy tab in the background) would
     * never fire the callback at all. Safari has no requestIdleCallback, hence
     * the setTimeout fallback rather than an optional-call that silently does
     * nothing there.
     */
    const injectTag = () => {
        const script = document.createElement('script');
        script.async = true;
        script.src = `https://www.googletagmanager.com/gtag/js?id=${MEASUREMENT_ID}`;
        document.head.appendChild(script);
    };

    const whenIdle = () => {
        if (typeof window.requestIdleCallback === 'function') {
            window.requestIdleCallback(injectTag, { timeout: 2000 });
        } else {
            window.setTimeout(injectTag, 1000);
        }
    };

    if (document.readyState === 'complete') {
        whenIdle();
    } else {
        window.addEventListener('load', whenIdle, { once: true });
    }
}

/**
 * Record the visitor's decision and update the live GA4 instance in place.
 * No page reload is needed: Consent Mode is designed to be updated mid-session.
 */
export function setConsent(choice: ConsentChoice) {
    persistConsent(choice);
    if (choice === 'granted') grantClarity();
    else revokeClarity();
    if (!MEASUREMENT_ID) return;
    gtag('consent', 'update', {
        analytics_storage: choice === 'granted' ? 'granted' : 'denied',
    });
}

/**
 * A single-page-app pageview.
 *
 * `path` must already include the query string, so that UTM parameters reach
 * GA4 — campaign attribution is derived from them, and dropping them makes
 * every campaign IFN ever runs look like direct traffic.
 */
export function trackPageview(path: string, title: string) {
    /**
     * Clarity gets the UNREDACTED path: it is the one that has to see a
     * sensitive parameter in order to latch itself off. See clarity.ts.
     */
    syncClarityRoute(path);
    if (!MEASUREMENT_ID) return;
    /**
     * GA4 gets the path with sensitive parameters removed (Stripe's
     * session_id above all; see sensitiveUrl.ts). Head.tsx sends the router's
     * search verbatim, and the very first pageview on the Stripe return page
     * fires before Membership.tsx has stripped session_id from the address
     * bar, so redacting here is what keeps it out of GA4. UTM parameters are
     * not on the list and pass through untouched.
     */
    const safePath = redactSensitivePath(path);
    gtag('event', 'page_view', {
        page_path: safePath,
        page_location: `${window.location.origin}${safePath}`,
        page_title: title,
    });
}

/**
 * The conversions worth counting.
 *
 * Named as a closed union rather than accepting free strings, because GA4's
 * reporting is only as good as the consistency of its event names and a typo
 * produces a silently separate event that nobody notices for a quarter.
 *
 * These correspond to the four success states the app already reaches and has
 * never reported:
 *   join_submit     — JoinModal reaches step 'success'
 *   contact_submit  — Contact form sets isSuccess
 *   event_signup    — Events page sets status 'success'
 *   membership_intent — the /membership call to action is followed
 *   luma_click      — an outbound click to the Luma calendar, the real
 *                     top-of-funnel action the site cannot otherwise see
 */
export type ConversionEvent =
    | 'join_submit'
    | 'contact_submit'
    | 'event_signup'
    | 'membership_intent'
    | 'luma_click';

export function trackEvent(
    name: ConversionEvent,
    params: Record<string, string | number | boolean> = {},
) {
    if (!MEASUREMENT_ID) return;
    gtag('event', name, params);
}

/**
 * MEMBER CHECKOUT COMPLETION.
 *
 * GA4's standard `purchase` event, sent once the server has confirmed that the
 * Stripe Checkout Session the reader came back from is a paid membership
 * (`paid: true` from /api/checkout-status). `?checkout=success` alone proves
 * nothing, so the page never reports on the URL by itself.
 *
 * `purchase` rather than a new name because GA4 already counts `purchase` as a
 * key event on the IFN property, so no admin change is needed for it to count.
 *
 * NO SESSION ID, AMOUNT OR EMAIL IS SENT. The Stripe session id is kept out of
 * analytics URLs on purpose (src/lib/sensitiveUrl.ts), so it is not passed as
 * `transaction_id` either. It is used only as a local dedupe key.
 *
 * DEDUPE PER SESSION ID. A refresh of the return page reads the same id back
 * from sessionStorage and asks the server again, which would count the same
 * payment twice. The ids already reported are remembered in sessionStorage
 * (tab scoped, like the id itself). Where storage is unavailable the in-memory
 * set still stops repeats within the page load.
 */
const CHECKOUT_REPORTED_KEY = 'ifn-ga4-checkout-reported';
const reportedCheckouts = new Set<string>();

function checkoutAlreadyReported(sessionId: string): boolean {
    if (reportedCheckouts.has(sessionId)) return true;
    try {
        const raw = window.sessionStorage.getItem(CHECKOUT_REPORTED_KEY);
        const ids: unknown = raw ? JSON.parse(raw) : [];
        return Array.isArray(ids) && ids.includes(sessionId);
    } catch {
        return false;
    }
}

function rememberCheckoutReported(sessionId: string) {
    reportedCheckouts.add(sessionId);
    try {
        const raw = window.sessionStorage.getItem(CHECKOUT_REPORTED_KEY);
        const ids: unknown = raw ? JSON.parse(raw) : [];
        const next = Array.isArray(ids) ? ids.filter((id) => typeof id === 'string') : [];
        if (!next.includes(sessionId)) next.push(sessionId);
        window.sessionStorage.setItem(CHECKOUT_REPORTED_KEY, JSON.stringify(next));
    } catch {
        /* Storage unavailable. The in-memory set still dedupes this page load. */
    }
}

/**
 * Report one confirmed, paid membership checkout. Returns true only when the
 * event was sent, so callers and tests can tell a send from a dedupe.
 */
export function trackMemberCheckoutComplete(sessionId: string): boolean {
    if (!MEASUREMENT_ID || !sessionId) return false;
    if (checkoutAlreadyReported(sessionId)) return false;
    rememberCheckoutReported(sessionId);
    gtag('event', 'purchase', {});
    return true;
}
