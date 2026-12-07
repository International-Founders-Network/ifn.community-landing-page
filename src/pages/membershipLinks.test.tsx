import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { load } from 'cheerio';
import type { ReactElement } from 'react';
import { Membership } from './Membership';
import { Contact } from './Contact';
import { NotFound } from './NotFound';

/** IFN Copy v4 A, B and C: paths into membership. No price on any of them. */
function render(ui: ReactElement, path: string) {
    return load(renderToStaticMarkup(<MemoryRouter initialEntries={[path]}>{ui}</MemoryRouter>));
}

describe('Copy v4 membership links', () => {
    it('/membership has a phone-only "Compare tiers" jump link to the three tier cards', () => {
        const $ = render(<Membership />, '/membership');
        const link = $('a[href="#tiers"]');
        expect(link).toHaveLength(1);
        expect(link.text().trim()).toBe('Compare tiers');
        expect(link.attr('class')).toContain('md:hidden');
        const target = $('#tiers');
        expect(target).toHaveLength(1);
        expect(target.children()).toHaveLength(3);
    });

    it('/contact intro offers membership with Copy\'s exact line', () => {
        const $ = render(<Contact />, '/contact');
        const link = $('a[href="/membership"]').filter((_, el) => $(el).text().trim() === 'Become a member');
        expect(link).toHaveLength(1);
        expect(link.parent().text().replace(/\s+/g, ' ').trim()).toBe('Want year-round access? Become a member');
    });

    it('/contact for a Founder in Residence application does not show the membership line', () => {
        const $ = render(<Contact />, '/contact?intent=founder-in-residence');
        expect($('body').text()).not.toContain('Want year-round access?');
    });

    it('the 404 page offers membership with Copy\'s exact line', () => {
        const $ = render(<NotFound />, '/nope');
        const link = $('a[href="/membership"]');
        expect(link).toHaveLength(1);
        expect(link.text().trim()).toBe('Become a member');
        expect(link.parent().text().replace(/\s+/g, ' ').trim()).toBe('Looking for membership? Become a member');
    });

    it('none of the new links carries a price', () => {
        for (const [ui, path] of [[<Membership />, '/membership'], [<Contact />, '/contact'], [<NotFound />, '/x']] as const) {
            const $ = render(ui, path);
            $('a[href="#tiers"], a[href="/membership"]').each((_, el) => {
                expect($(el).text()).not.toMatch(/\$|\d/);
            });
        }
    });
});
