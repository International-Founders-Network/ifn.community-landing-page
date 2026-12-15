import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Check } from 'lucide-react';
import { Container } from '../components/Container';
import { Button } from '../components/Button';
import { ButtonLink } from '../components/ButtonLink';
import { MEMBERSHIP_PRICE_STANDARD } from '../data/membershipData';
import { LUMA_CALENDAR_URL } from '../data/socialLinks';
import { Photo } from '../components/Photo';
import {
    checkoutSessionStore,
    checkoutStatusUrl,
    resolveCheckoutSessionId,
    stripCheckoutSessionId,
} from '../lib/checkoutSession';
import { trackMemberCheckoutComplete } from '../lib/analytics';

/** The one published plan slug. Resolved server-side; see netlify/functions/checkout.ts. */
const PLAN_SLUG = 'founding-member';

const GUEST_INCLUSIONS = [
    'Free monthly meetups in Austin (confirm dates on Luma)',
    'Open workshops when a session is open to guests',
    'The public site and the blog',
] as const;

const MEMBER_INCLUSIONS = [
    'Private member channel (access after checkout)',
    'Monthly members-only call',
    'Member resources as we publish them',
    'Workshop member pricing when a session offers it',
] as const;

const FIR_INCLUSIONS = [
    'Everything in Member',
    'Priority workshop seats (before general registration)',
    'Up to 4 curated warm intros per year, each with a written ask',
    'Co-host one workshop or fireside with IFN this year',
    'Open-to-intros badge in the member channel',
] as const;

/**
 * Every tier card repeats the same header rows in the same order, so the title,
 * the price and the horizontal rule land on one Y across all three columns.
 * The min-heights reserve the tallest wrap a row reaches at that breakpoint: a
 * card whose eyebrow or title is shorter would otherwise pull its rule upward.
 */
const EYEBROW_ROW =
    'min-h-8 text-xs font-bold uppercase leading-4 tracking-[0.1em] text-muted lg:min-h-4';
const TITLE_ROW = 'mt-2 min-h-16 text-2xl font-bold leading-8 text-ink xl:min-h-8';
const PRICE_ROW =
    'mt-2 min-h-14 text-lg font-semibold leading-7 tabular-nums text-ink xl:min-h-7';
/** One line of text-sm/leading-relaxed; two below xl, where the FiR quote wraps. */
const PRICE_DETAIL_ROW =
    'mt-1 min-h-[2.875rem] text-sm leading-relaxed text-muted xl:min-h-[1.4375rem]';
const CARD_RULE = 'mt-6 border-0 border-t border-rule';
const BLURB_ROW = 'mt-6 leading-relaxed text-muted';

function InclusionList({ items }: { items: readonly string[] }) {
    return (
        <ul className="mt-6 flex flex-col gap-3">
            {items.map((line) => (
                <li key={line} className="flex gap-3 text-sm leading-relaxed text-muted">
                    <Check
                        className="mt-1 h-4 w-4 shrink-0 text-muted"
                        strokeWidth={2}
                        aria-hidden="true"
                    />
                    <span>{line}</span>
                </li>
            ))}
        </ul>
    );
}

type MembershipCheck =
    | { kind: 'checking' }
    | { kind: 'invite'; url: string }
    | { kind: 'invite-pending' }
    | { kind: 'unverified' };

const HELLO_EMAIL = 'hello@ifn.community';

function HelloLink() {
    return (
        <a href={`mailto:${HELLO_EMAIL}`} className="underline underline-offset-2">
            {HELLO_EMAIL}
        </a>
    );
}

