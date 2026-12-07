import { preload } from 'react-dom';
import { photos, type PhotoSlot } from '../data/photos.generated';

/**
 * One documentary photograph as a flat plate (DESIGN.md "The Sign": radius 0,
 * no shadow, no type over the frame). Every page placement after Phase 2 goes
 * through this component so loading policy is decided in one place:
 *
 *   - `priority` is for the ONE image that is the route's LCP. It renders
 *     eager + fetchpriority="high" and emits a React 19 preload, which the
 *     prerender hoists into the static <head>. Never set it on two images on
 *     one page, and never on an image below the first viewport.
 *   - everything else is lazy + decoding="async".
 *
 * URLs, intrinsic width/height (so the box is reserved and CLS stays 0) and alt
 * all come from src/data/photos.generated.ts. Never build a /photos/ path by
 * hand: the file names carry a content hash.
 */
/** A 1x1 transparent gif: what a desktop-only plate resolves to under lg. */
const BLANK = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
const DESKTOP = '(min-width: 1024px)';
const BELOW_DESKTOP = '(max-width: 1023.98px)';

/**
 * `only` splits one placement by breakpoint (Tailwind lg, 1024px):
 *   - "desktop": shown at lg and up. Under lg the <picture> resolves to a data
 *     URI, so even an eager, high priority image costs a phone nothing, and the
 *     preload carries the same media query. This is how a hero side plate can
 *     be the desktop LCP without competing on mobile.
 *   - "mobile": shown under lg only, always lazy. display:none keeps a lazy
 *     image from loading at all on desktop.
 * The pair prints the same photograph once at any width.
 */
export function Photo({
    slot,
    sizes,
    priority = false,
    only,
    className = '',
    imgClassName = '',
}: {
    slot: PhotoSlot;
    /** The rendered width, e.g. "(min-width: 1024px) 560px, 100vw". */
    sizes: string;
    priority?: boolean;
    only?: 'desktop' | 'mobile';
    className?: string;
    imgClassName?: string;
}) {
    const photo = photos[slot];
    const eager = priority && only !== 'mobile';

    if (eager) {
        preload(photo.derivatives[photo.derivatives.length - 1].avif, {
            as: 'image',
            type: 'image/avif',
            imageSrcSet: photo.avif,
            imageSizes: sizes,
            fetchPriority: 'high',
            ...(only === 'desktop' ? { media: DESKTOP } : {}),
        });
    }

    const visibility = only === 'desktop' ? 'hidden lg:block' : only === 'mobile' ? 'lg:hidden' : 'block';
    const media = only === 'desktop' ? DESKTOP : undefined;

    return (
        <picture className={`${visibility} bg-band ${className}`}>
            {only === 'desktop' && <source media={BELOW_DESKTOP} srcSet={BLANK} />}
            <source type="image/avif" srcSet={photo.avif} sizes={sizes} media={media} />
            <source type="image/webp" srcSet={photo.webp} sizes={sizes} media={media} />
            <img
                src={photo.src}
                width={photo.width}
                height={photo.height}
                alt={photo.alt}
                loading={eager ? 'eager' : 'lazy'}
                fetchPriority={eager ? 'high' : 'auto'}
                decoding="async"
                className={`block h-auto w-full ${imgClassName}`}
            />
        </picture>
    );
}
