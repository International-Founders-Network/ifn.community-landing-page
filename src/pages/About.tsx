import { Link, useOutletContext } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Container } from '../components/Container';
import { Button } from '../components/Button';
import { ButtonLink } from '../components/ButtonLink';
import { Emphasis } from '../components/Emphasis';
import { LUMA_CALENDAR_URL } from '../data/socialLinks';
import { Photo } from '../components/Photo';


export function About() {
    const { openJoinModal } = useOutletContext<{ openJoinModal: () => void }>();

    // Every fact below is checkable: the venue, the format partner, the cadence,
    // and the cost. See PRODUCT.md "Evidence on Hand" before adding to this list.
    //
    // The two partners are described rather than named, because the founder's
    // rule keeps those names on the three partner surfaces only (the home
    // PartnersStrip, /partners, partnersData.ts). Every row in this panel is
    // meant to be checkable, so describing the venue instead of naming it can
    // only be done by pointing at where the fact IS printed: `EventCard.tsx`
    // renders `event.location_name` on /events and `EventsPreview` prints the
    // same string on the home page, and that string carries the street address.
    // The "Where" row below says so, so the row stays checkable.
    //
    // The row says "the address is on every event listing" and deliberately not
    // "the full address". `EventCard.tsx:214` renders that string inside a
    // `line-clamp-1` with no `title`, so in a narrow metadata column it can be
    // shown clipped, and a promise of the FULL address would be a claim this
    // file has not measured. "Every" holds because all ten rows in the current
    // feed carry `location_name`, not by construction: the render is guarded by
    // `{event.location_name && ...}`.
    const facts = [
        {
            label: 'Where',
            value: 'Downtown Austin',
            detail: 'At our venue partner. The address is on every event listing.',
        },
        {
            label: 'How often',
            value: 'Once a month',
            detail: 'Every month since January 2026. Dates are on Luma.',
        },
        {
            label: 'What happens',
            value: 'One-to-one introductions',
            detail: 'Our format partner pairs you for short talks, so you meet a few people.',
        },
        {
            label: 'What it costs',
            value: 'Free',
            detail: 'Register on Luma. Membership is optional.',
        },
    ];

    const values = [
        {
            title: 'Austin first',
            description:
                'The meetup is in Austin. Founders from other cities and countries are welcome.',
        },
        {
            title: 'One meetup a month',
            description:
                'One date a month, in person. It has happened every month since January 2026.',
        },
        {
            title: 'Answers from founders who did it',
            description:
                'Visa status, a U.S. bank account, company setup, hiring abroad. Founders who have done it share what worked.',
        },
        {
            title: 'No equity, no selection',
            description:
                'You keep all of your company. Nobody screens you to come. Membership is a flat yearly fee, and it is optional.',
        },
    ];

    return (
        <div className="pt-24 pb-20">
            {/* Hero */}
            <section className="bg-band py-24 mb-24">
                <Container className="relative z-10">
                    <div className="max-w-3xl">
                        <h1 className="text-5xl md:text-6xl font-bold text-ink mb-6 tracking-tight">
                            Built in <Emphasis>Austin</Emphasis>, for founders who came from somewhere else
                        </h1>
                        <p className="text-xl text-muted leading-relaxed">
                            IFN is a network for people building a company in a country they did not grow up
                            in. We meet free in Austin every month, and have since January 2026.
                        </p>
                    </div>
                </Container>
            </section>

            {/* Why IFN exists + what a meetup is */}
            <Container className="mb-32">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-20 items-start">
                    <div>
                        <h2 className="text-3xl font-bold text-ink mb-6 tracking-tight">Why IFN exists</h2>
                        <p className="text-lg text-muted mb-4 leading-relaxed">
                            Founders who move to Austin hit the same wall. A legal system you did not grow up in. A
                            visa that limits what you can do. A bank that asks for papers you have never seen. A
                            network you have to rebuild from zero.
                        </p>
                        <p className="text-lg text-muted mb-4 leading-relaxed">
                            General startup meetups are friendly, but they skip all of that. Accelerators cover it,
                            but they take equity, choose who gets in, and run on one fixed cycle a year.
                        </p>
                        <p className="text-lg text-muted mb-4 leading-relaxed">
                            IFN has one free meetup a month, open to anyone, plus an optional{' '}
                            <Link
                                to="/membership"
                                className="font-semibold text-ink underline underline-offset-4 decoration-rule hover:decoration-ink transition-colors rounded-sm focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2 focus-visible:ring-offset-paper"
                            >
                                yearly membership
                            </Link>{' '}
                            for the weeks between meetups.
                        </p>
                        <p className="text-lg text-muted leading-relaxed">
                            500+ people in the IFN community.
                        </p>
                    </div>

                    <div className="bg-band border border-rule rounded-2xl p-8 sm:p-10">
                        <h3 className="text-xl font-bold text-ink mb-8">What a meetup is</h3>
                        <dl className="divide-y divide-rule">
                            {facts.map((fact) => (
                                <div key={fact.label} className="py-5 first:pt-0 last:pb-0">
                                    <dt className="text-xs font-bold uppercase tracking-[0.1em] text-muted mb-2">
                                        {fact.label}
                                    </dt>
                                    <dd>
                                        <span className="block text-lg font-bold text-ink mb-1">{fact.value}</span>
                                        <span className="block text-muted leading-relaxed">{fact.detail}</span>
                                    </dd>
                                </div>
                            ))}
                        </dl>
                        <a
                            href={LUMA_CALENDAR_URL}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex min-h-11 items-center mt-8 text-base font-bold text-ink underline underline-offset-4 decoration-rule hover:decoration-ink transition-colors rounded-sm focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2 focus-visible:ring-offset-paper"
                        >
                            See the next meetup on Luma
                            <span aria-hidden="true" className="ml-1">&rarr;</span>
                            <span className="sr-only"> (opens in a new tab)</span>
                        </a>
                    </div>
                </div>
            </Container>

            {/* Where it started: an early circle of founders, the April 2026 floor.
                Placed after "Why IFN exists" as the origin, not as the lead. */}
            <Container className="mb-32">
                <Photo
                    slot="gallery-apr-seated"
                    sizes="(min-width: 1280px) 1024px, calc(100vw - 2rem)"
                    className="mx-auto max-w-5xl"
                />
            </Container>

            {/* How we work: a flat recessed band (DESIGN.md: no gradients, no blur). */}
            <section className="bg-band py-32 mb-32">

                <Container>
                    <div className="text-center mb-20">
                        <h2 className="text-4xl font-bold text-ink tracking-tight">How we work</h2>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-4xl mx-auto">
                        {values.map((v, i) => (
                            <motion.div
                                key={v.title}
                                initial={{ opacity: 0, y: 20 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                transition={{ delay: i * 0.1 }}
                                viewport={{ once: true }}
                                className="bg-paper border border-rule p-8 rounded-2xl hover:border-edge transition-colors"
                            >
                                <h3 className="text-xl font-bold text-ink mb-4">{v.title}</h3>
                                <p className="text-muted leading-relaxed">{v.description}</p>
                            </motion.div>
                        ))}
                    </div>
                </Container>
            </section>

            {/* Closing. The community as it is now (September group, chosen over the
                November group because that frame centres the old venue wall sign),
                then the two actions. */}
            <Container className="text-center">
                <Photo
                    slot="gallery-sep-group"
                    sizes="(min-width: 1280px) 1024px, calc(100vw - 2rem)"
                    className="mx-auto mb-20 max-w-5xl"
                />
                <div className="max-w-2xl mx-auto">
                    <h2 className="text-3xl font-bold text-ink mb-6 tracking-tight">Come to the next meetup</h2>
                    <p className="text-lg text-muted mb-10 leading-relaxed">
                        Spend one evening at a meetup and decide. It is free, and nobody screens you.
                    </p>
                    <div className="flex flex-col sm:flex-row gap-4 justify-center">
                        <ButtonLink href={LUMA_CALENDAR_URL} external size="lg">
                            Register on Luma
                        </ButtonLink>
                        <ButtonLink to="/membership" variant="outline" size="lg">
                            Become a member
                        </ButtonLink>
                    </div>
                    <p className="mt-8 text-sm text-muted">
                        Questions?{' '}
                        <a href="mailto:hello@ifn.community" className="underline underline-offset-2">
                            hello@ifn.community
                        </a>
                    </p>
                    <p className="mt-4">
                        <Button variant="ghost" size="sm" onClick={openJoinModal}>
                            Join the community
                        </Button>
                    </p>
                </div>
            </Container>
        </div>
    );
}
