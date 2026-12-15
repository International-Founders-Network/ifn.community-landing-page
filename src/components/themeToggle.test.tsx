import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { load } from 'cheerio';
import { Footer } from './Footer';
import { ThemeToggle } from './ThemeToggle';

/** Membership mobile theme toggle, made less prominent on 2026-12-15. No copy change. */

function footerAt(path: string) {
    return load(renderToStaticMarkup(<MemoryRouter initialEntries={[path]}><Footer /></MemoryRouter>));
}

const chips = ($: ReturnType<typeof load>) =>
    $('[aria-labelledby="theme-choice-label"] button')
        .map((_, el) => $(el).attr('class') ?? '')
        .get();

describe('theme toggle on /membership mobile', () => {
    it('draws smaller chips below md on /membership, and the same size from md up', () => {
        const classes = chips(footerAt('/membership'));
        expect(classes).toHaveLength(2);
        for (const c of classes) {
            expect(c).toContain('h-11 w-11');
            expect(c).toContain('max-md:h-8 max-md:w-8');
        }
    });

    it('leaves the toggle unchanged on other pages', () => {
        for (const path of ['/', '/events', '/about']) {
            for (const c of chips(footerAt(path))) {
                expect(c).toContain('h-11 w-11');
                expect(c).not.toContain('max-md:h-8');
            }
        }
    });

    it('keeps the accessible names, pressed state and visible label', () => {
        const $ = footerAt('/membership');
        const group = $('[aria-labelledby="theme-choice-label"]');
        expect(group.attr('role')).toBe('group');
        expect($('#theme-choice-label').text()).toBe('Theme');
        const buttons = group.find('button');
        expect(buttons.map((_, el) => $(el).find('.sr-only').text()).get()).toEqual(['Light theme', 'Dark theme']);
        expect(buttons.filter('[aria-pressed]')).toHaveLength(2);
        expect(renderToStaticMarkup(<ThemeToggle />)).toContain('Theme');
    });
});
