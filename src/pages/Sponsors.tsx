import { Container } from '../components/Container';
import { ButtonLink } from '../components/ButtonLink';
import { Emphasis } from '../components/Emphasis';
import { Link } from 'react-router-dom';
import { Photo } from '../components/Photo';

/**
 * /sponsors: category sponsorship with starting-at floors (Venkat Q2).
 * Full SKU / Signal / Content / multi-event options deck-only.
 */
const DELIVERABLES = [
    {
        title: 'Logo on the meetup listing',
        detail: 'Your logo on the Luma and Meetup page for each covered meetup.',
    },
    {
        title: 'Host shoutout in the room',
        detail: 'A short mention from the host, in the room.',
    },
    {
        title: 'Thank-you email mention',
        detail: 'Logo or one-liner in the post-meetup note to attendees who opted in.',
    },
    {
        title: 'Member-channel mention when live',
        detail: 'A factual listing in the member channel when that surface is live. Never framed as IFN advice.',
    },
    {
        title: 'Table or booth (higher packages)',
        detail: 'Physical presence at a covered meetup when the package includes it.',
    },
    {
        title: 'Optional short founder Q&A',
        detail: 'A 5-minute teaching slot at a relevant meetup. No pitch deck.',
    },
] as const;

const PACKAGES = [
    {
        name: 'Event',
        price: 'Starting from $1,000',
        summary:
            'One meetup. Logo on the listing, a host shoutout, and time in the room with founders who have the problem you solve.',
    },
    {
        name: 'Workshop',
        price: 'Starting from $2,000',
        summary:
            'Your name on a workshop founders signed up to learn from.',
    },
    {
        name: 'Category Exclusive',
        price: 'Starting from $3,500',
        summary:
            'Be the only sponsor in your category at our Austin meetups for a set window. Housing and immigration start from $4,500.',
    },
    {
        name: 'Title / annual',
        price: 'Starting from $12,000/yr',
        summary:
            'The title sponsor for a full year, across the season.',
    },
] as const;

export function Sponsors() {
    return (
        <div className="pt-24 pb-20">
            <section className="mb-16 bg-band py-20 lg:py-14">
                <Container>
                    <div className="flex flex-col gap-10 lg:flex-row lg:items-center lg:justify-between">
                    <div className="max-w-2xl">
                        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted">
                            Sponsorship
                        </p>
                        <h1 className="mt-4 text-5xl font-bold tracking-tight text-ink md:text-6xl">
                            Put your brand in a room that already has the{' '}
                            <Emphasis>problem you solve</Emphasis>
                        </h1>
                        <p className="mt-6 text-xl leading-relaxed text-muted">
                            Reach international and immigrant founders in Austin at IFN meetups and
                            workshops. Sponsorship is paid. Packages and starting prices are below.
                        </p>
                    </div>
                    {/* Reach, shown honestly: a seated room listening. Desktop LCP; phones
                        see this frame above the audience box instead. */}
                    <Photo
                        slot="gallery-aug-room"
                        sizes="(min-width: 1280px) 480px, 38vw"
                        priority
                        only="desktop"
                        className="w-full max-w-[480px] shrink-0 lg:w-[38%]"
                    />
                    </div>
                </Container>
            </section>

            <Container className="mb-20">
                <div className="grid gap-10 lg:grid-cols-12">
                    <div className="lg:col-span-7">
                        <h2 className="text-2xl font-bold tracking-tight text-ink">
                            What sponsorship includes
                        </h2>
                        <ul className="mt-6 space-y-5">
                            {DELIVERABLES.map((item) => (
                                <li
                                    key={item.title}
                                    className="border-t border-rule pt-5 first:border-t-0 first:pt-0"
                                >
                                    <h3 className="text-lg font-bold text-ink">{item.title}</h3>
                                    <p className="mt-1 leading-relaxed text-muted">{item.detail}</p>
                                </li>
                            ))}
                        </ul>
                    </div>

                    <aside className="lg:col-span-5">
                        <Photo slot="gallery-aug-room" sizes="100vw" only="mobile" className="mb-6" />
                        <div className="rounded-2xl border border-rule bg-paper p-8">
                            <h2 className="text-xl font-bold text-ink">Audience</h2>
                            <p className="mt-4 leading-relaxed text-muted">
                                <span className="font-semibold text-ink">500+</span> people in
                                the IFN community. Attendees are international and immigrant
                                founders and operators, plus the attorneys and investors who work
                                with them. Meetups are free. Membership is optional.
                            </p>
                            <p className="mt-3 leading-relaxed text-muted">
                                Meetups are monthly, in downtown Austin. Dates are on Luma.
                            </p>

                            <h2 className="mt-8 text-xl font-bold text-ink">Ground rules</h2>
                            <ul className="mt-4 space-y-3 leading-relaxed text-muted">
                                <li>
                                    Sponsorship buys visibility at meetups and on the site. IFN does
                                    not endorse your product or promise results.
                                </li>
                                <li>
                                    We do not share attendee lists. Lead counts are never
                                    guaranteed.
                                </li>
                            </ul>
                        </div>
                        {/* Recognition is the thank-you slide at the end of a night. */}
                        <Photo slot="gallery-aug-group" sizes="(min-width: 1024px) 40vw, 100vw" className="mt-6" />
                    </aside>
                </div>
            </Container>

            <Container className="mb-20">
                <h2 className="text-2xl font-bold tracking-tight text-ink">
                    Packages starting from
                </h2>
                <p className="mt-3 max-w-3xl text-lg leading-relaxed text-muted">
                    Start with one event or sponsor the full year. For the full rate card, including
                    Signal, content and multi-event options, ask us for the deck.
                </p>
                <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
                    {PACKAGES.map((pkg) => (
                        <div
                            key={pkg.name}
                            className="flex flex-col rounded-2xl border border-rule bg-paper p-8"
                        >
                            <h3 className="text-xl font-bold text-ink">{pkg.name}</h3>
                            <p className="mt-2 text-lg font-semibold tabular-nums text-ink">{pkg.price}</p>
                            <p className="mt-3 flex-grow leading-relaxed text-muted">{pkg.summary}</p>
                        </div>
                    ))}
                </div>
            </Container>

            <Container className="text-center">
                <div className="mx-auto max-w-2xl">
                    <h2 className="text-2xl font-bold text-ink">Request a package</h2>
                    <p className="mt-4 text-muted">
                        Tell us your category and package. We reply with the full deck and open
                        dates.
                    </p>
                    <ButtonLink
                        to="/contact?intent=sponsor"
                        variant="primary"
                        size="lg"
                        className="mt-8 shadow-lg"
                    >
                        Request sponsorship
                    </ButtonLink>
                    <p className="mt-6 text-sm text-muted">
                        Want to work together without a paid package? See{' '}
                        <Link
                            to="/partners"
                            className="font-semibold text-ink underline underline-offset-4"
                        >
                            Partners
                        </Link>
                        .
                    </p>
                </div>
            </Container>
        </div>
    );
}
