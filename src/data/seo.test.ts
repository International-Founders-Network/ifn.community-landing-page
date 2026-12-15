import { describe, expect, it, vi } from 'vitest';

/**
 * The real blog.generated.ts only holds posts that are public at compile time,
 * and the Week 1 posts go live through the Neon overlay at Netlify build, so
 * the fixture stands in for "a published post with ogImage set".
 */
vi.mock('./blog.generated', () => {
    const posts = [
        {
            slug: 'forming-a-us-company-from-abroad',
            title: 'Forming a US company from abroad: what peers actually sequence',
            description: 'desc',
            excerpt: 'desc',
            date: '2026-09-29',
            updated: null,
            tags: [],
            ogImage: '/blog/forming-a-us-company-from-abroad-og.png',
            image: {
                hero: '/blog/forming-a-us-company-from-abroad-hero.webp',
                hero800: '/blog/forming-a-us-company-from-abroad-hero-800.webp',
                thumb: '/blog/forming-a-us-company-from-abroad-thumb.webp',
                alt: 'Diagram: three separate tracks.',
            },
            html: '',
        },
        {
            slug: 'welcome-to-the-ifn-blog',
            title: 'Welcome to the IFN blog',
            description: 'desc',
            excerpt: 'desc',
            date: '2026-09-26',
            updated: null,
            tags: [],
            ogImage: '/blog/welcome-to-the-ifn-blog-og.png',
            image: {
                hero: '/blog/welcome-to-the-ifn-blog-hero.webp',
                hero800: '/blog/welcome-to-the-ifn-blog-hero-800.webp',
                thumb: '/blog/welcome-to-the-ifn-blog-thumb.webp',
                alt: 'Diagram: five note sheets.',
            },
            html: '',
        },
    ];
    return {
        BLOG_POSTS: posts,
        getPostBySlug: (slug: string) => posts.find((post) => post.slug === slug),
    };
});

const { absoluteUrl, seoFor } = await import('./seo');
const { blogPostingSchema } = await import('./structuredData');

describe('per-post share images', () => {
    it('carries a published post’s ogImage as an article route image', () => {
        const seo = seoFor('/blog/forming-a-us-company-from-abroad');
        expect(seo.image).toBe('/blog/forming-a-us-company-from-abroad-og.png');
        expect(seo.imageAlt).toContain('Forming a US company from abroad');
        expect(seo.imageAlt).toContain('Diagram: three separate tracks.');
        expect(seo.ogType).toBe('article');
        expect(absoluteUrl(seo.image!)).toBe(
            'https://ifn.community/blog/forming-a-us-company-from-abroad-og.png',
        );
    });

    it('gives every post its own image and leaves static routes on the default', () => {
        expect(seoFor('/blog/welcome-to-the-ifn-blog').image).toBe('/blog/welcome-to-the-ifn-blog-og.png');
        expect(seoFor('/membership').image).toBeUndefined();
        expect(seoFor('/membership').ogType).toBeUndefined();
    });

    it('passes absolute URLs through untouched', () => {
        expect(absoluteUrl('https://cdn.example.com/x.png')).toBe('https://cdn.example.com/x.png');
    });

    it('puts the absolute OG image on every BlogPosting', () => {
        expect(blogPostingSchema('/blog/forming-a-us-company-from-abroad')?.image).toBe(
            'https://ifn.community/blog/forming-a-us-company-from-abroad-og.png',
        );
        expect(blogPostingSchema('/blog/welcome-to-the-ifn-blog')?.image).toBe(
            'https://ifn.community/blog/welcome-to-the-ifn-blog-og.png',
        );
    });
});

describe('admin subroutes', () => {
    it('use the /admin entry: noindex, and never prerendered', async () => {
        const { seoFor, PRERENDER_PATHS, INDEXABLE_PATHS } = await import('./seo');
        const seo = seoFor('/admin/blog/forming-a-us-company-from-abroad');
        expect(seo.indexable).toBe(false);
        expect(seo.title).toBe(seoFor('/admin').title);
        expect(PRERENDER_PATHS.some((p: string) => p.startsWith('/admin'))).toBe(false);
        expect(INDEXABLE_PATHS.some((p: string) => p.startsWith('/admin'))).toBe(false);
    });
});

describe('copy pack v2 meta (section 15)', () => {
    it('ships the new /, /workshops, /sponsors and /resources descriptions', () => {
        expect(seoFor('/').description).toBe(
            'A practical network for international founders building in the U.S. Free monthly meetups in Austin. Optional membership.',
        );
        expect(seoFor('/workshops').description).toBe(
            'Practical workshops for international founders in Austin and online. One problem per session: visas, banking, hiring, fundraising. Dates and RSVP on Luma.',
        );
        expect(seoFor('/sponsors').description).toBe(
            'Sponsor IFN in Austin. Event from $1,000. Workshop from $2,000. Category Exclusive from $3,500. Title from $12,000/year. 500+ people in the IFN community.',
        );
        expect(seoFor('/resources').description).toBe(
            'Guides for international founders on U.S. company setup, banking, visas, hiring and fundraising. Being written now. Finished guides are for members.',
        );
    });

    it('keeps every ROUTE_SEO title under 60 and description at most 155 characters', async () => {
        const { ROUTE_SEO } = await import('./seo');
        for (const [path, seo] of Object.entries(ROUTE_SEO)) {
            expect(seo.title.length, `${path} title`).toBeLessThan(60);
            expect(seo.description.length, `${path} description`).toBeLessThanOrEqual(155);
        }
    });
});
