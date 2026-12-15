import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * GA4 conversion events (2026-12-15).
 *
 * join_submit already fired when JoinModal reaches its success step, so it is
 * only pinned here. The member checkout completion is new: a GA4 `purchase`
 * sent once per paid Stripe Checkout Session.
 *
 * Node environment, so window and sessionStorage are stubbed by hand, as in
 * clarity.test.ts.
 */

type FakeWindow = { dataLayer?: unknown[]; sessionStorage?: unknown };

let fakeWindow: FakeWindow;
let session: Record<string, string>;

function stubSessionStorage(throws = false) {
    session = {};
    fakeWindow.sessionStorage = {
        getItem: (k: string) => {
            if (throws) throw new Error('blocked');
            return session[k] ?? null;
        },
        setItem: (k: string, v: string) => {
            if (throws) throw new Error('blocked');
            session[k] = v;
        },
    };
}

async function loadAnalytics(ga4Id: string) {
    vi.stubEnv('VITE_GA4_MEASUREMENT_ID', ga4Id);
    vi.stubEnv('VITE_CLARITY_PROJECT_ID', '');
    vi.resetModules();
    return import('./analytics');
}

/** dataLayer holds `arguments` objects; read them as arrays. */
const events = () =>
    (fakeWindow.dataLayer ?? [])
        .map((entry) => Array.from(entry as ArrayLike<unknown>))
        .filter((entry) => entry[0] === 'event');

const source = (file: string) => readFileSync(resolve(__dirname, file), 'utf8');

beforeEach(() => {
    fakeWindow = {};
    stubSessionStorage();
    vi.stubGlobal('window', fakeWindow);
});

afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
});

describe('join_submit', () => {
    it('is sent as a GA4 event named join_submit', async () => {
        const { trackEvent } = await loadAnalytics('G-TESTONLY');
        trackEvent('join_submit');
        expect(events()).toEqual([['event', 'join_submit', {}]]);
    });

    it('fires in JoinModal only after the join form succeeds', () => {
        const modal = source('../components/JoinModal.tsx');
        const success = modal.indexOf("setStep('success')");
        const track = modal.indexOf("trackEvent('join_submit')");
        expect(success).toBeGreaterThan(-1);
        expect(track).toBeGreaterThan(success);
        expect(modal.match(/trackEvent\('join_submit'\)/g)).toHaveLength(1);
    });
});

describe('member checkout completion', () => {
    it('sends one purchase event with no session id or other parameters', async () => {
        const { trackMemberCheckoutComplete } = await loadAnalytics('G-TESTONLY');
        expect(trackMemberCheckoutComplete('cs_test_a')).toBe(true);
        expect(events()).toEqual([['event', 'purchase', {}]]);
        expect(JSON.stringify(fakeWindow.dataLayer?.map((e) => Array.from(e as ArrayLike<unknown>)))).not.toContain(
            'cs_test_a',
        );
    });

    it('dedupes the same Stripe session id, including after a reload', async () => {
        const first = await loadAnalytics('G-TESTONLY');
        expect(first.trackMemberCheckoutComplete('cs_test_a')).toBe(true);
        expect(first.trackMemberCheckoutComplete('cs_test_a')).toBe(false);

        // A refresh re-evaluates the module; sessionStorage still remembers.
        const reloaded = await loadAnalytics('G-TESTONLY');
        expect(reloaded.trackMemberCheckoutComplete('cs_test_a')).toBe(false);
        expect(events()).toEqual([['event', 'purchase', {}]]);

        expect(reloaded.trackMemberCheckoutComplete('cs_test_b')).toBe(true);
        expect(events()).toHaveLength(2);
    });

    it('still dedupes within the page load when sessionStorage throws', async () => {
        stubSessionStorage(true);
        const { trackMemberCheckoutComplete } = await loadAnalytics('G-TESTONLY');
        expect(trackMemberCheckoutComplete('cs_test_a')).toBe(true);
        expect(trackMemberCheckoutComplete('cs_test_a')).toBe(false);
        expect(events()).toHaveLength(1);
    });

    it('sends nothing when GA4 is not configured', async () => {
        const { trackMemberCheckoutComplete } = await loadAnalytics('');
        expect(trackMemberCheckoutComplete('cs_test_a')).toBe(false);
        expect(events()).toHaveLength(0);
    });

    it('is called on /membership only after the server confirms the session is paid', () => {
        const page = source('../pages/Membership.tsx');
        const paidCheck = page.indexOf('if (data?.paid !== true)');
        const call = page.indexOf('trackMemberCheckoutComplete(sessionId)');
        expect(paidCheck).toBeGreaterThan(-1);
        expect(call).toBeGreaterThan(paidCheck);
        expect(page.match(/trackMemberCheckoutComplete\(/g)).toHaveLength(1);
    });
});
