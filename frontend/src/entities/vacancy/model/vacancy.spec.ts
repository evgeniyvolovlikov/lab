import { defaultJobQuery, formatJobSalary, isJobId, parseJobQuery, safeJobUrl } from './vacancy';

describe('Vacancy domain', () => {
    it('normalizes URL query values and limits untrusted input', () => {
        expect(parseJobQuery(new URLSearchParams())).toEqual(defaultJobQuery);
        expect(
            parseJobQuery(
                new URLSearchParams(
                    'q=%20Python%20&location=Riga&source=hh&level=senior&mode=remote&salary=specified&view=favorites&sort=oldest&page=3',
                ),
            ),
        ).toEqual({
            q: 'Python',
            location: 'Riga',
            source: 'hh',
            level: 'senior',
            mode: 'remote',
            salary: 'specified',
            view: 'favorites',
            sort: 'oldest',
            page: 3,
        });
        expect(
            parseJobQuery(
                new URLSearchParams(
                    'source=unknown&level=unknown&mode=unknown&view=unknown&salary=unknown&sort=unknown&page=-5',
                ),
            ),
        ).toEqual(defaultJobQuery);
        expect(parseJobQuery(new URLSearchParams('page=999999')).page).toBe(10000);
        expect(isJobId('hh-123')).toBe(true);
        expect(isJobId('../secret')).toBe(false);
    });

    it('formats salary bounds without comparing currencies and rejects unsafe external URLs', () => {
        expect(formatJobSalary(null, 'en')).toBeNull();
        expect(formatJobSalary({ from: null, to: null, currency: 'EUR' }, 'en')).toBeNull();
        expect(formatJobSalary({ from: 1000, to: 2000, currency: 'EUR' }, 'en')).toBe(
            '1,000 – 2,000 EUR',
        );
        expect(formatJobSalary({ from: 1000, to: null, currency: 'EUR' }, 'en')).toBe(
            '≥ 1,000 EUR',
        );
        expect(formatJobSalary({ from: null, to: 2000, currency: 'RUB' }, 'en')).toBe(
            '≤ 2,000 RUB',
        );
        expect(safeJobUrl('https://example.com/job')).toBe('https://example.com/job');
        expect(safeJobUrl('javascript:alert(1)')).toBeNull();
        expect(safeJobUrl('https://user:password@example.com')).toBeNull();
        expect(safeJobUrl('relative')).toBeNull();
    });
});
