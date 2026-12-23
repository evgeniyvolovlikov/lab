import { parsePostQuery } from './post-query';

describe('parsePostQuery', () => {
    it('normalizes invalid URL parameters and empty values', () => {
        expect(
            parsePostQuery(new URLSearchParams('status=unknown&sort=unknown&page=-2&q=%20')),
        ).toEqual({
            status: 'all',
            sort: 'newest',
            page: 1,
            q: '',
            category: '',
            tag: '',
        });
        expect(parsePostQuery(new URLSearchParams('page=1.5')).page).toBe(1);
        expect(parsePostQuery(new URLSearchParams()).page).toBe(1);
    });

    it('keeps valid filters and trims the search term', () => {
        expect(
            parsePostQuery(
                new URLSearchParams(
                    'status=draft&sort=title&page=2&q=%20Python%20&category=python&tag=Big+O',
                ),
            ),
        ).toEqual({
            status: 'draft',
            sort: 'title',
            page: 2,
            q: 'Python',
            category: 'python',
            tag: 'Big O',
        });
    });
});
