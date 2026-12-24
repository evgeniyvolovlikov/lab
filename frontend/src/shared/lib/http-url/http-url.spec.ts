import { safeHttpUrl } from './http-url';

describe('safeHttpUrl', () => {
    it('normalizes valid HTTP(S) addresses', () => {
        expect(safeHttpUrl('https://example.com')).toBe('https://example.com/');
        expect(safeHttpUrl('http://example.com/a?b=1#c')).toBe('http://example.com/a?b=1#c');
    });

    it.each([
        'javascript:alert(1)',
        '//example.com',
        'https:example.com',
        'https://user:password@example.com',
        'https://example.com\\x',
        'https://example.com/a b',
        'https://',
        'https://[invalid',
    ])('rejects unsafe or invalid addresses', (value) => {
        expect(safeHttpUrl(value)).toBeNull();
    });
});