/** The line under the receipt copy, driven by the server's checkout check. */
function MembershipNextStep({ check }: { check: MembershipCheck }) {
    switch (check.kind) {
        case 'checking':
            return <p className="mt-4 leading-relaxed text-muted">Checking your membership...</p>;
        case 'invite':
            return (
                <div className="mt-6">
                    <ButtonLink href={check.url} variant="primary" size="lg">
                        Join the private member channel
                    </ButtonLink>
                </div>
            );
        case 'invite-pending':
            return (
                <p className="mt-4 leading-relaxed text-muted">
                    Your private member channel invite is on its way. If it does not arrive, email{' '}
                    <HelloLink />.
                </p>
            );
        case 'unverified':
            return (
                <p className="mt-4 leading-relaxed text-muted">
                    If you completed payment, email <HelloLink /> and we&apos;ll confirm your
                    membership.
                </p>
            );
    }
}

export function Membership() {
    const [searchParams] = useSearchParams();
    const checkoutResult = searchParams.get('checkout');
    /**
     * From the URL on Stripe's redirect (and persisted to sessionStorage right
     * here, before the strip below runs), or from sessionStorage on a refresh
     * after it. See src/lib/checkoutSession.ts.
     */
    const sessionId = useMemo(
        () => resolveCheckoutSessionId(searchParams, checkoutSessionStore()),
        [searchParams],
    );
    const [checkoutState, setCheckoutState] = useState<'idle' | 'starting' | 'error'>('idle');
    const [membershipCheck, setMembershipCheck] = useState<MembershipCheck>({ kind: 'checking' });

    /**
     * After Stripe sends the reader back, ask the server whether the session is
     * a paid membership. `?checkout=success` alone proves nothing: anyone can
     * type it. The Slack invite link only ever arrives in this response; it is
     * not in the bundle.
     */
    useEffect(() => {
        /** Out of the address bar once read; `checkout` stays, so nothing visible changes. */
        stripCheckoutSessionId();
    }, [searchParams]);

    useEffect(() => {
        if (checkoutResult !== 'success' || !sessionId) return;
        const controller = new AbortController();

        fetch(checkoutStatusUrl(sessionId), {
            signal: controller.signal,
        })
            .then((response) => (response.ok ? response.json() : null))
            .then((data: { paid?: unknown; slackInviteUrl?: unknown } | null) => {
                if (data?.paid !== true) {
                    setMembershipCheck({ kind: 'unverified' });
                } else {
                    /* Confirmed paid by the server: one GA4 purchase per Stripe session. */
                    trackMemberCheckoutComplete(sessionId);
                    if (typeof data.slackInviteUrl === 'string' && data.slackInviteUrl) {
                        setMembershipCheck({ kind: 'invite', url: data.slackInviteUrl });
                    } else {
                        setMembershipCheck({ kind: 'invite-pending' });
                    }
                }
            })
            .catch(() => {
                if (!controller.signal.aborted) setMembershipCheck({ kind: 'unverified' });
            });

        return () => controller.abort();
    }, [checkoutResult, sessionId]);

    // With no session id there is nothing to ask the server about.
    const membership: MembershipCheck = sessionId ? membershipCheck : { kind: 'unverified' };

    /**
     * Starts Stripe Checkout. The browser sends a plan SLUG and nothing else:
     * no price, no amount, no Stripe id. The server resolves the slug through
     * its own allowlist.
     */
    async function startCheckout() {
        setCheckoutState('starting');
        try {
            const response = await fetch('/api/checkout', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ plan: PLAN_SLUG }),
            });
            const data: { url?: string } = await response.json();

            if (!response.ok || !data.url) {
                setCheckoutState('error');
                return;
            }
            // A full navigation, not a router push: Stripe Checkout is not our app.
            window.location.href = data.url;
        } catch {
            setCheckoutState('error');
        }
    }

    const checkoutLabel =
        checkoutState === 'starting' ? 'Opening checkout…' : 'Become a member';

    return (
        <div className="pt-24 pb-20">
            <section className="mb-12 bg-band py-14 lg:py-12">
                <Container>
                    <div className="flex flex-col gap-10 lg:flex-row lg:items-center lg:justify-between">
                    <div className="max-w-2xl">
                        <p className="mb-4 text-xs font-semibold uppercase tracking-[0.18em] text-muted">
                            Guest · Member · Founder in Residence
                        </p>
                        <h1 className="mb-6 text-5xl font-bold tracking-tight text-ink md:text-6xl">
                            Membership
                        </h1>
                        <p className="text-xl leading-relaxed text-muted">
                            Guest for free meetups. Member for year-round access. Founder in Residence when you want priority seats and warm intros. Application required.
                        </p>
                        {/* Copy v4 A: phones only, jumps past the intro to the three tier cards. */}
                        <a
                            href="#tiers"
                            className="mt-6 inline-flex min-h-11 items-center text-base font-semibold text-ink underline decoration-rule underline-offset-4 hover:decoration-ink focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2 focus-visible:ring-offset-paper md:hidden"
                        >
                            Compare tiers
                        </a>
                    </div>
                    {/* What the money joins: two founders at one table. Desktop LCP;
                        on phones the same frame sits after the tier cards instead,
                        so the cards stay first on a small screen. */}
                    <Photo
                        slot="gallery-nov-pair"
                        sizes="(min-width: 1280px) 480px, 38vw"
                        priority
                        only="desktop"
                        className="w-full max-w-[480px] shrink-0 lg:w-[38%]"
                    />
                    </div>
                </Container>
            </section>

            {/* Where Stripe sends the reader back to. Reports what STRIPE said,
                not what IFN's database knows yet. */}
            {checkoutResult === 'success' && (
                <Container className="mb-12">
                    <div
                        role="status"
                        className="mx-auto max-w-2xl rounded-2xl border border-rule bg-paper p-6"
                        data-clarity-mask="true"
                    >
                        <h2 className="mb-2 text-lg font-bold text-ink">Payment received</h2>
                        <p className="leading-relaxed text-muted">
                            Thank you for joining IFN. Stripe has emailed you a receipt. Details for the
                            next members-only call land in the channel when scheduled. Cancel anytime via
                            the Stripe customer portal or email hello@ifn.community.
                        </p>
                        <MembershipNextStep check={membership} />
                    </div>
                </Container>
            )}

            {checkoutResult === 'cancelled' && (
                <Container className="mb-12">
                    <div
                        role="status"
                        className="mx-auto max-w-2xl rounded-2xl border border-rule bg-paper p-6"
                    >
                        <h2 className="mb-2 text-lg font-bold text-ink">Checkout cancelled</h2>
                        <p className="leading-relaxed text-muted">
                            Nothing was charged. You are welcome to start again below, or{' '}
                            <Link to="/contact" className="underline underline-offset-2">
                                send us a message
                            </Link>{' '}
                            if you would rather arrange it with a person.
                        </p>
                    </div>
                </Container>
            )}

            {/* Purchase / tier block hidden after successful checkout so a just-paid
                member cannot start a second subscription from the same page. */}
            {checkoutResult !== 'success' && (
                <>
                    <Container className="mb-16">
                        {/* Guest | Member | FiR: exactly three tier cards. */}
                        <div id="tiers" className="grid scroll-mt-28 items-stretch gap-8 md:grid-cols-3">
                            {/* Guest */}
                            <div className="flex h-full flex-col rounded-2xl border border-rule bg-paper p-8">
                                <p className={EYEBROW_ROW} aria-hidden="true">
                                    &nbsp;
                                </p>
                                <h2 className={TITLE_ROW}>Guest</h2>
                                <p className={PRICE_ROW}>Free</p>
                                <p className={PRICE_DETAIL_ROW} aria-hidden="true">
                                    &nbsp;
                                </p>
                                <hr className={CARD_RULE} />
                                <p className={BLURB_ROW}>
                                    Meetup access. Paid tiers unlock the rest.
                                </p>
                                <InclusionList items={GUEST_INCLUSIONS} />
                                <div className="mt-auto pt-8">
                                    <ButtonLink
                                        href={LUMA_CALENDAR_URL}
                                        variant="secondary"
                                        size="lg"
                                        className="w-full"
                                    >
                                        Register on Luma
                                    </ButtonLink>
                                </div>
                            </div>

                            {/* Member (default / emphasized) */}
                            <div className="flex h-full flex-col rounded-2xl border border-ink bg-paper p-8 shadow-lg ring-1 ring-ink">
                                <p className={EYEBROW_ROW} aria-hidden="true">
                                    &nbsp;
                                </p>
                                <h2 className={TITLE_ROW}>Member</h2>
                                <p className={PRICE_ROW}>{MEMBERSHIP_PRICE_STANDARD}/year</p>
                                <p className={PRICE_DETAIL_ROW}>Plus applicable sales tax</p>
                                <hr className={CARD_RULE} />
                                <p className={BLURB_ROW}>
                                    For the weeks between meetups.
                                </p>
                                <InclusionList items={MEMBER_INCLUSIONS} />
                                <div className="mt-auto pt-8">
                                    <Button
                                        variant="primary"
                                        size="lg"
                                        className="w-full shadow-lg"
                                        onClick={startCheckout}
                                        disabled={checkoutState === 'starting'}
                                    >
                                        {checkoutLabel}
                                    </Button>
                                </div>
                            </div>

                            {/* Founder in Residence */}
                            <div
                                id="founder-in-residence"
                                className="flex h-full flex-col rounded-2xl border border-rule bg-paper p-8"
                            >
                                <p className={EYEBROW_ROW}>Limited seats · Apply</p>
                                <h2 className={TITLE_ROW}>Founder in Residence</h2>
                                <p className={PRICE_ROW}>Starting from $1,800/year</p>
                                <p className={PRICE_DETAIL_ROW}>Plus applicable sales tax</p>
                                <hr className={CARD_RULE} />
                                <p className={BLURB_ROW}>
                                    Priority workshop seats, capped warm intros, one co-host
                                    slot per year.
                                </p>
                                <InclusionList items={FIR_INCLUSIONS} />
                                <div className="mt-auto pt-8">
                                    <ButtonLink
                                        to="/contact?intent=founder-in-residence"
                                        variant="outline"
                                        size="lg"
                                        className="w-full"
                                    >
                                        Apply for Founder in Residence
                                    </ButtonLink>
                                </div>
                            </div>
                        </div>

                        {checkoutState === 'error' && (
                            <p
                                role="alert"
                                className="mx-auto mt-8 max-w-xl text-center leading-relaxed text-muted"
                            >
                                We could not open checkout just now. Please try again, or{' '}
                                <Link to="/contact" className="underline underline-offset-2">
                                    send us a message
                                </Link>{' '}
                                and a person from the IFN team will help you join.
                            </p>
                        )}

                        <p className="mx-auto mt-8 max-w-2xl text-center text-sm leading-relaxed text-muted">
                            Billed yearly through Stripe. Applicable sales tax is added at checkout. Cancel anytime.
                        </p>
                        <Photo slot="gallery-nov-pair" sizes="100vw" only="mobile" className="mt-12" />
                    </Container>

                    <Container className="mb-16">
                        <div className="mx-auto grid max-w-5xl items-start gap-8 md:grid-cols-2">
                        <div className="border border-rule bg-paper p-8">
                            <h2 className="text-xl font-bold text-ink">After you join</h2>
                            <ol className="mt-4 list-decimal space-y-2 pl-5 leading-relaxed text-muted">
                                <li>You&apos;ll get a receipt from Stripe.</li>
                                <li>We&apos;ll open your private member channel after checkout.</li>
                                <li>
                                    When the next members-only call is set, details show up in the
                                    channel.
                                </li>
                                <li>Cancel anytime in Stripe, or email hello@ifn.community.</li>
                            </ol>
                        </div>
                        {/* Between meetups is people who already know each other. */}
                        <div className="grid grid-cols-2 gap-3">
                            <Photo slot="gallery-oct-conversation" sizes="(min-width: 768px) 240px, 50vw" />
                            <Photo slot="gallery-nov-tables" sizes="(min-width: 768px) 240px, 50vw" />
                        </div>
                        </div>
                    </Container>
                </>
            )}
        </div>
    );
}
